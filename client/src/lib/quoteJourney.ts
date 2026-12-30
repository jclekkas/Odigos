import { allowsMetrics } from "./preferences";
import { isSyntheticSubmission } from "@shared/syntheticSubmission";

// One in-memory attempt per draft. Never transmit the message or a session ID here.
let attempt: string | null = null;
export function resetJourney(){ attempt = null; }
export function journey(step: "started"|"submitted"|"completed"|"failed", quote: {
  dealerText?: string|null; competingQuoteText?: string|null; synthetic?: boolean|null;
}) {
  if (!allowsMetrics() || isSyntheticSubmission(quote)) {resetJourney(); return;}
  if (!quote.dealerText?.trim() && !quote.competingQuoteText?.trim()) return;
  if (!attempt && (step==="completed" || step==="failed")) return;
  if (step==="started" && attempt) return;
  attempt ??= globalThis.crypto?.randomUUID?.() ?? null;
  if (!attempt) return;
  void fetch("/api/quote-journey",{method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},
    body:JSON.stringify({attempt,step})}).catch(()=>{});
  if (step==="completed") resetJourney();
}
