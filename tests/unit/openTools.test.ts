import {describe, expect, it} from "vitest";
import {isKnownRoute} from "../../shared/routes";
import {injectSeoMeta} from "../../server/injectMeta";
import {productSchema} from "../../client/src/lib/jsonld";
import {buyerAction} from "../../server/metrics/events";

describe("Public tools",()=>{
  it("serves the paperwork checker with canonical and internal links",()=>{
    const path="/buyers-order-checker";
    expect(isKnownRoute(path)).toBe(true);
    const html=injectSeoMeta('<head><title></title></head><div id="root"></div>',path);
    expect(html).toContain('rel="canonical" href="https://odigosauto.com/buyers-order-checker"');
    expect(html).toContain('href="/calculate-out-the-door-price"');
    expect(html).toContain("Buyer’s Order Checker");
  });
  it("describes the free application without unverified ratings",()=>{
    const app=productSchema();
    expect(app.isAccessibleForFree).toBe(true);
    expect(app.offers[0].price).toBe("0");
    expect(app).not.toHaveProperty("aggregateRating");
    expect(app).not.toHaveProperty("review");
  });
  it("stores only recognized activities and distinguishes revisions",()=>{
    expect(buyerAction("page_view",{page:"/buyers-order-checker"})).toBe("paperwork");
    expect(buyerAction("page_view",{page:"/unknown?personal=example"})).toBeUndefined();
    expect(buyerAction("analysis_complete",{comparison:"revision"})).toBe("revision");
    expect(buyerAction("analysis_complete",{comparison:"other"})).toBe("comparison");
    expect(buyerAction("analysis_complete")).toBe("single");
    expect(buyerAction("reply_copied")).toBe("copy");
  });
});
