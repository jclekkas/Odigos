export const checks: Record<string,{title:string; example:string; ask:string; sources:string[]}> = {
  texas: {
    title:"What is a deputy fee in Texas?",
    example:"A deputy fee can relate to a title or registration service performed by a county-authorized deputy. Separate it from the dealer’s documentary charge. On a $25,000 dealer purchase with a qualifying $5,000 trade, the $20,000 vehicle tax base produces $1,250 at 6.25%, before other taxable items.",
    ask:"Which deputy handled this transaction, what service did they perform and where does the county list that fee?",
    sources:["https://comptroller.texas.gov/taxes/motor-vehicle/sales-use.php","https://www.txdmv.gov/sites/default/files/body-files/Chapter-217-Adopt.pdf#page=227"]
  },
  hawaii: {
    title:"Are cars more expensive in Hawaii?",
    example:"Compare delivered prices for the same trim. A mainland quote of $27,500 plus $1,800 in shipping comes to $29,300 before tax and registration. That is $300 more than a $29,000 local offer at the same stage. Check whether freight is already in the price. Hawaii’s general excise tax (GET) applies to the seller. The seller can choose to pass it on.",
    ask:"Does this price already include shipping and GET? Please separate any pass-on from registration and weight fees.",
    sources:["https://tax.hawaii.gov/get/FAQ/"]
  },
  california: {
    title:"Is an $85 California document fee allowed?",
    example:"The DMV distinguishes participating private industry partners ($85 maximum) from other dealers ($70). An $85 quote is $15 above the lower limit. Check participation before drawing a conclusion. Trading a vehicle does not reduce the taxable selling price in California.",
    ask:"Can you confirm DMV partner status and separate document processing from electronic filing and registration?",
    sources:["https://www.dmv.ca.gov/portal/handbook/vehicle-industry-registration-procedures-manual-2/collection-and-payment-of-fees-and-penalties/dealers-document-preparation-and-electronic-filing-service-fee/","https://cdtfa.ca.gov/industry/motor-vehicle-dealers/industry-topics.htm"]
  },
  florida: {
    title:"Why does the county tax look smaller than expected?",
    example:"For a typical taxable vehicle sale, Florida’s 6% state tax and the county surtax have different bases. On $20,000 with an illustrative 1% county rate, state tax is $1,200 and the county portion is $50 on the first $5,000. A qualifying same-transaction trade may reduce the taxable amount.",
    ask:"Which county rate and taxable subtotal did you use? Please list the state tax and county surtax separately.",
    sources:["https://floridarevenue.com/taxes/taxesfees/Pages/sales_tax.aspx","https://floridarevenue.com/Forms_library/current/gt800019.pdf","https://floridarevenue.com/Forms_library/gt800030.pdf"]
  },
  "new-york": {
    title:"What does the $175 dealer fee cover?",
    example:"A dealer may charge up to $175 to handle title and registration paperwork. Government charges are separate. If the quote says $325 for DMV and processing combined, ask for the split before comparing the service portion to $175.",
    ask:"Please separate the dealer service fee from DMV charges and show any qualifying trade allowance in the taxable amount.",
    sources:["https://dmv.ny.gov/titles/acceptable-proofs-of-ownership-for-vehicles","https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/taxable_receipt.htm"]
  }
};

export function estimateTax(base:number, state:string, rate:string, credit:number) {
  if (!/^\d{1,2}(\.\d{1,4})?$/.test(rate) || Number(rate)>20 || credit>base) return null;
  const taxable = base-credit;
  const percent = (amount:number,r:number)=>Math.round(amount*Math.round(r*10000)/1e6);
  if(state==="florida") return percent(taxable,6)+percent(Math.min(taxable,500000),Number(rate));
  return percent(taxable,state==="texas"?6.25:state==="hawaii"?4.712:Number(rate));
}
