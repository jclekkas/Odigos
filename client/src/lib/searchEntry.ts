import { searchEntry } from "@shared/searchEntry";
import { allowsMetrics } from "./preferences";
import { syntheticTelemetrySuppressed } from "./syntheticLatch";

// Classify only the initial document, before any client-side navigation.
const entry = typeof window === "undefined" ? undefined : searchEntry(document.referrer, location.href);
let sent = false;
export function monitorSearchEntry() {
  const record = () => {
    if (!entry || sent || !allowsMetrics() || syntheticTelemetrySuppressed()) return;
    sent = true;
    void fetch("/api/search-entry", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify(entry), referrerPolicy: "no-referrer", keepalive: true,
    }).catch(() => {});
  };
  record();
  window.addEventListener("odigos:metrics", record);
  return () => window.removeEventListener("odigos:metrics", record);
}
