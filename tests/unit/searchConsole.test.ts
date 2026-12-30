import { expect,it } from "vitest";
import { compact,dates } from "../../server/jobs/searchConsole";
it("uses closed Pacific calendar days across daylight saving changes",()=>{
  expect(dates(new Date("2027-01-29T12:10:00Z"))).toEqual({startDate:"2026-11-30",endDate:"2027-01-28"});
  expect(dates(new Date("2026-03-09T06:00:00Z")).endDate).toBe("2026-03-07");
});
it("preserves aggregate positions and omits personal identifiers",()=>{
  const row={keys:["2026-12-30"],clicks:2,impressions:20,position:5.5};
  expect(compact({rows:[row]},false)).toEqual([{day:"2026-12-30",clicks:2,impressions:20,position:5.5}]);
  const rows=["dealer fees","(212) 555-1212","buyer@example.com"].map(query=>({...row,keys:[...row.keys,query]}));
  expect(compact({rows},true).map(x=>x.query)).toEqual(["dealer fees"]);
  expect(compact({},true)).toEqual([]);
});
