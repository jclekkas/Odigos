import { useEffect } from "react";
import { Link } from "wouter";
import ArticleLayout from "@/components/ArticleLayout";
import QuoteWorksheet from "@/components/QuoteWorksheet";
import { setSeoMeta } from "@/lib/seo";
import { getSeoMeta } from "@shared/seoMetadata";
import { trackPageView } from "@/lib/tracking";

const path = "/buyers-order-checker";
export default function BuyersOrderChecker() {
  useEffect(()=>{ setSeoMeta({...getSeoMeta(path)!,path}); trackPageView(path); },[]);
  return <ArticleLayout title="Buyer’s order checker">
    <h1 className="text-3xl font-bold tracking-tight mb-4">Does your buyer’s order match the dealer quote?</h1>
    <p>Compare the written price you agreed to with the final paperwork. Start with the same vehicle, equipment and rebate conditions. Use the out-the-door price before financing, not the amount financed or total loan payments.</p>
    <QuoteWorksheet compare />
    <div className="space-y-4 leading-relaxed">
      <h2 className="font-semibold text-xl">What changed before signing?</h2>
      <p>In the fictional example, the selling price stays at $30,900. A $1,495 package takes the total from $33,735 to $35,230. Both totals add up. The new charge still deserves a question.</p>
      <blockquote className="border-l-2 pl-4">I see a new package on the buyer’s order. Can you show me where I agreed to it and send an updated itemized total without it?</blockquote>
      <p>Check the VIN, trade allowance, payoff, deposit credit, APR and term separately. This worksheet checks arithmetic. It cannot determine whether a fee is lawful or a vehicle is fairly priced.</p>
      <p>For written quotes, <Link className="underline" href="/analyze?compare=1">compare two dealer messages</Link>. You can also <Link className="underline" href="/car-dealer-fees-by-state">check state fee rules</Link> or <Link className="underline" href="/calculate-out-the-door-price">calculate a single out-the-door price</Link>.</p>
    </div>
  </ArticleLayout>;
}
