import {randomUUID} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {createInterface} from "node:readline/promises";
import {pathToFileURL} from "node:url";

export async function confirmInstall({port,ask,request=fetch,file=new URL("../.odigos-install",import.meta.url)}) {
  if(!/^\d{1,5}$/.test(port) || Number(port)<1 || Number(port)>65535) throw Error("Invalid PORT");
  const local="http://127.0.0.1:"+port;
  const get=path=>request(local+path,{redirect:"error",signal:AbortSignal.timeout(8000)});
  const health=await get("/api/health");
  if(!health.ok || (await health.json()).status!=="ok") throw Error("Start your local Odigos server first.");
  const page=await get("/buyers-order-checker");
  if(!page.ok || !/Odigos/i.test(await page.text())) throw Error("Local worksheet not available.");
  const answer=await ask("Independent install only. Send one random ID and your explicit confirmation to odigosauto.com? No quotes or device details in the payload. Hosting logs can see your IP. The ID hash and date are kept for 100 days plus cleanup. Type CONFIRM to share: ");
  if(answer.trim()!=="CONFIRM") return false;
  try {await writeFile(file,randomUUID(),{mode:0o600,flag:"wx"});}
  catch(error){if(error.code!=="EEXIST") throw error;}
  const receipt=(await readFile(file,"utf8")).trim();
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(receipt)) throw Error("Invalid local receipt");
  const response=await request("https://odigosauto.com/api/install-confirmation",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({receipt,independent:true}),
    redirect:"error",signal:AbortSignal.timeout(12000)
  });
  if(response.status!==204) throw Error("Confirmation unavailable. Retrying reuses your local receipt.");
  return true;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.env.CI || !process.stdin.isTTY) throw Error("Interactive local use only");
  const cli=createInterface({input:process.stdin,output:process.stdout});
  try {
    const sent=await confirmInstall({port:process.env.PORT||"5000",ask:q=>cli.question(q)});
    console.log(sent?"Confirmation received. Repeat submissions from this checkout count once.":"Nothing sent.");
  } finally {cli.close();}
}
