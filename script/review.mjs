import {readFileSync} from "node:fs";
const rows=JSON.parse(readFileSync("client/src/data/coverage.json","utf8"));
const now=new Date();
const due=rows.filter(row=>!row.reviewed || Date.parse(row.reviewed)<now.getTime()-90*86400000);
console.log("Reviews older than 90 days:",due.map(row=>row.code).join(", ")||"none");
console.log("Partial or missing evidence:",rows.filter(row=>row.status!=="verified").length);
if (now.getUTCMonth()%3===0 || process.argv.includes("--links")) {
  console.log("Quarterly source check. Reopen every notice before updating amounts.");
  // Only review manually approved public reference URLs. No credentials or redirects.
  const review=JSON.parse(readFileSync("data/fee-review.json","utf8"));
  for (const [state,url] of Object.entries(review.sources)){
    const u=new URL(url);
    if(u.protocol!=="https:" || !u.hostname.endsWith(".gov")) {console.log(state,"manual check");continue;}
    try {
      const response=await fetch(u,{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(6000)});
      console.log(state,response.status,response.ok?"reachable":"verify manually");
    } catch {console.log(state,"unavailable");}
  }
}
