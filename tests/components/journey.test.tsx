// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { journey, resetJourney } from "@/lib/quoteJourney";
import { savePreference } from "@/lib/preferences";

it("measures opt-in attempts without quote contents and reuses the ID on retry", () => {
  const send = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", send);
  const quote = {dealerText: "Private dealer details"};
  try {
    savePreference(false);
    journey("started", quote);
    savePreference(true);
    journey("started", {...quote, synthetic: true});
    expect(send).not.toHaveBeenCalled();
    for (const step of ["started", "started", "submitted", "failed", "submitted", "completed"] as const)
      journey(step, quote);
    const events = send.mock.calls.map(([, options]) => JSON.parse(options.body));
    expect(events[0].attempt).toEqual(expect.any(String));
    expect(events[4].elapsedMs).toEqual(expect.any(Number));
    delete events[4].elapsedMs;
    expect(events).toEqual(["started","submitted","failed","submitted","completed"]
      .map(step => ({step, attempt:events[0].attempt})));
  } finally {
    resetJourney();
    savePreference(false);
    vi.unstubAllGlobals();
  }
});

it("does not restart a draft when analytics is reconfirmed", () => {
  savePreference(false);
  const onChange = vi.fn();
  window.addEventListener("odigos:metrics", onChange);
  try {
    savePreference(true);
    savePreference(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    savePreference(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  } finally {
    window.removeEventListener("odigos:metrics", onChange);
  }
});
