import { useEffect } from "react";
import { Link } from "wouter";
import ArticleLayout from "@/components/ArticleLayout";
import { setSeoMeta } from "@/lib/seo";
import { getSeoMeta } from "@shared/seoMetadata";

const path="/used-car-dealer-fees";
export default function UsedFees() {
  useEffect(()=>setSeoMeta({...getSeoMeta(path)!,path}),[]);
  return <ArticleLayout title="Used car dealer fees">
    <h1 className="text-4xl font-semibold tracking-tight">How much are dealer fees on a used car?</h1>
    <div className="mt-6 space-y-5 leading-relaxed [&_a]:underline [&_h2]:text-2xl [&_h2]:font-semibold">
      <p>Start with the difference between the advertised price and the written out-the-door total. Subtract itemized taxes, title and registration. What remains is the amount to reconcile with the dealer, including any products you chose.</p>
      <h2>Why the cheaper listing can cost more</h2>
      <p>Fictional offers for the same used car, before financing or a trade. Taxes and official fees are illustrative dollar amounts.</p>
      <table className="w-full text-right text-sm tabular-nums [&_th:first-child]:text-left [&_tr]:border-b [&_th]:py-3">
        <thead><tr><th>Line item</th><th>Dealer A</th><th>Dealer B</th></tr></thead>
        <tbody>{[["Selling price","$18,900","$19,400"],["Documentation","$250","$200"],["Reconditioning","$995","Included"],["Protection package","$495","$0"],["Tax and registration","$1,450","$1,400"],["Total","$22,090","$21,000"]].map(([label,a,b])=>
          <tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table>
      <p>Dealer A advertises the car for $500 less, but the total is $1,090 higher. Its paperwork, reconditioning and protection charges add up to $1,740. Dealer B lists only $200 in that group.</p>
      <Link href="/calculate-out-the-door-price">Calculate your own dealer fees and taxes</Link>
      <h2>Three questions before a deposit</h2>
      <ol className="list-decimal pl-5 space-y-3">
        <li>Is the <Link href="/dealer-reconditioning-fee">reconditioning charge</Link> already included in the listing? Ask for a repair invoice tied to this vehicle.</li>
        <li>Does the advertised price depend on financing, a trade, or buying an extra product? Ask for the price without those conditions.</li>
        <li>Which charges go to the government? Check the <Link href="/car-dealer-fees-by-state">state guide</Link> before comparing a service fee with a registration charge.</li>
      </ol>
      <h2>Ask for a comparable offer</h2>
      <blockquote className="border-l-2 pl-4">Please send a buyer’s order for this VIN showing the selling price, each dealer charge, tax and government fees. Show the total without the protection package and explain where the advertised price includes reconditioning.</blockquote>
      <p><Link href="/how-to-compare-car-deals">Compare competing offers</Link> or <Link href="/buyers-order-checker">check the revised buyer’s order</Link> against the original quote.</p>
    </div>
  </ArticleLayout>;
}
