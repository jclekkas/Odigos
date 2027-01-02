import {describe,it,expect,vi} from "vitest";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import express from "express";
import supertest from "supertest";
import {projectSnapshot, registerMonitoring, receiptSchema} from "../../server/routes/monitoring.js";
import {confirmInstall} from "../../scripts/confirm-install.mjs";

const receipt="3b54cdac-0f54-4b6b-bf3c-7035af82c178";
const execute=vi.hoisted(()=>vi.fn().mockResolvedValue({}));
vi.mock("../../server/db.js",()=>({db:{execute}}));

describe("Independent installations",()=>{
  it("never calls the hosted site when consent is declined",async()=>{
    const request=vi.fn(async(url:string)=>url.endsWith("/health")?Response.json({status:"ok"}):new Response("Odigos"));
    expect(await confirmInstall({port:"5000",ask:async()=>"no",request})).toBe(false);
    expect(request.mock.calls.every(([url])=>url.startsWith("http://127.0.0.1:5000/"))).toBe(true);
  });
  it("reuses an opaque receipt and excludes device and quote fields",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"od-test-"));
    try{
      const payloads:unknown[]=[];
      const request=async(url:string,options:RequestInit)=>{
        if(options.method==="POST"){
          expect(url).toBe("https://odigosauto.com/api/install-confirmation");
          payloads.push(JSON.parse(String(options.body)));
          return new Response(null,{status:204});
        }
        return url.endsWith("/health")?Response.json({status:"ok"}):new Response("Odigos");
      };
      for(let i=0;i<2;i++) await confirmInstall({port:"5000",ask:async()=>"CONFIRM",request,file:join(dir,"receipt")});
      expect(payloads).toHaveLength(2);
      expect(payloads[0]).toEqual(payloads[1]);
      expect(receiptSchema.safeParse(payloads[0]).success).toBe(true);
    }finally{await rm(dir,{recursive:true,force:true});}
  });
  it("rejects unexpected fields or missing consent, then stores only a digest",async()=>{
    const app=express();app.use(express.json());registerMonitoring(app);
    const post=(body:object)=>supertest(app).post("/api/install-confirmation").send(body);
    await post({receipt,independent:false}).expect(400);
    await post({receipt,independent:true,email:"example"}).expect(400);
    expect(execute).not.toHaveBeenCalled();
    await post({receipt,independent:true}).expect(204);
    const sql=JSON.stringify(execute.mock.calls[0]);
    expect(sql).not.toContain(receipt);
    expect(sql).toContain("ON CONFLICT DO NOTHING");
  });
});

it("falls back to public statuses by exact main commit and keeps missing results unknown",async()=>{
  const result=await projectSnapshot(async url=>{
    const target=String(url);
    if(target.endsWith("/commits/main"))return Response.json({sha:"abc"});
    if(target.endsWith("/abc/check-runs"))return Response.json({check_runs:[
      {name:"Docker smoke",head_sha:"old",conclusion:"success"},
      {name:"Release checks",head_sha:"abc",conclusion:"success"}
    ]});
    return new Response(null,{status:403});
  });
  expect(result.ci.map(c=>c.conclusion)).toEqual(["success",null,null]);
  expect(result.stars).toBeNull();
  expect(result.missing).toContain("repository");
  expect(result.schedules[0].lastRun).toBeNull();
});
