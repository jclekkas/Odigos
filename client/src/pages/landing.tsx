import { Link } from "wouter";
import Home from "./home";

export default function Landing(){
  return <Home landing>
    <section id="tools" tabIndex={-1} className="mt-12 border-t pt-9">
      <h2 className="text-3xl font-semibold tracking-tight">Free tools</h2>
      <div className="mt-5 grid md:grid-cols-2 gap-x-12">
        {[
          ["/calculate-out-the-door-price","Calculate the out-the-door price","Add up tax, fees and extras in your browser."],
          ["/buyers-order-checker","Check your buyer’s order","Find changes between the quote and the final paperwork."],
          ["/used-car-dealer-fees","Compare used-car fees","See why the lower advertised price can cost more."],
          ["/glossary","Look up a charge","Find the meaning of PTA, processing and other labels."],
          ["/how-to-compare-car-deals","Compare two car deals","Separate price differences from financing terms."],
          ["/car-dealer-fees-by-state","Check dealer fees by state","See which documentation fee limits have a source."],
        ].map(([href,label,detail])=><Link key={href} href={href} className="border-t py-5 group">
          <strong className="group-hover:underline">{label} <span aria-hidden>→</span></strong>
          <span className="block mt-1 text-sm text-muted-foreground">{detail}</span>
        </Link>)}
      </div>
    </section>
    <section id="faq" className="mt-8 max-w-3xl">
      <h2 className="text-2xl font-semibold mb-4">Common questions</h2>
      {[
        ["What does it cost?", "The full review. Free."],
        ["What can I check?", "Check itemized charges, missing information, arithmetic and verified state fee limits. Get a draft reply you can edit. A factory window sticker MSRP does not verify market value. Independent market valuation requires separate price evidence."],
        ["Who sees my information?", "Remove identifiers first. OpenAI processes submitted quotes. Odigos stores structured pricing information and may use anonymized aggregate signals commercially only if you opt in for that quote. We do not sell leads or send your quote to dealers."],
        ["How do I compare offers?", "Enter the new quote first. Expand Compare another quote to add the original. For a calculation without AI, use the buyer’s order checker."],
      ].map(([q,a])=><details key={q} className="border-t py-1"><summary className="font-medium">{q}</summary><p className="pb-4 text-muted-foreground">{a}</p></details>)}
    </section>
  </Home>;
}
