import {useEffect,useState} from "react";
import {Link} from "wouter";
import ArticleLayout from "@/components/ArticleLayout";
import {setSeoMeta} from "@/lib/seo";
import {getSeoMeta} from "@shared/seoMetadata";
import rows from "@/data/coverage.json";

const repo="https://github.com/jclekkas/Odigos";
const link="font-medium text-primary underline underline-offset-4";
function useMeta(path:string) {
  const meta=getSeoMeta(path)!;
  useEffect(()=>setSeoMeta({title:meta.title,description:meta.description,path}),[path,meta.title,meta.description]);
}

export function OpenSource(){
  useMeta("/open-source");
  return <ArticleLayout title="Open source" showBreadcrumbs={false}>
    <div className="space-y-6 leading-relaxed">
      <p className="text-sm font-semibold text-muted-foreground">ODIGOS / MIT LICENSE</p>
      <h1 className="text-4xl font-semibold tracking-tight">Check the deal. Inspect the code.</h1>
      <p>We built Odigos so a car buyer can question a charge before signing. The hosted checker is free. You can also inspect, change and run the code yourself.</p>
      <section className="rounded-xl border bg-muted/40 p-5 space-y-3">
        <h2 className="text-xl font-semibold">Try a $1,495 difference</h2>
        <p>Open the worksheet and choose “Load fictional example”. Compare the add-ons in both columns. The totals add up, but the paperwork includes an extra package.</p>
        <Link className={link} href="/buyers-order-checker">Open the worksheet →</Link>
      </section>
      <h2 className="text-2xl font-semibold">What makes a decision?</h2>
      <p>The worksheet and calculator do arithmetic in your browser. For written quotes, OpenAI helps interpret the text. <a className={link} href={repo+"/blob/main/server/ruleEngine.ts"}>Published rules</a> check the extracted figures and flag missing information. Always compare results with the original document.</p>
      <p><Link className={link} href="/transparency">Check state sources and limitations</Link></p>
      <p>Remove identifiers before sharing a quote. Odigos retains structured details. Commercial use of aggregated pricing requires a separate opt-in. The <Link className={link} href="/privacy">privacy policy</Link> explains retention and analytics. Buyer records are private.</p>
      <h2 className="text-2xl font-semibold">Run your own copy</h2>
      <p>Install Node.js 24 and Git. The worksheet works without a key or database. Full analysis requires a model provider and may incur charges.</p>
      <pre className="rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap break-all"><code>{"git clone "+repo+".git\ncd Odigos\nnpm ci\nnpm run dev"}</code></pre>
      <p>Open localhost:5000/buyers-order-checker. For configuration, see the <a className={link} href={repo+"#self-hosting"}>installation guide</a>.</p>
      <section className="rounded-xl border p-5 space-y-3">
        <h2 className="text-xl font-semibold">Did you run Odigos locally?</h2>
        <p>Independent users can help us count working installations. With your local server running, open a second terminal in the repository.</p>
        <code className="block rounded-md bg-muted p-3 break-all text-sm">npm run confirm:install</code>
        <p>Type CONFIRM only if you want to share a random receipt. Nothing is sent automatically. Keep the receipt file to avoid duplicate reports.</p>
        <Link className={link} href="/privacy#installation">What gets recorded?</Link>
      </section>
      <h2 className="text-2xl font-semibold">Contribute a correction</h2>
      <p>Choose a <a className={link} href={repo+"/blob/main/ROADMAP.md"}>first task</a>, cite a government source or add a fictional test. Follow the <a className={link} href={repo+"/blob/main/CONTRIBUTING.md"}>contribution guide</a>. Never post real paperwork.</p>
      <a className={link} href={repo}>View Odigos on GitHub ↗</a>
    </div>
  </ArticleLayout>;
}

export function SourceStatus({code}:{code:string}){
  const row=rows.find(s=>s.code===code);
  if(!row) return null;
  return <section className="mb-6 rounded-lg border p-4 text-sm space-y-2">
    <h2 className="font-semibold">{row.name} · {row.status==="verified"?"Core fields sourced":row.status==="partial"?"Partial sources":"Sources needed"}</h2>
    <p>{row.note} Review date {row.reviewed || "unavailable"}.</p>
    <div className="flex flex-wrap gap-x-4">{row.links.map((url,i)=><a key={url} className={link+" py-2 break-all"} href={url}>{new URL(url).hostname} ({i+1})</a>)}</div>
    <Link href="/transparency" className={link}>How we check state data</Link>
  </section>;
}

export function Transparency(){
  useMeta("/transparency");
  const [query,setQuery]=useState("");
  const filtered=rows.filter(r=>[r.name,r.code].some(s=>s.toLowerCase().startsWith(query.trim().toLowerCase())));
  return <ArticleLayout title="Accuracy and transparency" showBreadcrumbs={false}>
    <h1 className="text-4xl font-semibold tracking-tight mb-5">What we could verify</h1>
    <p>Coverage across the 50 states and Washington, DC. Counts come from the <a className={link} href={repo+"/tree/main/data"}>published dataset</a> at build time. They measure sourcing, not prediction accuracy.</p>
    <dl className="grid grid-cols-3 gap-2 my-6">{Object.entries({verified:"Core fields sourced",partial:"Partial sources",needs_source:"Sources needed"}).map(([key,label])=><div key={key} className="flex flex-col-reverse justify-end rounded-lg border p-3"><dt className="text-sm">{label}</dt><dd className="text-3xl font-semibold tabular-nums">{rows.filter(r=>r.status===key).length}</dd></div>)}</dl>
    <p>Core fields cover a documentation fee rule and a state tax rate. Partial means some evidence is missing. A dated notice may have expired. Typical ranges, local taxes and registration costs can still differ. Check the linked rules for the transaction date.</p>
    <p className="mt-4">We review sources quarterly. <a className={link} href={repo+"/blob/main/CONTRIBUTING.md"}>Suggest a correction</a> with a primary source. <Link className={link} href="/open-source">See how Odigos works</Link>.</p>
    <label className="block font-medium my-6">Find a state or DC<input type="search" value={query} onChange={e=>setQuery(e.target.value)} className="block mt-2 w-full rounded-md border bg-background p-3" placeholder="State name or two-letter code"/></label>
    <p role="status" className="mb-3 text-sm">{filtered.length} of {rows.length} jurisdictions</p>
    {filtered.map(r=><SourceStatus key={r.code} code={r.code}/>)}
  </ArticleLayout>;
}
