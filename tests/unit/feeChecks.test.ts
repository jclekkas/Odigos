import {expect,it} from "vitest";
import {estimateTax} from "../../client/src/data/feeChecks";
it("handles trade credit, county threshold, local percentages and GET",()=>{
  expect(estimateTax(2500000,"texas","0",500000)).toBe(125000);
  expect(estimateTax(2000000,"florida","1",0)).toBe(125000);
  expect(estimateTax(400000,"florida","1",0)).toBe(28000);
  expect(estimateTax(2000000,"hawaii","0",0)).toBe(94240);
  expect(estimateTax(2000000,"new-york","8.875",100000)).toBe(168625);
  expect(estimateTax(2000000,"california","8",0)).toBe(160000);
  expect(estimateTax(12345,"other","0",0)).toBe(0);
});
it("keeps missing and invalid rates or excess allowances out of the total",()=>{
  for(const rate of ["","8.abc","200","-1"]) expect(estimateTax(2000000,"other",rate,0)).toBeNull();
  expect(estimateTax(2000000,"texas","0",2100000)).toBeNull();
});
