import { expect, it } from "vitest";
import { paperworkEvent } from "../../shared/paperwork";
import { analysisRequestSchema } from "../../shared/schema";

it("requires explicit boolean commercial opt-in",()=>{
  const quote = {dealerText:"Example price $12345"};
  expect(analysisRequestSchema.parse(quote).commercialOptIn).toBeUndefined();
  expect(analysisRequestSchema.parse({...quote,commercialOptIn:true}).commercialOptIn).toBe(true);
  expect(analysisRequestSchema.safeParse({...quote,commercialOptIn:"true"}).success).toBe(false);
});
it("rejects raw amounts, premature feedback and impossible corrections",()=>{
  const event = {attempt:"5799ca82-cbb0-436f-aee3-f6914257b51c",version:3,home:true,started:true,discrepancy:true,useful:false,correction:"pending"};
  expect(paperworkEvent.safeParse(event).success).toBe(true);
  for(const invalid of [{price:42},{started:false},{discrepancy:false},{discrepancy:null},{version:0},{correction:"text"}])
    expect(paperworkEvent.safeParse({...event,...invalid}).success).toBe(false);
});
