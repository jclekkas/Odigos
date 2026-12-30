import { useState } from "react";
import { ThumbsUp, ThumbsDown, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { apiRequest } from "@/lib/queryClient";

type FeedbackStatus = "idle" | "submitting" | "submitted" | "error";
type OutcomeStatus = "bought_as_is" | "negotiated_down" | "walked_away" | "still_negotiating" | null;
type OutcomeSubmitStatus = "idle" | "submitting" | "submitted" | "error";

const reminderKey = "odigos_pending_outcome_v1";
function readReminder(): string | null {
  try {
    const entry = JSON.parse(localStorage.getItem(reminderKey) || "null");
    if (entry && entry.until > Date.now() && typeof entry.id === "string" &&
        /^[0-9a-f-]{36}$/i.test(entry.id)) return entry.id;
    if (entry) localStorage.removeItem(reminderKey);
  } catch { /* Private mode or storage disabled */ }
  return null;
}

export function PendingOutcome() {
  const [id, setId] = useState(readReminder);
  if (!id) return null;
  return <details className="mx-auto max-w-2xl px-4 mt-6">
    <summary className="cursor-pointer underline">Report what happened with your saved quote</summary>
    <FeedbackWidget listingId={id} returning />
    <Button variant="ghost" onClick={() => {
      try { localStorage.removeItem(reminderKey); } catch { /* Dismiss for this visit */ }
      setId(null);
    }}>Dismiss reminder</Button>
  </details>;
}

export default function FeedbackWidget({ listingId, returning = false }: { listingId: string; returning?: boolean }) {
  const [remembered, setRemembered] = useState(false);
  const [storageError, setStorageError] = useState(false);
  // Stage 1: thumbs up/down + comment
  const [rating, setRating] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<FeedbackStatus>("idle");

  // Stage 2: progressive disclosure outcome fields

  const [outcomeStatus, setOutcomeStatus] = useState<OutcomeStatus>(null);
  const [finalPaidAmount, setFinalPaidAmount] = useState("");
  const [feesRemoved, setFeesRemoved] = useState<boolean | null>(null);
  const [outcomeSubmitStatus, setOutcomeSubmitStatus] = useState<OutcomeSubmitStatus>("idle");

  const handleSubmitRating = async () => {
    if (rating === null) return;
    setStatus("submitting");
    try {
      const body: Record<string, unknown> = { listingId, rating };
      const trimmed = comment.trim();
      if (trimmed) body.comment = trimmed;
      const res = await apiRequest("POST", "/api/feedback", body);
      if (!res.ok) throw new Error("server error");
      setStatus("submitted");

    } catch {
      setStatus("error");
    }
  };

  const handleSubmitOutcome = async () => {
    setOutcomeSubmitStatus("submitting");
    try {
      const body: Record<string, unknown> = {};
      if (outcomeStatus) body.outcomeStatus = outcomeStatus;
      if (finalPaidAmount) {
        const parsed = parseFloat(finalPaidAmount);
        if (!isNaN(parsed) && parsed > 0) body.finalPaidAmount = parsed;
      }
      if (feesRemoved !== null) body.feesRemoved = feesRemoved;
      if (!outcomeStatus || (finalPaidAmount && !body.finalPaidAmount)) throw new Error("Invalid outcome");
      const res = await apiRequest("PATCH", `/api/feedback/${listingId}/outcome`, body);
      if (!res.ok) throw new Error("server error");
      if (readReminder() === listingId && outcomeStatus !== "still_negotiating") {
        try { localStorage.removeItem(reminderKey); } catch { /* Outcome already saved */ }
      }
      setOutcomeSubmitStatus("submitted");
    } catch {
      setOutcomeSubmitStatus("error");
    }
  };

  const ratingDisabled = status === "submitting" || status === "submitted";

  const outcomeOptions: { value: NonNullable<OutcomeStatus>; label: string }[] = [
    { value: "bought_as_is", label: "Bought as-is" },
    { value: "negotiated_down", label: "Negotiated down" },
    { value: "walked_away", label: "Walked away" },
    { value: "still_negotiating", label: "Still negotiating" },
  ];

  return (
    <div className="border border-border/40 rounded-xl p-4 space-y-3 bg-muted/10" data-testid="feedback-widget">
      <p className="text-sm font-medium text-foreground">Was this analysis helpful?</p>

      {/* Stage 1: Rating */}
      {status === "submitted" ? (
        <p className="text-sm text-muted-foreground" data-testid="feedback-confirmation">
          Thanks for the feedback!
        </p>
      ) : (
        <>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => !ratingDisabled && setRating(true)}
              disabled={ratingDisabled}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                rating === true
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                  : "border-border/50 text-muted-foreground hover:bg-muted/40"
              } disabled:opacity-50`}
              data-testid="feedback-thumb-up"
            >
              <ThumbsUp className="w-4 h-4" />
              Yes
            </button>
            <button
              type="button"
              onClick={() => !ratingDisabled && setRating(false)}
              disabled={ratingDisabled}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                rating === false
                  ? "bg-red-500/15 border-red-500/40 text-red-700 dark:text-red-400"
                  : "border-border/50 text-muted-foreground hover:bg-muted/40"
              } disabled:opacity-50`}
              data-testid="feedback-thumb-down"
            >
              <ThumbsDown className="w-4 h-4" />
              No
            </button>
          </div>
          <textarea aria-label="Optional feedback without personal details"
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, 500))}
            disabled={ratingDisabled}
            placeholder="Optional note. Leave out names and contact details."
            rows={2}
            className="w-full text-sm rounded-lg border border-border/50 bg-background px-3 py-2 resize-none placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            data-testid="feedback-comment-input"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSubmitRating}
            disabled={ratingDisabled || rating === null}
            data-testid="feedback-submit"
          >
            {status === "submitting" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit feedback"
            )}
          </Button>
          {status === "error" && (
            <p className="text-xs text-destructive">Something went wrong. Please try again.</p>
          )}
        </>
      )}

      {/* Stage 2: Progressive disclosure outcome */}
      {outcomeSubmitStatus !== "submitted" && (
        <Collapsible defaultOpen>
          <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-full">
            <ChevronDown className="w-4 h-4" />
            What happened with this quote?
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-3 pt-3">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Optional. Saved with this quote, even if you skip the rating. Leave out personal details.</p>
              <div className="flex flex-wrap gap-2">
                {outcomeOptions.map((opt) => (
                  <button
                    key={opt.value} aria-pressed={outcomeStatus === opt.value}
                    type="button"
                    onClick={() => setOutcomeStatus(outcomeStatus === opt.value ? null : opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      outcomeStatus === opt.value
                        ? "bg-primary/10 border-primary/40 text-primary font-medium"
                        : "border-border/50 text-muted-foreground hover:bg-muted/40"
                    }`}
                    data-testid={`outcome-${opt.value}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Final out-the-door price? (optional)</p>
              <Input
                type="number" aria-label="Final out-the-door price" min="0.01" step="0.01"
                placeholder="e.g., 38500"
                value={finalPaidAmount}
                onChange={(e) => setFinalPaidAmount(e.target.value)}
                className="h-8 text-sm"
                data-testid="outcome-final-amount"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Were any fees removed?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFeesRemoved(feesRemoved === true ? null : true)}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                    feesRemoved === true
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                      : "border-border/50 text-muted-foreground hover:bg-muted/40"
                  }`}
                  data-testid="outcome-fees-removed-yes"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setFeesRemoved(feesRemoved === false ? null : false)}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                    feesRemoved === false
                      ? "bg-red-500/15 border-red-500/40 text-red-700 dark:text-red-400"
                      : "border-border/50 text-muted-foreground hover:bg-muted/40"
                  }`}
                  data-testid="outcome-fees-removed-no"
                >
                  No
                </button>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSubmitOutcome}
              disabled={outcomeSubmitStatus === "submitting" || !outcomeStatus || (!!finalPaidAmount && Number(finalPaidAmount) <= 0)}
              data-testid="outcome-submit"
            >
              {outcomeSubmitStatus === "submitting" ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save outcome"
              )}
            </Button>
            {outcomeSubmitStatus === "error" && (
              <p className="text-xs text-destructive">Something went wrong. Please try again.</p>
            )}
          </CollapsibleContent>
        </Collapsible>
      )}

      {!returning && (outcomeSubmitStatus !== "submitted" || outcomeStatus === "still_negotiating") && (
        <div className="text-xs text-muted-foreground">
          <button type="button" className="underline font-medium text-foreground" onClick={()=>{
            try {
              if (remembered) localStorage.removeItem(reminderKey);
              else localStorage.setItem(reminderKey, JSON.stringify({id: listingId, until: Date.now()+30*86400000}));
              setRemembered(!remembered);
              setStorageError(false);
            } catch { setStorageError(true); }
          }}>{remembered ? "Remove homepage reminder" : "Report back later on this device"}</button>
          <p role="status">{storageError ? "Storage unavailable. You can still report here." : remembered
            ? "Return to the Odigos homepage in this browser within 30 days."
            : "Saves one quote ID and expiry in this browser for a homepage reminder. Replaces any previous reminder. No email."}</p>
        </div>
      )}
      {outcomeSubmitStatus === "submitted" && (
        <p className="text-sm text-muted-foreground" data-testid="outcome-confirmation">
          Outcome saved. Thank you for helping other buyers.
        </p>
      )}
    </div>
  );
}
