import { useEffect, useState } from "react";

// The analysis endpoint returns a single response, with no intermediate stages.
export default function AnalysisProgressBar() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mt-3 text-center text-sm" data-testid="analysis-progress-bar">
      <p role="status">{seconds >= 60
        ? "Still waiting for your result. Keep this page open. No need to submit again."
        : "Checking your quote. Keep this page open for your result."}</p>
      <p className="mt-1 text-muted-foreground tabular-nums" role="timer">{seconds}s elapsed</p>
    </div>
  );
}
