import type { Express } from "express";
import { createHash } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

export const receiptSchema=z.object({receipt:z.uuidv4(),independent:z.literal(true)}).strict();
const base="https://api.github.com/repos/jclekkas/Odigos";

// Fixed public resources only. Never forward request headers, query text or credentials.
export async function projectSnapshot(request:typeof fetch=fetch){
  const missing:string[]=[];
  async function read(path:string){
    try{
      const r=await request(base+path,{redirect:"error",signal:AbortSignal.timeout(4500),
        headers:{Accept:"application/vnd.github+json","User-Agent":"Odigos-public-status"}});
      if(!r.ok) throw Error();
      return await r.json();
    } catch {missing.push(path); return null;}
  }
  const [repo,main,releases,workflows,runs]=await Promise.all([
    read(""),read("/commits/main"),read("/releases?per_page=100"),
    read("/actions/workflows"),read("/actions/runs?branch=main&per_page=100")
  ]);
  const sha=main?.sha;
  const checks=sha?await read("/commits/"+sha+"/check-runs"):null;
  const jobs=["Release checks","Docker smoke","E2E Tests (Playwright)"];
  const ci=jobs.map(name=>{
    const job=checks?.check_runs?.find((x:{name:string,head_sha:string})=>x.name===name && x.head_sha===sha);
    return {name,status:job?.status??null,conclusion:job?.conclusion??null,url:job?.html_url??null};
  });
  const schedules=["smoke.yml","maintenance.yml"].map(file=>{
    const workflow=workflows?.workflows?.find((w:{path:string})=>w.path===".github/workflows/"+file);
    const run=runs?.workflow_runs?.find((r:{workflow_id:number})=>r.workflow_id===workflow?.id);
    return {file,state:workflow?.state??null,lastRun:run?.created_at??null,conclusion:run?.conclusion??null,url:run?.html_url??null};
  });
  return {checkedAt:new Date().toISOString(),sha:sha??null,stars:repo?.stargazers_count??null,forks:repo?.forks_count??null,
    releases:Array.isArray(releases)?releases.filter(r=>!r.draft&&!r.prerelease).map(r=>({tag:r.tag_name,date:r.published_at})):null,
    ci,schedules,missing:missing.map(p=>p||"repository")};
}

let cache: {until:number,promise:ReturnType<typeof projectSnapshot>}|undefined;
export function registerMonitoring(app:Express){
  app.get("/api/project-status",async(_req,res)=>{
    if(!cache || cache.until<Date.now()) cache={until:Date.now()+900000,promise:projectSnapshot()};
    try{
      const data=await cache.promise;
      res.set("Cache-Control","public, max-age=60, s-maxage=900");
      res.json(data);
    }catch{cache=undefined;res.sendStatus(503);}
  });
  app.post("/api/install-confirmation",rateLimit({windowMs:3600000,limit:8,standardHeaders:true,legacyHeaders:false}),async(req,res)=>{
    const input=receiptSchema.safeParse(req.body);
    if(!input.success) return res.sendStatus(400);
    if(!process.env.DATABASE_URL) return res.sendStatus(503);
    const hash=createHash("sha256").update(input.data.receipt.toLowerCase()).digest("hex");
    try{
      const {db}=await import("../db.js");
      const {sql}=await import("drizzle-orm");
      await db.execute(sql`INSERT INTO public.install_confirmations(receipt_hash) VALUES (${hash}) ON CONFLICT DO NOTHING`);
      res.sendStatus(204);
    }catch{res.sendStatus(503);}
  });
}
