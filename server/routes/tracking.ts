import { paperworkEvent } from "../../shared/paperwork.js";
import { engines, publicLanding } from "../../shared/searchEntry.js";
import { createHash } from "crypto";
import type { Express } from "express";
import { trackEvent } from "../events.js";
import { getExperimentStats } from "../analytics.js";
import { isSyntheticTrackingPayload } from "../syntheticGuard.js";

function hashIp(req: { ip?: string; headers: Record<string, string | string[] | undefined> }): string {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() || req.ip || "unknown";
  return createHash("sha256").update("odigos-ip:" + raw).digest("hex").slice(0, 16);
}

export function registerTrackingRoutes(app: Express): void {
  app.post("/api/paperwork", async (req,res) => {
    const event = paperworkEvent.safeParse(req.body);
    if (!event.success) return res.sendStatus(400);
    if (!process.env.DATABASE_URL) return res.sendStatus(204);
    const {attempt,version,home,started,discrepancy,useful,correction} = event.data;
    try {
      const {db} = await import("../db.js");
      const {sql} = await import("drizzle-orm");
      await db.execute(sql`
        INSERT INTO public.paperwork_attempts AS a(attempt,version,home,started,discrepancy,useful,correction)
        VALUES (${attempt},${version},${home},${started},${discrepancy},${useful},${correction})
        ON CONFLICT(attempt) DO UPDATE SET version=excluded.version, started=excluded.started,
          discrepancy=excluded.discrepancy, useful=excluded.useful, correction=excluded.correction
        WHERE a.version < excluded.version
      `);
      res.sendStatus(204);
    } catch { res.sendStatus(503); }
  });

  app.post("/api/search-entry", async (req, res) => {
    const {engine, page} = req.body ?? {};
    if (!engines.includes(engine) || !publicLanding(page)) return res.sendStatus(400);
    if (isSyntheticTrackingPayload(req.body) || !process.env.DATABASE_URL) return res.sendStatus(204);
    try {
      const {db} = await import("../db.js");
      const {sql} = await import("drizzle-orm");
      await db.execute(sql`
        INSERT INTO public.search_entries_daily AS s(day,engine,page,hits)
        VALUES ((now() AT TIME ZONE 'UTC')::date,${engine},${page},1)
        ON CONFLICT(day,engine,page) DO UPDATE SET hits=s.hits+1
      `);
      res.sendStatus(204);
    } catch { res.sendStatus(503); }
  });

  // Stages can arrive out of order. Retried requests must not count twice.
  app.post("/api/quote-journey", async (req,res) => {
    const {attempt,step,elapsedMs} = req.body ?? {};
    const duration = step === "completed" && Number.isInteger(elapsedMs) && elapsedMs >= 0 && elapsedMs <= 3600000 ? elapsedMs : null;
    if (typeof attempt !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(attempt)
      || !["started","submitted","completed","failed"].includes(step)) return res.sendStatus(400);
    if (isSyntheticTrackingPayload(req.body) || !process.env.DATABASE_URL) return res.sendStatus(204);
    try {
      const {db} = await import("../db.js");
      const {sql} = await import("drizzle-orm");
      await db.execute(sql`
        INSERT INTO public.quote_attempts AS a(attempt,submitted,completed,failed,elapsed_ms,organic)
        VALUES (${attempt},${step!=="started"},${step==="completed"},${step==="failed"},${duration},${req.body.organic === true})
        ON CONFLICT(attempt) DO UPDATE SET submitted=a.submitted OR excluded.submitted,
          completed=a.completed OR excluded.completed, failed=a.failed OR excluded.failed,
          elapsed_ms=coalesce(a.elapsed_ms,excluded.elapsed_ms), organic=a.organic OR excluded.organic
      `);
      res.sendStatus(204);
    } catch { res.sendStatus(503); }
  });

  app.post("/api/track", async (req, res) => {
    try {
      const { eventType, metadata } = req.body;
      const validTypes = [
        "page_view", "cta_click", "form_start", "form_focus",
        "file_upload_failed", "analysis_failed", "checkout_failed",
        "scorecard_downloaded", "reply_copied", "copy_summary", "optional_details_expanded",
        "experiment_assigned", "experiment_converted",
        "analyze_start", "analysis_complete", "paywall_view", "checkout_initiated",
      ];
      if (!eventType || !validTypes.includes(eventType)) {
        return res.status(400).json({ error: "Invalid event type" });
      }
      if (isSyntheticTrackingPayload(req.body)) {
        return res.json({ success: true, recorded: false });
      }
      await trackEvent(eventType, {
        ...metadata,
        referrer: metadata?.referrer || undefined,
        ipHash: hashIp(req),
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Track error:", error);
      res.status(500).json({ error: "Failed to track event" });
    }
  });

  app.post("/api/vitals", async (req, res) => {
    try {
      const { name, value, rating } = req.body;
      const validNames = ["LCP", "CLS", "FID", "INP", "TTFB", "FCP"];
      if (!name || !validNames.includes(name) || typeof value !== "number") {
        return res.status(400).json({ error: "Invalid vitals payload" });
      }
      await trackEvent("vitals", {
        vitalsName: name,
        vitalsValue: value,
        vitalsRating: rating || null,
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Vitals error:", error);
      res.status(500).json({ error: "Failed to record vitals" });
    }
  });

  app.get("/api/experiments", async (_req, res) => {
    try {
      const stats = await getExperimentStats();
      res.json(stats);
    } catch (error) {
      console.error("Experiments error:", error);
      res.status(500).json({ error: "Failed to fetch experiment stats" });
    }
  });
}
