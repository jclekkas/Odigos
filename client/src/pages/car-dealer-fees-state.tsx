import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";
import { setSeoMeta, buildCanonical } from "@/lib/seo";
import { faqPageSchema } from "@/lib/jsonld";
import ArticleLayout from "@/components/ArticleLayout";
import ArticleCta from "@/components/ArticleCta";
import NotFound from "@/pages/not-found";
import { checks } from "@/data/feeChecks";
import { STATE_FEES } from "@/data/stateFees";
import {SourceStatus} from "./community";
import SourceCitation from "@/components/SourceCitation";

export default function CarDealerFeesState() {
  const [location] = useLocation();
  const stateSlug = location
    .replace(/^\/car-dealer-fees-/, "")
    .split(/[?#]/)[0];
  const data = STATE_FEES[stateSlug];
  const check=checks[stateSlug];
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!data) return;
    setSeoMeta({
      title: data.pageTitle ?? `Car Dealer Fees in ${data.name}: What You'll Actually Pay | Odigos`,
      description: data.metaDescription,
      path: `/car-dealer-fees-${data.slug}`,
    });
  }, [data]);

  if (!data) return <NotFound />;

  const baseFaqQuestions = [
    {
      question: `What is the dealer doc fee in ${data.name}?`,
      answer: `What this guide has on file for the documentation fee in ${data.name}: ${data.docFeeRange}. ${data.capNote}`,
    },
    {
      question: `What is the sales tax on cars in ${data.name}?`,
      answer: data.salesTaxNote,
    },
    {
      question: `What should ${data.name} car buyers watch out for?`,
      answer: data.watchFor.join(" "),
    },
    {
      question: `How can I negotiate a better deal in ${data.name}?`,
      answer: data.negotiationNote,
    },
  ];

  const commonQsFaqFormat = (data.commonQuestions ?? []).map((cq) => ({
    question: cq.q,
    answer: cq.a,
  }));

  const allFaqsForSchema = [...baseFaqQuestions, ...commonQsFaqFormat];

  function handleCopy() {
    navigator.clipboard.writeText(data.dealerMessage).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const pageHeading = data.pageTitle
    ? data.pageTitle.replace(/ \| Odigos$/, "")
    : `Car Dealer Fees in ${data.name}: What You'll Actually Pay`;
  const h1Text = data.h1 ?? pageHeading;

  return (
    <ArticleLayout title={pageHeading}>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(faqPageSchema({ questions: allFaqsForSchema, url: buildCanonical(`/car-dealer-fees-${data.slug}`) }))}</script>
      </Helmet>
      <h1
        className="text-3xl md:text-4xl font-bold tracking-tight mb-6 leading-tight"
        data-testid={`text-${data.slug}-headline`}
      >
        {h1Text}
      </h1>

      <SourceStatus code={data.abbreviation}/>
      <div className="rounded-lg border border-border bg-muted/30 p-5 mb-8" data-testid={`block-snippet-${data.slug}`}>
        <p className="text-sm font-semibold text-foreground mb-2">Quick answer</p>
        <p className="text-sm text-muted-foreground">{data.snippetAnswer} <SourceCitation sources={data.sources} lastVerified={data.lastVerified} /></p>
      </div>

      {check && <section className="mb-8 space-y-4">
        <h2 className="text-2xl font-semibold">{check.title}</h2>
        <p>{check.example}</p>
        <blockquote className="border-l-2 pl-4">{check.ask}</blockquote>
        <p className="text-sm">Sources checked Dec 30, 2026 · {check.sources.map(url=><a key={url} className="mr-3 underline" href={url}>{new URL(url).hostname}</a>)}</p>
        <Link className="inline-flex underline font-medium py-2" href={"/calculate-out-the-door-price?state="+stateSlug}>Calculate a {data.name} out-the-door price</Link>
      </section>}
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <p className="text-lg text-muted-foreground">{data.introAngle}</p>

        <p className="text-sm text-muted-foreground">
          Already have a {data.name} dealer quote?{" "}
          <Link href="/analyze" className="underline text-foreground">
            Paste it here
          </Link>{" "}
          and see if any fees look off.
        </p>

        <div className="rounded-lg border border-blue-600/20 bg-blue-600/5 p-5 mb-8" data-testid={`cta-top-${data.slug}`}>
          <p className="text-base font-semibold text-foreground mb-2">{data.ctaTopBody ?? data.ctaHeading}</p>
          {!data.ctaTopBody && (
            <p className="text-sm text-muted-foreground mb-3">
              Paste the quote and Odigos checks whether the charges are itemized, whether the totals reconcile, and whether a fee exceeds a verified state cap. It does not estimate a fair vehicle price.
            </p>
          )}
          <Button asChild variant="cta" className="font-semibold" data-testid={`button-cta-top-${data.slug}`}>
            <Link href="/analyze">Check my {data.name} quote</Link>
          </Button>
        </div>

        <h2 className="text-2xl font-semibold text-foreground">
          Documentation fee in {data.name}
        </h2>

        <p className="text-lg text-muted-foreground">
          <strong className="text-foreground">Figure on file: {data.docFeeRange}</strong>{" "}
          <SourceCitation sources={data.sources} lastVerified={data.lastVerified} />
        </p>

        <p className="text-lg text-muted-foreground">{data.capNote}</p>

        <p className="text-lg text-muted-foreground">
          The{" "}
          <Link href="/dealer-doc-fee" className="underline text-foreground">
            documentation fee
          </Link>{" "}
          covers the dealer's cost of processing your paperwork — title transfer, registration filing, loan documents, and contract preparation. It appears on nearly every deal in {data.name} and is one of the first line items to verify when reviewing a quote. For comparison across all states, see the{" "}
          <Link href="/car-dealer-fees-by-state" className="underline text-foreground">
            fees across all states
          </Link>{" "}
          guide.
        </p>

        {data.ctaMidBody && (
          <div className="my-10 p-6 rounded-lg bg-muted/30 border border-border" data-testid={`cta-mid-${data.slug}`}>
            <p className="text-sm font-semibold text-foreground mb-2">{data.ctaMidBody}</p>
            <Link href="/analyze">
              <Button variant="cta" size="sm" data-testid={`button-cta-mid-${data.slug}`}>
                {data.ctaMidLink ?? `Check my ${data.name} quote`}
              </Button>
            </Link>
          </div>
        )}

        <h2 className="text-2xl font-semibold text-foreground">
          Sales tax and registration in {data.name}
        </h2>

        <p className="text-lg text-muted-foreground">
          <strong className="text-foreground">Sales tax / title tax:</strong>{" "}
          {data.salesTaxNote}{" "}
          <SourceCitation sources={data.sources} lastVerified={data.lastVerified} />
        </p>

        <p className="text-lg text-muted-foreground">
          <strong className="text-foreground">Registration fees:</strong>{" "}
          {data.registrationNote}{" "}
          <SourceCitation sources={data.sources} lastVerified={data.lastVerified} />
        </p>

        <p className="text-lg text-muted-foreground">
          Government fees — sales tax, title, and registration — are non-negotiable. They're set by the state and local authorities and don't vary between dealerships. If two {data.name} dealers quote different tax amounts on the same vehicle, the math on one of them is likely wrong. For a full breakdown of which charges are fixed and which are negotiable, see{" "}
          <Link href="/car-dealer-fees-explained" className="underline text-foreground">
            car dealer fees explained
          </Link>
          . For a complete picture of{" "}
          <Link href="/what-does-out-the-door-price-include" className="underline text-foreground">
            what the out-the-door price includes
          </Link>
          , see our guide.
        </p>

        {data.specialNotes && (
          <>
            <h2 className="text-2xl font-semibold text-foreground">
              Special notes for {data.name} buyers
            </h2>
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-5 mb-8">
              <p className="text-base text-muted-foreground">{data.specialNotes}</p>
            </div>
          </>
        )}

        <h2 className="text-2xl font-semibold text-foreground">
          What {data.name} buyers should watch for
        </h2>

        <ul className="space-y-4 mb-8 text-muted-foreground">
          {data.watchFor.map((item, i) => {
            const colonIdx = item.indexOf(":");
            const hasBold = colonIdx > 0 && colonIdx < 60;
            return (
              <li key={i} className="flex items-start gap-2">
                <span className="text-muted-foreground mt-1">•</span>
                <span>
                  {hasBold ? (
                    <>
                      <strong className="text-foreground">{item.slice(0, colonIdx)}: </strong>
                      {item.slice(colonIdx + 2)}
                    </>
                  ) : (
                    item
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <h2 className="text-2xl font-semibold text-foreground">
          Negotiation note for {data.name} buyers
        </h2>

        <p className="text-lg text-muted-foreground">{data.negotiationNote}</p>

        <p className="text-lg text-muted-foreground">
          The most important number to negotiate toward is the{" "}
          <Link href="/out-the-door-price" className="underline text-foreground">
            out-the-door price
          </Link>{" "}
          — the total you pay to drive the car home, including every fee, tax, and add-on. This is the only number that lets you compare two {data.name} dealers fairly. A dealer with a lower vehicle price but higher doc fee or more add-ons may cost more overall than one with a slightly higher vehicle price and clean fee structure. You can{" "}
          <Link href="/calculate-out-the-door-price" className="underline text-foreground">
            calculate your expected OTD price
          </Link>{" "}
          before contacting a dealer to have a baseline for comparison.
        </p>

        <p className="text-lg text-muted-foreground">
          Most{" "}
          <Link href="/are-dealer-add-ons-mandatory" className="underline text-foreground">
            dealer add-ons
          </Link>{" "}
          — protection packages, paint sealant, nitrogen tires, VIN etching — are optional even when presented as part of the vehicle or as "standard." Removing or negotiating these down is one of the most effective ways to reduce a {data.name} OTD total.
        </p>

        {data.competitorGapSection && (
          <>
            <h2 className="text-2xl font-semibold text-foreground">
              What most guides miss for {data.name} buyers
            </h2>
            <p className="text-lg text-muted-foreground">{data.competitorGapSection}</p>
          </>
        )}

        {data.buyerTip && (
          <>
            <h2 className="text-2xl font-semibold mt-10 mb-4 text-foreground">
              Buyer tip for {data.name}
            </h2>
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-5 mb-8" data-testid={`block-buyer-tip-${data.slug}`}>
              <p className="text-base text-muted-foreground">{data.buyerTip}</p>
            </div>
          </>
        )}

        <h2 className="text-2xl font-semibold text-foreground">
          What to say to the dealer
        </h2>

        <p className="text-lg text-muted-foreground">
          Before visiting any {data.name} dealership, send this message to get a complete itemized quote you can actually compare:
        </p>

        <div className="relative rounded-lg border border-border bg-muted/50 p-5 mb-8" data-testid={`block-dealer-message-${data.slug}`}>
          <p className="text-sm text-foreground leading-relaxed pr-10">{data.dealerMessage}</p>
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 p-1.5 rounded border border-border bg-background hover:bg-muted transition-colors"
            data-testid={`button-copy-dealer-message-${data.slug}`}
            aria-label="Copy dealer message"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>

        {data.commonQuestions && data.commonQuestions.length > 0 && (
          <>
            <h2 className="text-2xl font-semibold text-foreground">
              Common questions from {data.name} buyers
            </h2>
            <div className="space-y-6 mb-8">
              {data.commonQuestions.map((cq, idx) => (
                <div key={idx}>
                  <h3 className="text-base font-semibold text-foreground mb-1" data-testid={`text-common-q-${data.slug}-${idx}`}>{cq.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{cq.a}</p>
                </div>
              ))}
            </div>
          </>
        )}

        <h2 className="text-2xl font-semibold text-foreground">Related guides</h2>

        <ul className="space-y-2 mb-8 text-muted-foreground">
          {data.internalLinks.map((link) => (
            <li key={link.href} className="flex items-start gap-2">
              <span className="text-muted-foreground">→</span>
              <Link href={link.href} className="underline text-foreground">
                {link.label.charAt(0).toUpperCase() + link.label.slice(1)}
              </Link>
            </li>
          ))}
        </ul>

        {data.sources && data.sources.length > 0 && (
          <>
            <h2 className="text-2xl font-semibold text-foreground">Sources</h2>
            <ul className="space-y-2 mb-8 text-muted-foreground text-sm">
              {data.sources.map((src) => (
                <li key={src} className="flex items-start gap-2">
                  <span>↗</span>
                  <a
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-foreground break-all"
                    data-testid={`link-source-${data.slug}`}
                  >
                    {src}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {data.ctaBottomBody ? (
        <div className="rounded-xl border border-border bg-muted/30 p-6 mt-12" data-testid={`cta-bottom-${data.slug}`}>
          {data.ctaBottomHeadline && (
            <h3 className="text-base font-semibold text-foreground mb-2">{data.ctaBottomHeadline}</h3>
          )}
          <p className="text-sm text-muted-foreground leading-relaxed">{data.ctaBottomBody}</p>
          <Link href="/analyze">
            <Button variant="cta" size="lg" data-testid={`button-cta-bottom-${data.slug}`}>
              {data.ctaBottomButton ?? "Check My Quote Free"}
            </Button>
          </Link>
        </div>
      ) : (
        <ArticleCta />
      )}

      <p className="text-xs text-muted-foreground mt-12">
        A documentation-fee ceiling is stated as a legal limit only when the source file has a citation for it. Reported ranges are not verified market averages. The notes on this page were last edited against that file in {data.lastVerified}. Confirm a figure with your state before you rely on it.
      </p>
    </ArticleLayout>
  );
}
