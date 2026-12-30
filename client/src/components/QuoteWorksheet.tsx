import { usePaperwork } from "./usePaperwork";
import { checks, estimateTax } from "@/data/feeChecks";
import { STATE_FEES } from "@/data/stateFees";
import { Link, useSearch } from "wouter";
import { useState } from "react";

const labels = ["Selling price after discounts", "Sales tax", "Title and registration", "Dealer fees", "Add-ons", "Other charges", "Printed total (optional)"];
const money = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"});
const format = (cents: number) => money.format(cents / 100);

export function parseCents(value: string) {
  const clean = value.trim().replace(/^\$/, "");
  if (!/^(?:\d{1,8}|\d{1,2},\d{3},\d{3}|\d{1,3},\d{3})(?:\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean.replaceAll(",", "")) * 100);
}

export default function QuoteWorksheet({compare = false}: {compare?: boolean}) {
  const columns = compare ? ["Agreed", "Paperwork"] : ["Amount"];
  const [values, setValues] = useState<Record<string,string>>({});
  const search = useSearch();
  const {progress,update,clear,edit,demo} = usePaperwork(compare,new URLSearchParams(search).get("from")==="home");
  const initial = new URLSearchParams(search).get("state") || "";
  const [state,setState] = useState(Object.prototype.hasOwnProperty.call(STATE_FEES,initial)?initial:"");
  const [estimate,setEstimate] = useState(false);
  const [partner,setPartner] = useState("");
  const [used,setUsed] = useState(false);
  const [rate,setRate] = useState("");
  const [trade,setTrade] = useState("0");
  const [extra,setExtra] = useState("0");
  const fixed = state==="texas" || state==="hawaii";
  const canTrade = ["texas","florida","new-york"].includes(state);
  const cap = state==="new-york"?175:state==="california"?(partner==="no"?70:85):null;
  const field = "mt-1 block w-full min-w-0 rounded-md border bg-background px-3 py-2 text-base text-foreground";
  const reset = () => {setEstimate(false);setTrade("0");setExtra("0");setRate("");setPartner("");setState("");setUsed(false);};
  const rows = labels.map((_,i) => columns.map((_,j) => parseCents(values[i+"-"+j] || "")));
  const price=rows[0][0], allowance=canTrade?parseCents(trade):0, extras=parseCents(extra);
  if(estimate && !compare) rows[1][0] = price===null || allowance===null || extras===null || allowance>price ? null :
    estimateTax(price+extras,state,fixed?"0":rate,allowance);
  const totals = columns.map((_,j) => rows.slice(0,-1).reduce<number|null>((sum,row) =>
    sum === null || row[j] === null ? null : sum + row[j], 0));
  const ready = totals.every((t,j)=> t!==null && (rows[0][j]??0)>0 && (!values["6-"+j] || rows[6][j]!==null));
  const differs = rows.slice(0,6).some(([a,b])=>a!==b) || totals.some((t,j)=>rows[6][j]!==null && t!==rows[6][j]);
  const example = [["30,900","30,900"],["2,400","2,400"],["350","350"],["85","85"],["0","1,495"],["0","0"],["33,735","35,230"]];
  const delta = (a:number|null,b:number|null) => a===null || b===null ? "" : a===b ? "No change" : format(Math.abs(b-a)) + (b>a ? " more" : " less");
  return <section className="prices not-prose my-6 rounded-xl border bg-card p-4 sm:p-6 space-y-4">
    <h2 className="text-xl font-semibold">{compare ? "Check the final numbers" : "Out-the-door price calculator"}</h2>
    <p className="text-sm text-muted-foreground">Use dollar amounts before a trade or down payment. {compare ? "Enter sales tax in dollars." : "Enter quoted tax in dollars or estimate it below."} Enter 0 for confirmed zero charges and leave unknowns blank. These figures stay in this page.</p>
    <div className="flex gap-5 text-sm">
      <button type="button" className="underline" onClick={()=>{reset();clear(true);setValues(Object.fromEntries(example.flatMap((row,i)=>row.map((v,j)=>[i+"-"+j,v]))))}}>Load fictional example</button>
      <button type="button" className="underline" onClick={()=>{reset();clear(false);setValues({})}}>Clear</button>
    </div>
    {compare && demo && <p role="status">Fictional example · Select Clear to start your own comparison.</p>}
    {!compare && <>
      <div className="grid gap-3 sm:grid-cols-2 text-sm font-medium">
        <label>Registration state<select className={field} value={state} onChange={e=>{setState(e.target.value);setPartner("");setTrade("0");setRate("");setValues({...values,"1-0":""})}}>
          <option value="">Choose a state</option>
          {Object.values(STATE_FEES).map(s=><option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select></label>
        <label>Vehicle<select className={field} value={used?"used":"new"} onChange={e=>setUsed(e.target.value==="used")}><option value="new">New</option><option value="used">Used</option></select></label>
      </div>
      {used && <p className="text-sm">Check whether reconditioning is already in the selling price. <Link className="underline" href="/used-car-dealer-fees">See a used-car example</Link></p>}
      {state && <p className="text-sm"><Link className="underline" href={"/car-dealer-fees-"+state}>Review {STATE_FEES[state].name} registration and dealer fees</Link></p>}
      {state==="california" && <label className="block text-sm">DMV private industry partner<select className={field} value={partner} onChange={e=>setPartner(e.target.value)}><option value="">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>}
      <label className="flex items-center gap-3 min-h-11 font-medium"><input type="checkbox" className="size-5" checked={estimate} onChange={e=>setEstimate(e.target.checked)}/>Estimate tax from the selling price</label>
      {estimate && <div className="space-y-3 rounded-lg border p-4 text-sm">
        <p>{state==="texas"?"Texas dealer sale · 6.25%":state==="hawaii"?"Hawaii · Illustrative maximum GET pass-on of 4.712%. Switch this off if GET is included or the seller passes on less.":state==="florida"?"Florida · 6% state tax plus county surtax on the first $5,000.":"Enter the combined rate for your registration address. Confirm local rates with your tax authority."}</p>
        {!fixed && <label className="block">{state==="florida"?"County surtax (%)":"Combined tax rate (%)"}<input className={field} inputMode="decimal" value={rate} onChange={e=>setRate(e.target.value)}/></label>}
        {canTrade && <label className="block">Qualifying trade-in allowance ($)<input className={field} inputMode="decimal" value={trade} onChange={e=>setTrade(e.target.value)}/></label>}
        <label className="block">Taxable fees and extras already listed below ($)<input className={field} inputMode="decimal" value={extra} onChange={e=>setExtra(e.target.value)}/></label>
        <p>Standard dealer purchases only. Enter taxable extras here for tax calculation only. {canTrade?"A trade changes this tax estimate only. The total is before applying your trade as payment.":state==="california"?"California uses the selling price before trade.":"No trade adjustment applied."} For exemptions, special rules or other trade credits, enter the quoted tax manually.</p>
        {checks[state]?.sources.map((url)=><a key={url} className="inline-block underline mr-4" href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} ↗</a>)}
      </div>}
    </>}
    {labels.map((label,i)=> estimate && !compare && i===1 ?
      <p key={label} className="font-semibold" aria-live="polite">Estimated tax · {rows[1][0]===null?"Check the price, rate (0–20%) and taxable amounts":format(rows[1][0])}</p> :<fieldset key={label} className="min-w-0">
      <legend className="text-sm font-medium">{label}</legend>
      {i===3 && !compare && cap && <p className="text-sm">Enter only the {state==="new-york"?"title and registration service":"document processing"} fee here. Use Other charges for separate services. {state==="california"&&!partner?"Confirm partner status ($70 or $85 limit).":"Limit: $"+cap+"."}
        {rows[3][0]!==null && rows[3][0] > cap*100 && <strong> Review {format(rows[3][0]-cap*100)} above the {state==="california"&&!partner?"higher ":""}limit.</strong>}</p>}
      <div className="flex gap-3">{columns.map((column,j)=>{
        const id=i+"-"+j;
        const invalid=!!values[id] && rows[i][j]===null;
        return <label key={column} className="flex-1 min-w-0 text-xs text-muted-foreground">{compare && column}
          <input aria-label={column+" "+label} aria-invalid={invalid} autoComplete="off" inputMode="decimal" className="block w-full mt-1 border rounded-md p-2 bg-background text-base text-foreground tabular-nums" placeholder="$" value={values[id] || ""} onChange={e=>{if(e.target.value || progress.started) edit();setValues({...values,[id]:e.target.value})}}/>
          {invalid && <span className="text-destructive">Enter dollars and up to two decimals.</span>}
        </label>;
      })}</div>
      {compare && i<6 && rows[i][0]!==rows[i][1] && <p className="text-sm mt-1 font-semibold text-right text-amber-900 dark:text-amber-200">{delta(rows[i][0],rows[i][1])}</p>}
    </fieldset>)}
    <div aria-live="polite" className="rounded-lg bg-muted p-4 space-y-2 tabular-nums">
      {totals.map((total,j)=> <div key={j}>
        <strong>{compare ? columns[j] : "Out-the-door"} total · {total===null ? "Incomplete" : format(total)}</strong>
        {total!==null && rows[6][j]!==null && <p className="text-sm">{total===rows[6][j] ? "Printed total matches." : "Printed total is "+delta(total,rows[6][j])+" than the items. Ask for a breakdown."}</p>}
      </div>)}
      {!compare && rows[4][0]!==null && rows[4][0] > 0 && <p className="text-sm">Ask for a second quote without the {format(rows[4][0])} in add-ons, including any tax adjustment.</p>}
      {compare && totals.every(v=>v!==null) && <p className="border-t pt-2 text-lg font-semibold">Net change · {delta(totals[0],totals[1])}</p>}
    </div>
    {compare && !demo && (progress.discrepancy===null ? <>
      {!ready && <p className="text-sm">Enter a positive price and all five charge amounts on each side. Printed totals are optional.</p>}
      <button type="button" className="rounded-lg bg-primary px-4 min-h-12 text-primary-foreground disabled:opacity-50" disabled={!ready}
        onClick={()=>update({discrepancy:differs})}>Confirm comparison</button>
    </> : <div className="space-y-4">
      <p role="status" className="font-semibold">{differs ? "Figures differ. Ask for an itemized explanation before signing." : "The amounts you entered match."}</p>
      {progress.discrepancy && <fieldset><legend>Did the dealer correct the paperwork?</legend>
        {(["yes","no","pending"] as const).map((v,i)=><button key={v} type="button" aria-pressed={progress.correction===v}
          className="rounded-lg border px-4 min-h-11 mr-2 mt-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          onClick={()=>update({correction:v})}>{["Yes","No","Still waiting"][i]}</button>)}</fieldset>}
      <fieldset><legend>Was this comparison useful?</legend>
        {[true,false].map(v=><button key={String(v)} type="button" aria-pressed={progress.useful===v}
          className="rounded-lg border px-4 min-h-11 mr-2 mt-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          onClick={()=>update({useful:v})}>{v?"Yes":"No"}</button>)}</fieldset>
      <p className="text-sm">Answers are optional. Only shared with usage analytics enabled. Your dollar amounts stay here.</p>
    </div>)}
  </section>;
}
