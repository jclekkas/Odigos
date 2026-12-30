import { searchEntry } from "@shared/searchEntry";
import { allowsMetrics } from "./preferences";
import { syntheticTelemetrySuppressed } from "./syntheticLatch";

// Classify only the initial document, before any client-side navigation.
const entry = typeof window === "undefined" ? undefined : searchEntry(document.referrer, location.href);
let expires = 0;
let sent = false;
export function organicArrival() {
  if (!allowsMetrics()) return false;
  try { return expires > Date.now() || Number(sessionStorage.getItem("odigos_search_until")) > Date.now(); }
  catch { return expires > Date.now(); }
}
export function monitorSearchEntry() {
  const record = () => {
    if (!allowsMetrics()) { expires=0; return; }
    if (!entry || sent || !allowsMetrics() || syntheticTelemetrySuppressed()) return;
    sent = true;
    expires = Date.now()+30*60*1000;
    try { sessionStorage.setItem("odigos_search_until",String(expires)); } catch {}
    void fetch("/api/search-entry", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify(entry), referrerPolicy: "no-referrer", keepalive: true,
    }).catch(() => {});
  };
  record();
  window.addEventListener("odigos:metrics", record);
  return () => window.removeEventListener("odigos:metrics", record);
}
