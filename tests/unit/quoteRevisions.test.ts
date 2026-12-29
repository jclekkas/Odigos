import { describe, expect, it } from "vitest";
import { parseDealerQuoteFacts } from "../../server/dealerQuoteText";
import { extractCompetingQuote } from "../../server/buyerReportedValuation";

const original = "New 2026 Honda CR-V EX, California dealer. Cash purchase. Selling price $30,000 including destination. Dealer doc fee $499. Paint protection $1,495. Sales tax $2,400. Title and registration $350. Out-the-door price $35,244. No trade-in, rebates or financing.";
const revised = "New 2026 Honda CR-V EX, California dealer (DMV private industry partner). Revised cash price. Selling price $30,900 including destination. Dealer doc fee $85. Sales tax $2,400. Title and registration $350. No dealer add-ons. Out-the-door price $33,735. Cash in full.";

describe("California cash worksheets", () => {
  it("doesn't treat charges before an explicit denial as rebates", () => {
    const facts = parseDealerQuoteFacts(original);
    expect(facts.rebateLines).toEqual([]);
    expect(parseDealerQuoteFacts("Doc fee $499. No rebates.").rebateLines).toEqual([]);
    expect(facts.docFees.map(f => f.amount)).toEqual([499]);
    expect(facts.addOnFees.map(f => f.amount)).toEqual([1495]);
  });
  it("keeps government charges equal across the two versions", () => {
    expect(extractCompetingQuote(original)).toMatchObject({taxAndFees:2750,docFee:499,addOns:1495,outTheDoor:35244});
    expect(extractCompetingQuote(revised)).toMatchObject({taxAndFees:2750,docFee:85,addOns:0,outTheDoor:33735});
    expect(extractCompetingQuote(revised.replace("Sales tax $2,400.", ""))?.taxAndFees).toBeNull();
  });
});
