// Earlier consent covered preferences only. Optional measurement needs a fresh choice.
export const preferenceKey = "odigos_optional_metrics_v1";
let fallback: string | null = null;
export function preference() {
  try { return localStorage.getItem(preferenceKey) ?? fallback; } catch { return fallback; }
}
export const allowsMetrics = () => preference() === "accepted";
export function savePreference(accept: boolean) {
  if (preference() === (accept ? "accepted" : "declined")) return;
  fallback = accept ? "accepted" : "declined";
  try { localStorage.setItem(preferenceKey, fallback); } catch { /* Applies for this visit */ }
  if (!accept) {
    try { sessionStorage.removeItem("odigos_session_id"); sessionStorage.removeItem("odigos_search_until"); } catch { /* Storage unavailable */ }
  }
  window.dispatchEvent(new Event("odigos:metrics"));
}
