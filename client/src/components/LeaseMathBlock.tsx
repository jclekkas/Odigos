import { AlertTriangle, DollarSign, TrendingUp, Target, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { LeaseMathResult, LeaseWorksheetPublic } from "@shared/schema";

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtMoney(amount: number): string {
  const negative = amount < 0;
  const cents = Math.round(Math.abs(amount) * 100);
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const digits = fraction === 0 ? grouped : `${grouped}.${fraction.toString().padStart(2, "0")}`;
  return `${negative ? "-" : ""}$${digits}`;
}

function fmtPct(n: number, decimals = 2): string {
  return `${n.toFixed(decimals)}%`;
}

// ---------------------------------------------------------------------------
// Hero callout — the single biggest lease math finding
// ---------------------------------------------------------------------------

interface HeroItem {
  icon: typeof AlertTriangle;
  text: string;
  priority: number;
}

function getHeroItems(lm: LeaseMathResult): HeroItem[] {
  const items: HeroItem[] = [];

  if (lm.paymentValidation?.isSignificant) {
    const d = lm.paymentValidation.discrepancy;
    const dir = d > 0 ? "too high" : "too low";
    items.push({
      icon: DollarSign,
      text: `Your payment appears ~${fmt(Math.abs(Math.round(d)))}/month ${dir}`,
      priority: 1,
    });
  }

  if (lm.rateMarkup && lm.rateMarkup.totalMarkupDollars > 0 && lm.worksheet?.disclosedMarkup) {
    items.push({
      icon: TrendingUp,
      text: `The quote's own buy rate is lower. Extra rent is about ${fmt(lm.rateMarkup.totalMarkupDollars)} over this lease`,
      priority: 2,
    });
  }

  if (lm.residualCheck?.status === "low") {
    items.push({
      icon: Target,
      text: "Residual appears lower than typical for this vehicle",
      priority: 3,
    });
  }

  if (lm.buyerBenchmark && lm.buyerBenchmark.canUnlockGo === false) {
    items.push({
      icon: Info,
      text: "Buyer benchmark only. It is not a confirmed lender program and cannot support a GO.",
      priority: 5,
    });
  }

  return items.sort((a, b) => a.priority - b.priority);
}

// ---------------------------------------------------------------------------
// Evidence cards
// ---------------------------------------------------------------------------

function APRCard({ apr }: { apr: number }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
      <TrendingUp className="mt-0.5 h-4 w-4 text-muted-foreground flex-shrink-0" />
      <div className="text-sm">
        <p className="font-medium">APR Equivalent</p>
        <p className="text-muted-foreground">Money factor converts to <strong>{fmtPct(apr)}</strong> APR</p>
      </div>
    </div>
  );
}

function RateMarkupCard({ rateMarkup }: { rateMarkup: NonNullable<LeaseMathResult["rateMarkup"]> }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
      <DollarSign className="mt-0.5 h-4 w-4 text-amber-600 dark:text-amber-500 flex-shrink-0" />
      <div className="text-sm">
        <p className="font-medium">Buy rate printed on the quote</p>
        <p className="text-muted-foreground">
          Contract APR equivalent: <strong>{fmtPct(rateMarkup.dealerAPR)}</strong> vs.
          printed buy rate: <strong>{fmtPct(rateMarkup.buyRateAPR)}</strong>
        </p>
        <p className="text-muted-foreground">
          Markup: {fmt(Math.abs(rateMarkup.markupPerMonth))}/mo ({fmt(Math.abs(rateMarkup.totalMarkupDollars))} total)
        </p>
      </div>
    </div>
  );
}

function PaymentCard({ pv }: { pv: NonNullable<LeaseMathResult["paymentValidation"]> }) {
  const dir = pv.discrepancy > 0 ? "higher" : "lower";
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
      <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600 dark:text-amber-500 flex-shrink-0" />
      <div className="text-sm">
        <p className="font-medium">Payment Validation</p>
        <p className="text-muted-foreground">
          Quoted: <strong>{fmt(pv.quotedPayment)}</strong>/mo vs.
          expected: <strong>{fmt(Math.round(pv.expectedPaymentPreTax))}</strong>/mo ({pv.basis === "after_tax" ? "tax-inclusive" : "pre-tax"})
        </p>
        <p className="text-muted-foreground">
          {fmt(Math.abs(Math.round(pv.discrepancy)))}/mo {dir} than expected
        </p>
      </div>
    </div>
  );
}

function ResidualCard({ rc }: { rc: NonNullable<LeaseMathResult["residualCheck"]> }) {
  const statusLabel = rc.status === "low" ? "Below typical" : rc.status === "high" ? "Above typical" : "Within range";
  const statusColor = rc.status === "normal"
    ? "text-green-600 dark:text-green-500"
    : "text-amber-600 dark:text-amber-500";
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
      <Target className="mt-0.5 h-4 w-4 text-muted-foreground flex-shrink-0" />
      <div className="text-sm">
        <p className="font-medium">Residual Value</p>
        <p className="text-muted-foreground">
          Your residual: <strong>{fmtPct(rc.residualPercent, 1)}</strong> — brand range: {fmtPct(rc.brandRange[0], 0)}-{fmtPct(rc.brandRange[1], 0)}
        </p>
        <p className={statusColor}>{statusLabel}</p>
        <p className="text-muted-foreground">Unverified buyer band (needs_source). It is not a lender residual.</p>
      </div>
    </div>
  );
}

function AcqFeeCard({ af }: { af: NonNullable<LeaseMathResult["acquisitionFeeBenchmark"]> }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
      <Info className="mt-0.5 h-4 w-4 text-muted-foreground flex-shrink-0" />
      <div className="text-sm">
        <p className="font-medium">Acquisition Fee</p>
        <p className="text-muted-foreground">
          Charged: <strong>{fmt(af.charged)}</strong> — lender standard: <strong>{fmt(af.brandStandard)}</strong>
        </p>
        <p className="text-muted-foreground">
          Unverified buyer benchmark (needs_source). This difference is not a confirmed lender-program charge and cannot support a GO.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Action items
// ---------------------------------------------------------------------------

function getActionItems(lm: LeaseMathResult): string[] {
  const items: string[] = [];
  if (lm.rateMarkup && lm.worksheet?.disclosedMarkup) {
    items.push("Ask why the contract money factor is higher than the buy rate printed on this quote");
  }
  if (lm.buyerBenchmark) {
    items.push("Ask for the captive lender's current buy-rate money factor. A stored buyer benchmark is not that rate");
  }
  if (lm.paymentValidation?.isSignificant) {
    items.push("Request a full lease worksheet showing how the payment is calculated");
  }
  if (lm.residualCheck?.status === "low") {
    items.push("Ask which bank set the residual and whether a higher residual is available");
  }
  if (lm.worksheet?.advertisedPaymentIsNotFullCost) {
    items.push("Ask for the amount due at signing itemized next to the monthly payment");
  }
  if (lm.worksheet?.aprConflict) {
    items.push("Ask which lease rate is in the contract. The printed APR and the money factor do not match");
  }
  if (lm.worksheet?.dueAtSigning?.reconciles === false) {
    items.push("Ask the dealer to explain the amount due at signing gap");
  }
  if (lm.worksheet?.undisclosedCapCost) {
    items.push("Ask for the gross capitalized cost and the adjusted capitalized cost. MSRP is not the cap cost");
  }
  const questions = lm.worksheet?.dealerQuestions ?? [];
  for (const question of questions) {
    if (items.length >= 6) break;
    items.push(question);
  }
  return items.slice(0, 6);
}

function LeaseWorksheetNotes({ worksheet }: { worksheet: LeaseWorksheetPublic }) {
  const missing = (worksheet.disclosures ?? []).filter((row) => row.classification === "statutory" && !row.present);
  const taxAbstains = worksheet.taxTreatment?.sourceStatus === "needs_source";
  const dueGap = worksheet.dueAtSigning?.reconciles === false
    && worksheet.dueAtSigning.stated != null
    && worksheet.dueAtSigning.computed != null
    && worksheet.dueAtSigning.discrepancy != null;
  const questions = worksheet.dealerQuestions ?? [];
  if (!taxAbstains && missing.length === 0 && questions.length === 0 && !dueGap && !worksheet.aprConflict && !worksheet.undisclosedCapCost) {
    return null;
  }
  return (
    <div className="space-y-2 border-t border-border/50 pt-3" data-testid="lease-worksheet-notes">
      {worksheet.undisclosedCapCost && (
        <p className="text-sm text-muted-foreground" data-testid="lease-cap-cost-missing">
          MSRP does not state the capitalized cost. Ask for the gross capitalized cost and the adjusted capitalized cost.
        </p>
      )}
      {worksheet.aprConflict && (
        <p className="text-sm text-muted-foreground" data-testid="lease-apr-conflict">
          The quote states {worksheet.aprConflict.statedApr.toFixed(2)}% APR and a money factor of {worksheet.aprConflict.moneyFactor} ({worksheet.aprConflict.moneyFactorApr.toFixed(2)}% APR). Those rates conflict.
        </p>
      )}
      {dueGap && worksheet.dueAtSigning.stated != null && worksheet.dueAtSigning.computed != null && worksheet.dueAtSigning.discrepancy != null && (
        <p className="text-sm text-muted-foreground" data-testid="lease-due-gap">
          The amount due at signing is {fmtMoney(worksheet.dueAtSigning.stated)}. The itemized parts total {fmtMoney(worksheet.dueAtSigning.computed)}, a gap of {fmtMoney(Math.abs(worksheet.dueAtSigning.discrepancy))}.
        </p>
      )}
      {taxAbstains && (
        <p className="text-sm text-muted-foreground" data-testid="lease-tax-abstention">
          {worksheet.taxTreatment.statement}
        </p>
      )}
      {missing.length > 0 && (
        <div data-testid="lease-missing-disclosures">
          <p className="text-sm text-muted-foreground">
            Required Regulation M disclosures are missing: {missing.map((row) => row.title).join("; ")}. The regulatory check is unresolved.
          </p>
        </div>
      )}
      {questions.length > 0 && (
        <ul className="space-y-1" data-testid="lease-dealer-questions">
          {questions.map((question) => (
            <li key={question} className="text-sm text-muted-foreground">{question}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main block
// ---------------------------------------------------------------------------

export default function LeaseMathBlock({ leaseMath }: { leaseMath: LeaseMathResult | null | undefined }) {
  if (!leaseMath) return null;

  const heroItems = getHeroItems(leaseMath);
  const actionItems = getActionItems(leaseMath);
  const hasAnyCard =
    leaseMath.apr != null ||
    leaseMath.rateMarkup != null ||
    leaseMath.paymentValidation != null ||
    leaseMath.residualCheck != null ||
    leaseMath.acquisitionFeeBenchmark != null ||
    leaseMath.worksheet != null ||
    leaseMath.buyerBenchmark != null;

  if (!hasAnyCard && heroItems.length === 0) return null;

  return (
    <Card className="border-blue-500/30 bg-blue-500/5" data-testid="lease-math-block">
      <CardContent className="pt-5 space-y-4">
        {/* Brand tag */}
        {leaseMath.brandMatched && (
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Lease math &middot; {leaseMath.brandMatched}
          </p>
        )}
        {!leaseMath.brandMatched && (
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Lease math
          </p>
        )}

        {/* Hero callouts */}
        {heroItems.length > 0 && (
          <div className="space-y-2">
            {heroItems.map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <item.icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-500" />
                <p className="text-sm font-medium">{item.text}</p>
              </div>
            ))}
          </div>
        )}

        {/* Evidence cards */}
        {hasAnyCard && (
          <div className="space-y-2">
            {leaseMath.apr != null && <APRCard apr={leaseMath.apr} />}
            {leaseMath.rateMarkup != null && <RateMarkupCard rateMarkup={leaseMath.rateMarkup} />}
            {leaseMath.paymentValidation != null && <PaymentCard pv={leaseMath.paymentValidation} />}
            {leaseMath.residualCheck != null && <ResidualCard rc={leaseMath.residualCheck} />}
            {leaseMath.acquisitionFeeBenchmark != null && <AcqFeeCard af={leaseMath.acquisitionFeeBenchmark} />}
          </div>
        )}

        {leaseMath.worksheet && (
          <LeaseWorksheetNotes worksheet={leaseMath.worksheet} />
        )}

        {/* Action items */}
        {actionItems.length > 0 && (
          <div className="border-t border-border/50 pt-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">What to ask</p>
            <ul className="space-y-1">
              {actionItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-foreground mt-0.5">&#8226;</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
