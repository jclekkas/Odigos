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
  const rows = labels.map((_,i) => columns.map((_,j) => parseCents(values[i+"-"+j] || "")));
  const totals = columns.map((_,j) => rows.slice(0,-1).reduce<number|null>((sum,row) =>
    sum === null || row[j] === null ? null : sum + row[j], 0));
  const example = [["30,900","30,900"],["2,400","2,400"],["350","350"],["85","85"],["0","1,495"],["0","0"],["33,735","35,230"]];
  const delta = (a:number|null,b:number|null) => a===null || b===null ? "" : a===b ? "No change" : format(Math.abs(b-a)) + (b>a ? " more" : " less");
  return <section className="prices not-prose my-6 rounded-xl border bg-card p-4 sm:p-6 space-y-4">
    <h2 className="text-xl font-semibold">{compare ? "Check the final numbers" : "Out-the-door price calculator"}</h2>
    <p className="text-sm text-muted-foreground">Use dollar amounts before a trade or down payment. Enter sales tax in dollars. Enter 0 for confirmed zero charges and leave unknowns blank. These figures stay in this page.</p>
    <div className="flex gap-5 text-sm">
      <button type="button" className="underline" onClick={()=>setValues(Object.fromEntries(example.flatMap((row,i)=>row.map((v,j)=>[i+"-"+j,v]))))}>Load fictional example</button>
      <button type="button" className="underline" onClick={()=>setValues({})}>Clear</button>
    </div>
    {labels.map((label,i)=><fieldset key={label} className="min-w-0">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex gap-3">{columns.map((column,j)=>{
        const id=i+"-"+j;
        const invalid=!!values[id] && rows[i][j]===null;
        return <label key={column} className="flex-1 min-w-0 text-xs text-muted-foreground">{compare && column}
          <input aria-label={column+" "+label} aria-invalid={invalid} autoComplete="off" inputMode="decimal" className="block w-full mt-1 border rounded-md p-2 bg-background text-base text-foreground tabular-nums" placeholder="$" value={values[id] || ""} onChange={e=>setValues({...values,[id]:e.target.value})}/>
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
      {compare && totals.every(v=>v!==null) && <p className="border-t pt-2 text-lg font-semibold">Net change · {delta(totals[0],totals[1])}</p>}
    </div>
  </section>;
}
