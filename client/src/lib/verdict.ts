import type { GoNoGo } from "@shared/schema";

export function verdictChip(goNoGo: GoNoGo): string {
  return {
    "GO": "Checks passed",
    "NO-GO": "Pause before signing",
    "NEED-MORE-INFO": "Ask the dealer",
    "PROCEED-WITH-CAUTION": "Review the terms",
    "INSUFFICIENT-INFORMATION": "More details needed",
  }[goNoGo];
}
