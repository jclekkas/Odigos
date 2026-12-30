import { it, expect } from "vitest";
import { searchEntry } from "../../shared/searchEntry";

const google = "https://www.google.com/search?q=private";
const base = "https://odigosauto.com/";
it("keeps only known sources and public landing paths", () => {
  expect(searchEntry(google, base+"buyers-order-checker/?ref=private#location"))
    .toEqual({engine:"Google",page:"/buyers-order-checker"});
  expect(searchEntry("https://www.bing.com/",base)).toEqual({engine:"Bing",page:"/"});
  expect(searchEntry("https://duckduckgo.com/",base+"?utm_medium=organic")?.engine).toBe("DuckDuckGo");
});
it.each(["?gclid=x","?MSCLKID=x","?utm_medium=cpc","?utm_medium=email","private/123","admin/business"])("ignores %s",suffix=>{
  expect(searchEntry(google, base+suffix)).toBeUndefined();
});
it.each(["","https://google.com.example.org/","https://odigosauto.com/","invalid"])("ignores source %s",source=>{
  expect(searchEntry(source,base)).toBeUndefined();
});
