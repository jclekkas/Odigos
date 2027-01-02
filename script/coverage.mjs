import {readFileSync,writeFileSync} from "node:fs";
const read=file=>JSON.parse(readFileSync("data/"+file+".json","utf8"));
const review=read("fee-review");
const states=Object.values(read("state_fees").states);
if(states.length!==51 || new Set(states.map(s=>s.abbreviation)).size!==51) throw Error("Expected 51 jurisdictions");
const rows=states.map(s=>{
  const code=s.abbreviation, source=review.sources[code];
  if(s.docFeeCapAmount!=null && !source) throw Error("Review missing for "+code);
  const links=[...new Set([source,...s.citations.map(c=>c.url)].filter(Boolean))];
  for(const url of links) if(!/^https?:$/.test(new URL(url).protocol)) throw Error(code);
  return {code,name:s.name,status:s.source_status,reviewed:source?review.reviewed:s.last_reviewed,
    note:review.unresolved[code] || (source?"Fee rule reviewed. Conditions may apply.":"No dollar ceiling listed here. This does not establish that any fee is permitted."),links};
});
const file="client/src/data/coverage.json", content=JSON.stringify(rows,null,2)+"\n";
if(process.argv.includes("--check")){
  if(readFileSync(file,"utf8")!==content) throw Error("Run node script/coverage.mjs");
} else writeFileSync(file,content);
