import { pool } from "../db.js";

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
  return {startDate:ago(45),endDate:ago(1)};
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

export async function refreshSearchConsole() {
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
    const terms = await read(["date","query"]);
    if (!terms.ok) throw new Error("Search keywords unavailable");
    const daily: Report = await totals.json();
    const keywords: Report = await terms.json();
    const partial = daily.metadata?.first_incomplete_date ?? daily.metadata?.firstIncompleteDate ?? null;
    // Replace a snapshot atomically only after both reports succeeded. Refresh provisional days.
    await pool.query(`INSERT INTO public.gsc_reports
      (property,start_day,end_day,incomplete_from,daily,keywords,limited)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(property) DO UPDATE SET start_day=excluded.start_day,end_day=excluded.end_day,
      incomplete_from=excluded.incomplete_from,daily=excluded.daily,keywords=excluded.keywords,
      limited=excluded.limited,fetched_at=now()`,
      [property,range.startDate,range.endDate,partial,JSON.stringify(compact(daily,false)),
       JSON.stringify(compact(keywords,true)),(keywords.rows?.length ?? 0)>=limit]);
    return;
  }
  throw new Error("Property permission unavailable");
}
