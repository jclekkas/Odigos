import { useState } from "react";
import { Link } from "wouter";
import { ArrowUpRight } from "lucide-react";

export default function PriceExample() {
  const [included,setIncluded]=useState(true);
  const total = included ? "$35,230" : "$33,735";
  return <aside id="price-example" tabIndex={-1} className="prices min-w-0 lg:pt-3 scroll-mt-20" aria-label="Fictional quote comparison">
    <div className="flex items-center justify-between border-t-2 border-foreground py-4">
      <h2 className="font-semibold text-lg tracking-tight">Before you sign</h2>
      <span className="text-xs text-muted-foreground">Fictional example</span>
    </div>
    <table className="w-full text-right text-sm sm:text-base">
      <caption className="sr-only">Agreed price compared with the final paperwork</caption>
      <thead><tr className="text-xs text-muted-foreground"><th className="text-left pb-3">Item</th><th className="pb-3">Agreed</th><th className="pb-3">Paperwork</th></tr></thead>
      <tbody>{[
        ["Selling price","$30,900","$30,900"],["Tax and fees","$2,835","$2,835"],
        ["Protection","$0",included?"$1,495":"$0"],["Total","$33,735",total],
      ].map(([label,first,last])=>
        <tr key={label} className={`border-t ${first!==last && label!=="Total" ? "bg-amber-100/70 text-amber-950 dark:bg-amber-950 dark:text-amber-100" : ""} ${label==="Total" ? "font-bold border-foreground" : ""}`}>
          <th scope="row" className="py-3 pl-1 text-left font-[inherit]">{label}</th><td>{first}</td><td className="pr-1">{last}</td>
        </tr>)}</tbody>
    </table>
    <div className="border-y py-5 my-2" aria-live="polite">
      <p className="text-3xl tracking-tight font-semibold">{included ? "$1,495 more" : "Prices match"}</p>
      <p className="mt-2 text-sm leading-relaxed">{included ? "Both totals add up. The dealer added a protection package to the paperwork." : "Without the package, the paperwork matches the agreed price."}</p>
    </div>
    <button type="button" className="block text-sm font-semibold text-primary underline underline-offset-4 min-h-11" onClick={()=>setIncluded(!included)}>
      {included ? "Remove the package" : "Restore the package"}
    </button>
    <button type="button" className="lg:hidden block min-h-11 text-sm underline" onClick={() => window.dispatchEvent(new Event("odigos:focus-editor"))}>Back to my quote</button>
    <Link className="inline-flex min-h-11 items-center gap-1 text-sm font-medium hover:underline" href="/buyers-order-checker">Check your own paperwork <ArrowUpRight aria-hidden size={17}/></Link>
  </aside>;
}
