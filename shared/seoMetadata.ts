/**
 * Server-side SEO metadata for HTML injection.
 * The server uses this to replace the generic SPA shell title/meta
 * with page-specific values before sending the HTML response.
 *
 * This is the single source of truth for what Googlebot sees.
 * The client-side setSeoMeta() calls should match these values.
 */

import { GLOSSARY_SEO_BY_SLUG } from "./glossaryTermSeo.js";
import { CANONICAL_ORIGIN } from "./siteConfig.js";

export interface PageSeoMeta {
  title: string;
  description: string;
}

// Explicit metadata for high-priority pages
const SEO_MAP: Record<string, PageSeoMeta> = {
  "/": {
    title: "Free Dealer Quote Checker | Open-Source Car Buying Tool | Odigos",
    description: "Check a car dealer quote for missing fees, math errors and verified state fee caps. Compare offers and draft a reply for free. No account or dealer referrals.",
  },
  "/used-car-dealer-fees": {
    title:"How Much Are Used Car Dealer Fees? Two Quotes Compared | Odigos",
    description:"Compare two used car quotes line by line. Separate reconditioning, documentation, add-ons and tax, then ask for a revised buyer’s order.",
  },
  "/buyers-order-checker": {
    title: "Buyer’s Order Checker | Compare Final Car Paperwork | Odigos",
    description: "Compare the agreed car price with the buyer’s order, line by line. Spot added fees, changed totals and missing charges in a free, browser-only worksheet.",
  },
  "/analyze": {
    title: "Check Your Dealer Quote | Odigos",
    description:
      "Paste your dealer quote. Odigos audits disclosure, math, and verified fee caps. A factory window sticker MSRP does not verify market value. Independent market valuation stays unverified.",
  },

  // ── Top 10 GSC pages (updated SEO copy) ──────────────────────
  "/car-dealer-fees-texas": {
    title: "Texas Dealer Doc Fee (2026): No Hard Dollar Cap — Compare the Full Price",
    description:
      "Texas Finance Code § 348.006 does not set a hard dollar cap. A fee above $225 is not automatically illegal. Compare the itemized out-the-door price.",
  },
  "/car-dealer-fees-new-york": {
    title: "New York Dealer Doc Fee (2026): Verified $175 Ceiling",
    description:
      "15 NYCRR § 78.19(c)(2) caps the New York dealer registration and title assistance fee at $175. Compare the itemized out-the-door price. A factory window sticker MSRP does not verify market value.",
  },
  "/car-dealer-fees-california": {
    title: "California Dealer Doc Fee (2026): $70 or $85 Depending on DMV Partner Status",
    description:
      "California Vehicle Code § 4456.5 allows $85 only for a DMV private industry partner and $70 otherwise. $85 is not a universal cap.",
  },
  "/car-dealer-fees-new-mexico": {
    title: "New Mexico Dealer Fees (2026): Doc Fee Rules & What's Negotiable",
    description:
      "New Mexico dealer documentation fees for 2026. The source file does not verify a doc-fee cap. Compare the itemized out-the-door price. Odigos does not estimate market value without an independent price source.",
  },
  "/dealer-doc-fee-by-state": {
    title: "Dealer Doc Fee by State (2026): Verified Caps and Unverified Ranges",
    description:
      "See which documentation-fee caps Odigos has verified, including California's $70 / $85 DMV-partner split. Reported ranges are not a market standard.",
  },
  "/out-the-door-price": {
    title: "Out-the-Door Price Calculator & Hidden Fee Checker (2026)",
    description:
      "Calculate your exact out-the-door price and spot hidden dealer fees. Interactive OTD calculator plus a complete guide to what's included, red flags, and how to get the full price in writing.",
  },
  "/dealer-add-ons-list": {
    title: "Dealer Add-Ons List: Which Are Scams & Which You Need (2026)",
    description:
      "Full list of dealer add-ons with verdict on each: VIN etching, nitrogen tires, paint protection & more. Know what to refuse before you sign.",
  },
  "/calculate-out-the-door-price": {
    title: "Car Dealer Fees & Taxes Calculator by State | Odigos",
    description:
      "Estimate your out-the-door price with dealer fees, sales tax, registration and add-ons. Compare the total with your written quote. No signup required.",
  },
  "/dealer-wont-give-otd-price": {
    title: "Dealer Won't Give OTD Price? Here's Exactly What to Do",
    description:
      "If your dealer refuses to give an out-the-door price, here's why they do it, what to say back, and how to calculate your OTD price yourself from any quote.",
  },
  "/dealer-doc-fee": {
    title: "What Is a Dealer Doc Fee? Ranges by State & How to Negotiate | Odigos",
    description:
      "A dealer doc fee is a paperwork charge set by the dealership, not the government. Learn what it covers, ranges by state, whether it's negotiable, and red flags to watch for.",
  },

  // ── Other content pages ──────────────────────────────────────
  "/open-source": {title:"Open-source car buying tools | Odigos",description:"Run the MIT-licensed quote checker, inspect the rules and help verify dealer fees."},
  "/transparency": {title:"Dealer fee sources by state | Odigos",description:"Check source coverage, review dates and limitations for dealer fees in 50 states and DC."},
  "/about": {
    title: "About Odigos — Independent Dealer Quote Analyzer",
    description:
      "Odigos is an independent dealer-quote auditor. It checks disclosure, math, and verified state fee caps. Factory MSRP comparison and independent market valuation are different. Entering a factory window sticker MSRP does not verify market value.",
  },
  "/privacy": {
    title: "Privacy Policy | Odigos",
    description:
      "How Odigos handles submitted dealer quotes, what data is stored, and your rights.",
  },
  "/terms": {
    title: "Terms of Service | Odigos",
    description:
      "Terms of Service for Odigos — independent dealer quote analysis. Read about acceptable use, disclaimers, and limitations of liability.",
  },
  "/legal": {
    title: "Legal & Compliance | Odigos",
    description:
      "Plain-language summary of Odigos terms, privacy practices, data retention, and your rights under CCPA and GDPR.",
  },
  "/how-odigos-works": {
    title: "How Odigos Works | Dealer Quote Analysis",
    description:
      "Learn how Odigos analyzes car dealer quotes for missing out-the-door pricing, hidden fees, and common dealership tactics — and what you get from the analysis.",
  },
  "/example-analysis": {
    title: "Example Dealer Quote Analysis | Odigos",
    description:
      "See exactly what an Odigos dealer quote analysis looks like on an illustrative example — including flagged issues, verdict, and a copy-paste reply to send back to the dealer.",
  },
  "/car-dealer-fees-explained": {
    title: "Car Dealer Fees: Which to Accept, Which to Challenge (2026) | Odigos",
    description:
      "Not every dealer fee is legitimate. Learn which charges are required by law, which are pure dealer profit, and which you should challenge before signing.",
  },
  "/car-dealer-fees-list": {
    title: "Every Car Dealer Fee Listed: Ranges, Markups, and What to Question | Odigos",
    description:
      "Dealer fees you may see on a quote, with reported spans that are not verified market averages, and what to question before you sign.",
  },
  "/car-dealer-fees-by-state": {
    title: "Car Dealer Fees by State (2026): Verified Caps and What Still Needs a Source",
    description:
      "Which documentation-fee caps Odigos has verified, and which stored ranges still need a source. Compare the out-the-door price before you treat a fee as legal or typical.",
  },
  "/dealer-pricing-tactics": {
    title: "Dealer Pricing Tactics: Complete Guide (2026) | Odigos",
    description:
      "Learn how car dealers use pricing tactics to keep buyers in the dark — and exactly what to say to get a fair, transparent deal.",
  },
  "/dealer-pricing-problems": {
    title: "Dealer Tactics: Pricing Tricks and Negotiation Guides | Odigos",
    description:
      "Guides on hidden dealer fees, forced add-ons, the monthly payment trap, out-the-door pricing, and common dealership tactics — written for U.S. car buyers.",
  },
  "/market-adjustment-fee": {
    title: "Market Adjustment Fee: What It Is and What to Do | Odigos",
    description:
      "Market adjustment fees add thousands above MSRP. Learn what they are, whether they're legal, how to negotiate them down, and what to watch for in quotes.",
  },
  "/monthly-payment-trap": {
    title: "The Monthly Payment Trap in Car Buying | Odigos",
    description:
      "A $489/month payment could mean $29,340 or $35,208 depending on APR and term. Learn how payment-focused quotes hide the real cost and how to negotiate the out-the-door price first.",
  },
  "/are-dealer-add-ons-mandatory": {
    title: "Are Dealer Add-Ons Mandatory? What You Can Refuse | Odigos",
    description:
      "Are dealer add-ons mandatory? Learn which are legally required vs optional, what each one actually costs the dealer, and how to push back without losing the deal.",
  },
  "/are-dealer-add-ons-negotiable": {
    title: "Are Dealer Add-Ons Negotiable? What Dealers Will Actually Concede | Odigos",
    description:
      "Most dealer add-ons are negotiable, but not all. Learn which extras dealers will drop, when to push, and how to anchor your ask to get real concessions.",
  },
  "/are-dealer-add-ons-required-by-law": {
    title: "Are Dealer Add-Ons Required by Law? What's Mandatory vs. Optional | Odigos",
    description:
      "Dealers sometimes present add-ons as legally required. Here's what the law actually mandates — and how to tell the difference between a government fee and a dealer upsell.",
  },
  "/how-to-remove-dealer-add-ons": {
    title: "How to Remove Dealer Add-Ons: Step-by-Step Guide | Odigos",
    description:
      "A step-by-step guide to removing dealer add-ons before you sign. What to do before the visit, in the finance office, and after an initial refusal.",
  },
  "/dealer-add-ons-explained": {
    title: "Dealer Add-Ons Explained: What Each One Actually Is | Odigos",
    description:
      "Plain-language explanations of every common dealer add-on — what it is, what the dealer says, what's actually true, and whether it's worth paying for.",
  },
  "/dealer-added-fees-after-agreement": {
    title: "Dealer Added Fees After Agreement? What to Do Next | Odigos",
    description:
      "You agreed on a price and now new charges appeared. Learn which dealer fees are legitimate, which are optional, and exactly what to say to get clarity before you sign.",
  },
  "/dealer-changed-price-after-deposit": {
    title: "Dealer Changed the Price After Your Deposit? What It Means | Odigos",
    description:
      "If a dealer changed the price after you put down a deposit, here's why it happens, what protects you, and what to do next to get your money back or hold them to the original deal.",
  },
  "/finance-office-changed-the-numbers": {
    title: "Why the Finance Office Numbers Look Different | Odigos",
    description:
      "You agreed on a price, but the finance office paperwork shows different numbers. Learn why this happens, what to check, and how to protect yourself before signing.",
  },
  "/are-dealer-fees-negotiable": {
    title: "Are Dealer Fees Negotiable? What to Push Back On | Odigos",
    description:
      "Some dealer fees are fixed by law; others are dealer profit items. Learn which are negotiable, how to push back, and the OTD strategy that works.",
  },
  "/hidden-dealer-fees": {
    title: "Hidden & Junk Dealer Fees: Charges That Don't Belong on Your Quote | Odigos",
    description:
      "Market adjustments, prep fees, VIN etching, and more — hidden and junk dealer fees add hundreds to a car purchase. Spot every charge that doesn't belong and learn how to fight back.",
  },
  "/doc-fee-too-high": {
    title: "Dealer Doc Fee Too High? What You Can Actually Do | Odigos",
    description:
      "Doc fees vary widely by state and dealer. Learn what's normal, whether you can negotiate, and what red flags to watch for when a dealer's documentation fee seems too high.",
  },
  "/dealer-prep-fee": {
    title: "Dealer Prep Fee: What It Is and Should You Pay It | Odigos",
    description:
      "Dealers charge a prep fee for getting a new car ready for delivery. Learn what it supposedly covers, why it's usually unjustified, and how to push back.",
  },
  "/dealer-reconditioning-fee": {
    title: "Dealer Reconditioning Fee: What It Covers | Odigos",
    description:
      "A dealer reconditioning fee covers used car refurbishment. Learn what is legitimate, when fees are inflated, red flags to watch for, and how to negotiate.",
  },
  "/is-this-a-good-car-deal": {
    title: "Is This a Good Car Deal? 4-Step Checklist & Red Flags | Odigos",
    description:
      "Learn how to tell if a car deal is actually good using a 4-step checklist covering OTD price, fees, add-ons, and financing. Includes verdict tiers and red flags most buyers miss.",
  },
  "/how-much-should-you-pay-for-a-car": {
    title: "How Much Should You Pay for a Car? Fair Price, OTD & Financing | Odigos",
    description:
      "A fair car price isn't the sticker — it's the OTD total. Learn what MSRP, invoice, and market value actually mean, and how to evaluate the real cost including financing.",
  },
  "/how-to-compare-car-deals": {
    title: "How to Compare Car Deals Side by Side (OTD to OTD) | Odigos",
    description:
      "Compare car deals the right way by focusing on OTD price, not monthly payments, so you can avoid misleading financing tactics.",
  },
  "/what-does-out-the-door-price-include": {
    title: "What Does Out-the-Door Price Include? | Odigos",
    description:
      "An OTD price includes the vehicle sale price, all taxes, registration and title fees, the dealer documentation fee, and any add-ons.",
  },
  "/out-the-door-price-vs-msrp": {
    title: "Out-the-Door Price vs. MSRP: The Gap Buyers Miss | Odigos",
    description:
      "MSRP is a suggestion, not what you pay. Taxes, fees, and add-ons push real cost 8–15% above the sticker. Here's how to use that gap to your advantage.",
  },
  "/out-the-door-price-vs-monthly-payment": {
    title: "OTD Price vs. Monthly Payment: What Dealers Hide | Odigos",
    description:
      "Dealers leading with a monthly payment hide the sale price, APR, loan term, and rolled-in add-ons. Here's how that mechanic works and how to stop it.",
  },
  "/out-the-door-price-example": {
    title: "Out-the-Door Price Example: Real Numbers | Odigos",
    description:
      "A $33,500 car becomes $37,947 after taxes, fees, and add-ons. Three real OTD scenarios with exact dollar amounts on every line so you know what to expect.",
  },
  "/why-dealers-wont-give-out-the-door-price": {
    title: "Why Dealers Resist OTD Pricing: The Incentive Structure | Odigos",
    description:
      "Dealers resist OTD pricing because it removes structural advantages. Here's the incentive structure behind the refusal — revenue model, showroom psychology, and per-buyer flexibility.",
  },
  "/glossary": {
    title: "Car Buying Glossary: Dealer Fees & Lease Terms Explained | Odigos",
    description:
      "Plain-English definitions of dealer fees, lease terms, and pricing jargon. Understand every line item on your car deal.",
  },
  "/money-factor-explained": {
    title: "Money Factor Explained: The Hidden Interest Rate in Car Leases | Odigos",
    description:
      "Money factor is the lease equivalent of an interest rate. Learn how to convert it to APR, what a good money factor looks like, and how dealers mark it up without telling you.",
  },
  "/car-lease-fees-explained": {
    title: "Car Lease Fees Explained: Every Fee on Your Lease Quote | Odigos",
    description:
      "A complete breakdown of every fee on a car lease: acquisition fee, disposition fee, excess mileage, wear-and-tear charges, early termination, and more. Know what you're paying before you sign.",
  },
  "/residual-value-explained": {
    title: "Residual Value Explained: How It Controls Your Lease Payment | Odigos",
    description:
      "Residual value is the biggest factor in your monthly lease payment. Learn what it is, who sets it, typical percentages by vehicle type, and how to use it to get a better deal.",
  },

  // ── State pages with explicit metadata ───────────────────────
  "/car-dealer-fees-florida": {
    title: "Florida Dealer Fees (2026): No State Cap — What to Watch Out For",
    description:
      "Florida has no doc fee cap — $499–$999 is common, among the highest nationwide. State tax is 6% plus county surtax. See the full FL OTD picture for 2026.",
  },
};

// State slugs for dynamic fallback (states not explicitly in SEO_MAP)
const STATE_SLUGS = new Set([
  "alabama", "alaska", "arizona", "arkansas", "colorado", "connecticut",
  "delaware", "district-of-columbia", "georgia", "hawaii", "idaho", "illinois",
  "indiana", "iowa", "kansas", "kentucky", "louisiana", "maine", "maryland",
  "massachusetts", "michigan", "minnesota", "mississippi", "missouri", "montana",
  "nebraska", "nevada", "new-hampshire", "new-jersey", "north-carolina",
  "north-dakota", "ohio", "oklahoma", "oregon", "pennsylvania", "rhode-island",
  "south-carolina", "south-dakota", "tennessee", "utah", "vermont", "virginia",
  "washington", "west-virginia", "wisconsin", "wyoming",
]);

function slugToName(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Resolve SEO metadata for a given pathname.
 * Normalizes trailing slashes before lookup.
 * Returns null for routes that should use the default SPA shell metadata.
 */
export function getSeoMeta(
  pathname: string,
): (PageSeoMeta & { canonical: string }) | null {
  const normalized =
    pathname.endsWith("/") && pathname !== "/"
      ? pathname.slice(0, -1)
      : pathname;

  const explicit = SEO_MAP[normalized];
  if (explicit) {
    return { ...explicit, canonical: `${CANONICAL_ORIGIN}${normalized}` };
  }

  // Dynamic state page fallback
  const stateMatch = normalized.match(/^\/car-dealer-fees-(.+)$/);
  if (stateMatch && STATE_SLUGS.has(stateMatch[1])) {
    const name = slugToName(stateMatch[1]);
    return {
      title: `${name} Dealer Fees (2026): What Is Verified and What to Compare | Odigos`,
      description: `${name} documentation fees, with verified caps separated from figures that still need a source. Compare the itemized out-the-door price. Odigos does not estimate market value without an independent price source.`,
      canonical: `${CANONICAL_ORIGIN}${normalized}`,
    };
  }

  // Dynamic glossary term fallback
  const glossaryMatch = normalized.match(/^\/glossary\/(.+)$/);
  if (glossaryMatch) {
    const termSeo = GLOSSARY_SEO_BY_SLUG.get(glossaryMatch[1]);
    if (termSeo) {
      return {
        title: termSeo.seoTitle,
        description: termSeo.seoDescription,
        canonical: `${CANONICAL_ORIGIN}${normalized}`,
      };
    }
  }

  return null;
}
