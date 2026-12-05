// @vitest-environment jsdom
import "@testing-library/jest-dom";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import LeaseMathBlock from "../../client/src/components/LeaseMathBlock.js";
import type { LeaseMathResult } from "@shared/schema";

const unverified = {
  apr: 4.32,
  rateMarkup: null,
  paymentValidation: null,
  residualCheck: null,
  acquisitionFeeBenchmark: {
    charged: 795,
    brandStandard: 595,
    overage: 200,
    isMarkedUp: false,
    verification: "unverified",
    classification: "unverified_difference",
    informationalOnly: true,
    canUnlockGo: false,
    sourceStatus: "needs_source",
  },
  brandMatched: "Honda",
  buyerBenchmark: {
    verification: "unverified",
    sourceStatus: "needs_source",
    informationalOnly: true,
    canUnlockGo: false,
    moneyFactorDifference: 0.0011,
    acquisitionFeeDifference: 200,
    note: "Honda buyer benchmarks are unverified (needs_source).",
  },
} as LeaseMathResult;

describe("LeaseMathBlock", () => {
  it("does not call an unverified buyer benchmark a markup", () => {
    render(<LeaseMathBlock leaseMath={unverified} />);
    expect(screen.getByTestId("lease-math-block").textContent).toMatch(/cannot support a GO/i);
    expect(screen.getByTestId("lease-math-block").textContent).not.toMatch(/markup/i);
  });

  it("shows a buy rate only when the quote itself printed one", () => {
    render(
      <LeaseMathBlock
        leaseMath={{
          ...unverified,
          buyerBenchmark: null,
          acquisitionFeeBenchmark: null,
          rateMarkup: {
            dealerAPR: 4.8,
            buyRateAPR: 2.4,
            markupAPR: 2.4,
            markupPerMonth: 62,
            totalMarkupDollars: 2232,
          },
          worksheet: {
            disclosedMarkup: {
              chargedMoneyFactor: 0.002,
              buyRateMoneyFactor: 0.001,
              extraRentOverTerm: 2232,
            },
          },
        } as LeaseMathResult}
      />,
    );
    expect(screen.getByText(/Buy rate printed on the quote/i)).toBeInTheDocument();
  });

  it("shows missing Regulation M disclosures, lease-tax abstention, and dealer questions", () => {
    render(
      <LeaseMathBlock
        leaseMath={{
          apr: 2.4,
          rateMarkup: null,
          paymentValidation: null,
          residualCheck: null,
          acquisitionFeeBenchmark: null,
          brandMatched: null,
          buyerBenchmark: null,
          worksheet: {
            baseMonthlyPayment: 377.26,
            afterTaxMonthlyPayment: null,
            effectiveMonthlyCost: 453.65,
            totalContractualCost: 16331.36,
            grossCapCost: 32650,
            adjustedCapCost: 32650,
            depreciationMonthly: 323.61,
            rentChargeMonthly: 53.65,
            moneyFactor: 0.001,
            aprEquivalent: 2.4,
            residualPercent: null,
            residualDollars: 21000,
            termMonths: 36,
            annualMileage: 12000,
            dispositionFee: 350,
            excessMileageRate: 0.25,
            advertisedPaymentIsNotFullCost: true,
            residualContradiction: false,
            capCostContradiction: false,
            missingTerm: false,
            undisclosedCapCost: false,
            conditionalIncentiveUnconfirmed: false,
            negativeEquity: null,
            tradeEquity: null,
            dealerQuestions: ["Ask the dealer to itemize the amount due at signing: first payment, fees, taxes, cap reduction, and refundable security deposits."],
            taxTreatment: {
              method: "abstain",
              sourceStatus: "needs_source",
              statement: "State lease-tax treatment for OH was not applied. No fetched official source says whether tax is charged on each monthly payment, upfront on the total of payments, or on the capitalized cost (needs_source).",
            },
            dueAtSigning: { stated: 3500, computed: 3227.26, reconciles: false, discrepancy: 272.74 },
            securityDeposits: { count: 1, total: 450, refundable: true, statedMoneyFactorReduction: null, reductionApplied: false, note: "Security deposits are on the quote." },
            disclosedMarkup: null,
            paymentComparison: { compared: true, basis: "pre_tax", expected: 377.26, quoted: 377.26, discrepancy: 0, reason: "The quoted pre-tax payment matches the money-factor formula." },
            aprConflict: { statedApr: 4.8, moneyFactor: 0.001, moneyFactorApr: 2.4 },
            disclosures: [
              { classification: "statutory", title: "Early termination", present: false, sourceStatus: "sourced" },
              { classification: "recommended", title: "Effective monthly cost", present: false, sourceStatus: "needs_source" },
            ],
          },
        }}
      />,
    );
    expect(screen.getByTestId("lease-missing-disclosures").textContent).toMatch(/Early termination/);
    expect(screen.getByTestId("lease-missing-disclosures").textContent).toMatch(/unresolved/);
    expect(screen.getByTestId("lease-tax-abstention").textContent).toMatch(/needs_source/);
    expect(screen.getByTestId("lease-dealer-questions").textContent).toMatch(/amount due at signing/i);
    expect(screen.getByTestId("lease-apr-conflict").textContent).toMatch(/4\.80% APR/);
    expect(screen.getByTestId("lease-apr-conflict").textContent).toMatch(/2\.40% APR/);
    expect(screen.getByTestId("lease-due-gap").textContent).toMatch(/\$2,777\.26|\$3,227\.26/);
    expect(screen.getByTestId("lease-due-gap").textContent).toMatch(/\$272\.74/);
    expect(screen.getByTestId("lease-due-gap").textContent).toMatch(/\$3,500/);
  });
});
