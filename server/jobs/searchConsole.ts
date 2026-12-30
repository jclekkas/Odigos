import {readFileSync} from "node:fs";
import {pool} from "../db.js";

const sites = ["https://odigosauto.com/", "sc-domain:odigosauto.com"];
const limit = 25000;
type Row = { keys: string[]; clicks: number; impressions: number; position: number };
type Report = { rows?: Row[]; metadata?: {first_incomplete_date?: string; firstIncompleteDate?: string} };

export function dates(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone:"America/Los_Angeles", year:"numeric",month:"2-digit",day:"2-digit",
  }).formatToParts(now);
  const day = ["year","month","day"].map(k=>parts.find(p=>p.type===k)!.value).join("-");
  const ago = (n:number) => new Date(Date.parse(day)-n*86400000).toISOString().slice(0,10);
  return {startDate:ago(60),endDate:ago(1)};
}

export function compact(report: Report, keywords: boolean) {
  return (report.rows ?? []).flatMap(({keys, clicks, impressions, position}) => {
    const [day, query] = keys;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || ![clicks,impressions,position].every(Number.isFinite))
      throw new Error("Invalid Google metrics");
    // Keep public search terms only. Drop likely personal identifiers.
    if (keywords && (!query || /@|(?:\d[\s().+-]*){7}|\b[A-HJ-NPR-Z0-9]{17}\b/i.test(query))) return [];
    return [{day,clicks,impressions,position,...(keywords ? {query} : {})}];
  });
}

export async function refreshSearchConsole(inspectionBudgetMs=22000) {
  const deadline=Date.now()+inspectionBudgetMs;
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!key) throw new Error("Missing credentials");
  const credentials = JSON.parse(key);
  const {google} = await import("googleapis");
  const auth = new google.auth.JWT({
    email: credentials.client_email, key: credentials.private_key.replace(/\\n/g, "\n"),
    scopes:["https://www.googleapis.com/auth/webmasters.readonly"],
  });
  const {token} = await auth.getAccessToken();
  if (!token) throw new Error("No Google token");
  const range = dates(new Date());
  const preferred = process.env.GSC_SITE_URL?.replace(/\/$/,"");
  const candidates = [...sites].sort((a,b)=>Number(b.replace(/\/$/,"")===preferred)-Number(a.replace(/\/$/,"")===preferred));
  for (const property of candidates) {
    const read = (dimensions:string[]) => fetch(
      "https://www.googleapis.com/webmasters/v3/sites/"+encodeURIComponent(property)+"/searchAnalytics/query", {
        method:"POST", headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({...range,dimensions,type:"web",dataState:"all",rowLimit:limit}),
        signal:AbortSignal.timeout(8500),
      });
    const totals = await read(["date"]);
    if ([403,404].includes(totals.status)) continue;
    if (!totals.ok) throw new Error("Search totals unavailable");
    const inspections = inspectBatch(token,property,deadline).catch(()=>({error:"Inspection batch unavailable"}));
    const [terms, ...extras] = await Promise.all([
      read(["date","query"]), ...dimensions.map(d=>read(["date",...d]).catch(()=>null))
    ]);
    if (!terms.ok) throw new Error("Search keywords unavailable");
    const daily: Report = await totals.json();
    const keywords: Report = await terms.json();
    const breakdowns:Record<string,unknown> = {};
    for (const [index,response] of extras.entries()) {
      if (!response?.ok) continue;
      const report: Report = await response.json();
      const fields = dimensions[index];
      breakdowns[fields.join("_")] = {
        limited: (report.rows?.length ?? 0) >= limit,
        rows: (report.rows ?? []).flatMap(row => {
          const clean = compact({rows:[row]},fields[0]==="query")[0];
          if (!clean) return [];
          return [{...clean,...Object.fromEntries(fields.map((field,i) =>
            [field,field==="page" ? new URL(row.keys[i+1]).pathname : row.keys[i+1]]))}];
        }),
      };
    }
    const partial = daily.metadata?.first_incomplete_date ?? daily.metadata?.firstIncompleteDate ?? null;
    // Replace a snapshot atomically only after both reports succeeded. Refresh provisional days.
    await pool.query(`INSERT INTO public.gsc_reports
      (property,start_day,end_day,incomplete_from,daily,keywords,limited,breakdowns)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT(property) DO UPDATE SET start_day=excluded.start_day,end_day=excluded.end_day,
      incomplete_from=excluded.incomplete_from,daily=excluded.daily,keywords=excluded.keywords,
      limited=excluded.limited,breakdowns=excluded.breakdowns,fetched_at=now()`,
      [property,range.startDate,range.endDate,partial,JSON.stringify(compact(daily,false)),
       JSON.stringify(compact(keywords,true)),(keywords.rows?.length ?? 0)>=limit, JSON.stringify(breakdowns)]);
    const inspection = await inspections;
    await pool.query("UPDATE public.gsc_reports SET breakdowns=jsonb_set(breakdowns,'{indexSync}',$1::jsonb) WHERE property=$2",
      [JSON.stringify(inspection),property]);
    return;
  }
  throw new Error("Property permission unavailable");
}

const dimensions = [["query","page"],["page"],["device"],["country"]];

async function inspectBatch(token:string,property:string,deadline:number) {
  const xml=readFileSync("dist/public/sitemap.xml","utf8");
  const urls = Array.from(xml.matchAll(/<loc>https:\/\/odigosauto\.com(\/[^<]*)<\/loc>/g),m=>m[1]);
  const priority = ["/","/calculate-out-the-door-price","/car-dealer-fees-explained","/car-dealer-fees-texas","/buyers-order-checker","/used-car-dealer-fees","/car-dealer-fees-hawaii","/glossary"];
  const paths = [...new Set([...priority,...urls])].filter(p=>urls.includes(p));
  const last = await pool.query("SELECT page FROM public.gsc_index_checks ORDER BY inspected_at");
  const previous = last.rows.map(row=>row.page as string);
  const batch = [...paths.filter(p=>!previous.includes(p)),...previous.filter(p=>paths.includes(p))].slice(0,8);
  if (!batch.length) throw new Error("No sitemap entries to inspect");
  const failures: Record<string,string> = {};
  // All eight reads share one time budget, independent of the analytics queries.
  await Promise.all(batch.map(async page=>{
      try {
        const response = await fetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",{
          method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
          body:JSON.stringify({inspectionUrl:"https://odigosauto.com"+page,siteUrl:property}),
          signal:AbortSignal.timeout(Math.max(1,deadline-Date.now())),
        });
        const data=await response.json().catch(()=>null);
        if (!response.ok) {
          const reason=data?.error?.details?.find((d:{reason?:string})=>d.reason)?.reason ?? data?.error?.status;
          failures[page]="HTTP "+response.status+(/^[A-Z_]{2,60}$/.test(reason)?" "+reason:"");
          return;
        }
        const status=data?.inspectionResult?.indexStatusResult;
        if (!status?.verdict && !status?.coverageState) {
          failures[page]="No index status";
          return;
        }
        await pool.query(`INSERT INTO public.gsc_index_checks(page,verdict,coverage) VALUES ($1,$2,$3)
          ON CONFLICT(page) DO UPDATE SET verdict=excluded.verdict,coverage=excluded.coverage,inspected_at=now()`,
          [page,status.verdict ?? "UNKNOWN",status.coverageState ?? null]);
      } catch (err) {
        failures[page]=err instanceof Error && err.name==="TimeoutError" ? "Timeout" : "Request or storage error";
      }
  }));
  return {failures,checkedAt:new Date().toISOString()};
}
