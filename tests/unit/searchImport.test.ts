import {expect, it, vi} from "vitest";
import {refreshSearchConsole} from "../../server/jobs/searchConsole";
const query = vi.hoisted(()=>vi.fn().mockResolvedValue({rows:[]}));
vi.mock("../../server/db.js",()=>({pool:{query}}));
vi.mock("googleapis",()=>({google:{auth:{JWT:class {
  async getAccessToken(){return {token:"mock"};}
}}}}));
vi.mock("node:fs",async importOriginal=>{
  const fs = await importOriginal<typeof import("node:fs")>();
  return {...fs,readFileSync:()=>"<loc>https://odigosauto.com/</loc><loc>https://odigosauto.com/glossary</loc>"};
});
it("stores query to page data and keeps inspection errors separate from verdicts",async()=>{
  vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_JSON",JSON.stringify({private_key:"mock"}));
  vi.stubGlobal("fetch",async (_url:string,options:RequestInit)=>{
    const {dimensions,inspectionUrl}=JSON.parse(String(options.body));
    if(inspectionUrl) return inspectionUrl.endsWith("glossary") ?
      Response.json({error:{status:"PERMISSION_DENIED"}},{status:403}):
      Response.json({inspectionResult:{indexStatusResult:{verdict:"PASS",coverageState:"Indexed"}}});
    const fields: Record<string,string>={date:"2026-12-30",page:"https://odigosauto.com/guide?private=x",query:"dealer fees",country:"usa",device:"MOBILE"};
    return Response.json({rows:[{keys:dimensions.map((k:string)=>fields[k]),clicks:1,impressions:8,position:7.5}]});
  });
  try{
    await refreshSearchConsole();
    const records = query.mock.calls;
    expect(JSON.parse(records.find(r=>r[0].includes("INSERT INTO public.gsc_reports"))![1][7]).query_page.rows[0]).toMatchObject({query:"dealer fees",page:"/guide"});
    expect(records.find(r=>r[0].includes("INSERT INTO public.gsc_index_checks"))?.[1]).toEqual(["/","PASS","Indexed"]);
    expect(JSON.parse(records.at(-1)![1][0]).failures).toEqual({"/glossary":"HTTP 403 PERMISSION_DENIED"});
  } finally {vi.unstubAllGlobals();vi.unstubAllEnvs();}
});
