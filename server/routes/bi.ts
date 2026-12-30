import type { Express, Request } from "express";
import type { DateRange } from "../bi.js";
import { requireAdminKey } from "./admin.js";
import { getStripeClient, isStripeConfigured } from "../stripeClient.js";
// Static imports to ensure Vercel file tracer includes db dependencies
import { db } from "../db.js";
import { sql } from "drizzle-orm";

function getErrorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

const VALID_RANGES: DateRange[] = ["today", "week", "month", "all"];

function parseRange(req: Request): DateRange {
  const r = req.query.range;
  return (typeof r === "string" && VALID_RANGES.includes(r as DateRange)) ? (r as DateRange) : "all";
}

export function registerBIRoutes(app: Express): void {
  app.get("/api/admin/bi/funnel", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIFunnel } = await import("../bi.js"); res.json(await getBIFunnel(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] funnel error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/attribution", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIPageAttribution } = await import("../bi.js"); res.json(await getBIPageAttribution(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] attribution error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/behavior", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIUserBehavior } = await import("../bi.js"); res.json(await getBIUserBehavior(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] behavior error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/deal-outcome", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIDealOutcome } = await import("../bi.js"); res.setHeader("Cache-Control", "private, max-age=120"); res.json(await getBIDealOutcome(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] deal-outcome error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/geographic", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIGeographic } = await import("../bi.js"); res.setHeader("Cache-Control", "private, max-age=120"); res.json(await getBIGeographic(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] geographic error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/acquisition", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIAcquisition } = await import("../bi.js"); res.json(await getBIAcquisition(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] acquisition error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/revenue", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIRevenue } = await import("../bi.js"); res.json(await getBIRevenue(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] revenue error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/fallout", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIFallout } = await import("../bi.js"); res.json(await getBIFallout(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] fallout error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/bi/subscription", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      const { getBISubscriptionHealth } = await import("../bi.js");
      const health = await getBISubscriptionHealth(parseRange(req));

      let stripeFailedPayments: number | null = null;
      let stripeActiveCustomers: number | null = null;
      let stripeRevenueCents: number | null = null;
      let stripeMonthlyRevenueCents: number | null = null;
      let stripeRepeatCustomers: number | null = null;
      let stripeUpcomingRenewals: number = 0;
      let stripeChurnThisPeriod: number | null = null;

      if (await isStripeConfigured()) {
        try {
          const stripe = await getStripeClient();
          const nowMs = Date.now();
          const thirtyDaysAgoSec = Math.floor((nowMs - 30 * 24 * 60 * 60 * 1000) / 1000);
          const sixtyDaysAgoSec = Math.floor((nowMs - 60 * 24 * 60 * 60 * 1000) / 1000);

          const [expired, allPaid, monthlyPaid, prevPaid] = await Promise.all([
            stripe.checkout.sessions.list({ status: "expired", limit: 100 }),
            stripe.checkout.sessions.list({ status: "complete", limit: 100 }),
            stripe.checkout.sessions.list({
              status: "complete",
              limit: 100,
              created: { gte: thirtyDaysAgoSec },
            }),
            stripe.checkout.sessions.list({
              status: "complete",
              limit: 100,
              created: { gte: sixtyDaysAgoSec, lt: thirtyDaysAgoSec },
            }),
          ]);

          stripeFailedPayments = expired.data.length;

          const allCustomerIds = allPaid.data.map(s => s.customer as string | null ?? s.id);
          const customerPurchaseCounts: Record<string, number> = {};
          allCustomerIds.forEach(id => { customerPurchaseCounts[id] = (customerPurchaseCounts[id] ?? 0) + 1; });
          stripeActiveCustomers = new Set(allCustomerIds).size;
          stripeRepeatCustomers = Object.values(customerPurchaseCounts).filter(c => c > 1).length;

          stripeRevenueCents = allPaid.data.reduce((sum, s) => sum + (s.amount_total ?? 0), 0);
          stripeMonthlyRevenueCents = monthlyPaid.data.reduce((sum, s) => sum + (s.amount_total ?? 0), 0);

          const recentCustomerIds = new Set(monthlyPaid.data.map(s => s.customer as string | null ?? s.id));
          const prevCustomerIds = new Set(prevPaid.data.map(s => s.customer as string | null ?? s.id));
          const churnedCustomers = Array.from(prevCustomerIds).filter(id => !recentCustomerIds.has(id));
          stripeChurnThisPeriod = churnedCustomers.length;
        } catch (e: unknown) {
          console.error("[bi] Stripe subscription data fetch failed:", getErrorMessage(e));
        }
      }

      res.json({
        ...health,
        activeSubscribers: stripeActiveCustomers ?? health.totalPayers,
        mrr: stripeMonthlyRevenueCents !== null ? stripeMonthlyRevenueCents / 100 : null,
        churnThisPeriod: stripeChurnThisPeriod,
        failedPayments: stripeFailedPayments,
        upcomingRenewals: stripeUpcomingRenewals,
        stripeFailedPayments,
        stripeActiveCustomers,
        stripeRevenueDollars: stripeRevenueCents !== null ? stripeRevenueCents / 100 : null,
        stripeMonthlyRevenueDollars: stripeMonthlyRevenueCents !== null ? stripeMonthlyRevenueCents / 100 : null,
        stripeRepeatCustomers,
        stripeUpcomingRenewals,
      });
    } catch (e: unknown) { console.error("[bi] subscription error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/users/search", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      const { lookupUserSessions } = await import("../bi.js");
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      const limit = Math.min(parseInt(typeof req.query.limit === "string" ? req.query.limit : "50", 10) || 50, 100);

      let stripeSessionIdsFromCustomer: string[] = [];
      if (q.startsWith("cus_") && await isStripeConfigured()) {
        try {
          const stripe = await getStripeClient();
          const isExactId = /^cus_[a-zA-Z0-9]{14,24}$/.test(q);
          if (isExactId) {
            const checkoutSessions = await stripe.checkout.sessions.list({ customer: q, limit: 100 });
            stripeSessionIdsFromCustomer = checkoutSessions.data.map(s => s.id);
          } else {
            const allComplete = await stripe.checkout.sessions.list({ status: "complete", limit: 100 });
            const matchingSessions = allComplete.data.filter(s =>
              typeof s.customer === "string" && s.customer.toLowerCase().startsWith(q)
            );
            stripeSessionIdsFromCustomer = matchingSessions.map(s => s.id);
          }
        } catch (e: unknown) {
          console.error("[bi] Stripe customer lookup failed:", getErrorMessage(e));
        }
      }

      const sessions = await lookupUserSessions(q, limit, stripeSessionIdsFromCustomer);
      res.json({ sessions });
    } catch (e: unknown) { console.error("[bi] user search error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/users/lookup", async (req, res) => {
    res.redirect(301, `/api/admin/users/search?${new URLSearchParams(req.query as Record<string, string>).toString()}`);
  });

  app.get("/api/admin/content", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try { const { getBIContentMetrics } = await import("../bi.js"); res.json(await getBIContentMetrics(parseRange(req))); }
    catch (e: unknown) { console.error("[bi] content error:", getErrorMessage(e)); res.status(500).json({ error: "Internal server error" }); }
  });

  app.get("/api/admin/feedback-accuracy", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      if (!process.env.DATABASE_URL) {
        return res.json({
          overallAgreementRate: null,
          byScoreColor: { GREEN: null, YELLOW: null, RED: null },
          topDealers: [],
        });
      }
      const { db } = await import("../db.js");
      const { sql } = await import("drizzle-orm");

      const overallResult = await db.execute<{ agreement_rate: string | null }>(sql`
        SELECT
          CASE
            WHEN COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END) > 0
            THEN SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::float
                 / COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)
            ELSE NULL
          END AS agreement_rate
        FROM public.deal_feedback df
      `);
      const overallAgreementRate = overallResult.rows?.[0]?.agreement_rate != null
        ? Number(overallResult.rows[0].agreement_rate)
        : null;

      const byColorResult = await db.execute<{ deal_score: string; agreement_rate: string | null }>(sql`
        SELECT
          ds.deal_score,
          CASE
            WHEN COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END) > 0
            THEN SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::float
                 / COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)
            ELSE NULL
          END AS agreement_rate
        FROM public.deal_feedback df
        JOIN public.dealer_submissions ds ON ds.id = df.listing_id
        WHERE ds.deal_score IN ('GREEN', 'YELLOW', 'RED')
          AND ds.exclude_from_metrics = false
        GROUP BY ds.deal_score
      `);
      const byScoreColor: { GREEN: number | null; YELLOW: number | null; RED: number | null } = {
        GREEN: null,
        YELLOW: null,
        RED: null,
      };
      for (const row of byColorResult.rows ?? []) {
        const score = row.deal_score as "GREEN" | "YELLOW" | "RED";
        byScoreColor[score] = row.agreement_rate != null ? Number(row.agreement_rate) : null;
      }

      const topDealersResult = await db.execute<{
        dealer_name: string;
        total_feedback_count: string;
        positive_feedback_count: string;
        agreement_rate: string | null;
      }>(sql`
        SELECT
          d.dealer_name,
          COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)::bigint AS total_feedback_count,
          SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::bigint AS positive_feedback_count,
          CASE
            WHEN COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END) > 0
            THEN SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::float
                 / COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)
            ELSE NULL
          END AS agreement_rate
        FROM public.deal_feedback df
        JOIN public.dealer_submissions ds ON ds.id = df.listing_id
        JOIN core.listings cl ON cl.dealer_submission_id = ds.id
        JOIN core.dealers d ON d.id = cl.dealer_id
        WHERE ds.exclude_from_metrics = false
        GROUP BY d.id, d.dealer_name
        HAVING COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END) >= 3
        ORDER BY total_feedback_count DESC
        LIMIT 10
      `);
      const topDealers = (topDealersResult.rows ?? []).map((row) => ({
        dealerName: row.dealer_name,
        totalFeedbackCount: Number(row.total_feedback_count),
        positiveFeedbackCount: Number(row.positive_feedback_count),
        agreementRate: row.agreement_rate != null ? Number(row.agreement_rate) : null,
      }));

      const search = await db.execute(sql`
        SELECT engine, page, sum(hits)::int AS visits
        FROM public.search_entries_daily
        WHERE day >= (now() AT TIME ZONE 'UTC')::date - 29
        GROUP BY engine,page ORDER BY visits DESC,engine,page
      `);
      const journey = await db.execute(sql`

        SELECT count(*)::int AS started,
          count(*) FILTER (WHERE organic AND completed)::int AS organic_completions,
          count(elapsed_ms)::int AS timed,
          round((percentile_cont(0.5) within group (order by elapsed_ms) / 1000)::numeric,1) AS median_seconds,
          round((percentile_cont(0.9) within group (order by elapsed_ms) / 1000)::numeric,1) AS p90_seconds,
          count(*) FILTER (WHERE submitted AND NOT completed AND NOT failed AND started_at <= now()-interval '30 minutes')::int AS abandoned_after,
          count(*) FILTER (WHERE submitted)::int AS submitted,
          count(*) FILTER (WHERE completed)::int AS completed,
          count(*) FILTER (WHERE NOT completed AND NOT failed AND started_at <= now()-interval '30 minutes')::int AS abandoned,
          count(*) FILTER (WHERE failed AND NOT completed)::int AS errors,
          count(*) FILTER (WHERE NOT completed AND NOT failed AND started_at > now()-interval '30 minutes')::int AS pending
        FROM public.quote_attempts
        WHERE started_at >= (date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') - interval '29 days'
      `);
      const activity = await db.execute(sql`
        SELECT coalesce(sum(hits) FILTER (WHERE action IN ('single','comparison','revision')),0)::int AS analyses,
          coalesce(sum(hits) FILTER (WHERE action='copy'),0)::int AS copies,
          coalesce(sum(hits) FILTER (WHERE action IN ('revision','comparison')),0)::int AS comparisons,
          coalesce(sum(hits) FILTER (WHERE action='revision'),0)::int AS revisions,
          coalesce(sum(hits) FILTER (WHERE action='home'),0)::int AS home,
          coalesce(sum(hits) FILTER (WHERE action='analyzer'),0)::int AS analyzer,
          coalesce(sum(hits) FILTER (WHERE action='calculator'),0)::int AS calculator,
          coalesce(sum(hits) FILTER (WHERE action='paperwork'),0)::int AS paperwork,
          coalesce(sum(hits) FILTER (WHERE action='fees'),0)::int AS fees,
          coalesce(sum(hits) FILTER (WHERE action='compareGuide'),0)::int AS guide
        FROM public.buyer_activity_daily WHERE day >= (now() AT TIME ZONE 'UTC')::date - 29
      `);
      const outcomes = await db.execute(sql`
        SELECT count(*)::int AS responses,
          count(*) FILTER (WHERE outcome_status='bought_as_is')::int AS unchanged,
          count(*) FILTER (WHERE outcome_status='negotiated_down')::int AS negotiated,
          count(*) FILTER (WHERE outcome_status='walked_away')::int AS walked,
          count(*) FILTER (WHERE outcome_status='still_negotiating')::int AS ongoing,
          count(*) FILTER (WHERE fees_removed)::int AS removed,
          count(*) FILTER (WHERE final_paid_amount IS NOT NULL)::int AS prices
        FROM public.deal_feedback f JOIN public.dealer_submissions d ON d.id=f.listing_id
        WHERE NOT d.exclude_from_metrics AND f.follow_up_completed_at >= (date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') - interval '29 days'
      `);
      const paperwork = await db.execute(sql`
        SELECT count(*) FILTER (WHERE true)::int AS paper_open,
          count(*) FILTER (WHERE home)::int AS paper_home,
          count(*) FILTER (WHERE home AND started)::int AS paper_home_start,
          count(*) FILTER (WHERE home AND discrepancy IS NOT NULL)::int AS paper_home_done,
          count(*) FILTER (WHERE started)::int AS paper_start,
          count(*) FILTER (WHERE discrepancy IS NOT NULL)::int AS paper_done,
          count(*) FILTER (WHERE discrepancy)::int AS paper_changed,
          count(*) FILTER (WHERE useful)::int AS paper_helpful,
          count(*) FILTER (WHERE NOT useful)::int AS paper_unhelpful,
          count(*) FILTER (WHERE correction='yes')::int AS paper_fixed,
          count(*) FILTER (WHERE correction='no')::int AS paper_unfixed,
          count(*) FILTER (WHERE correction='pending')::int AS paper_pending
        FROM public.paperwork_attempts WHERE started_at >= (date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') - interval '29 days'
      `);
      const choices = await db.execute(sql`
        SELECT count(commercial_opt_in_v1)::int AS choices, count(*) FILTER (WHERE commercial_opt_in_v1)::int AS contributors
        FROM public.dealer_submissions WHERE NOT is_seeded AND NOT exclude_from_metrics AND submitted_at >= (now() AT TIME ZONE 'UTC')::date - 29
      `);
      res.json({ overallAgreementRate, byScoreColor, topDealers, search: search.rows, buyer: { ...paperwork.rows[0], ...choices.rows[0], ...journey.rows[0], ...activity.rows[0], ...outcomes.rows[0] } });
    } catch (e: unknown) {
      console.error("[bi] feedback-accuracy error:", getErrorMessage(e));
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/stats", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      if (!process.env.DATABASE_URL) {
        return res.json({ real_analyzed_deals: 0, user_submissions: 0, total_dataset_size: 0, unique_dealers: 0, new_last_24h: 0, last_updated_at: null });
      }
      const { db } = await import("../db.js");
      const { sql } = await import("drizzle-orm");

      let viewRow: Record<string, unknown> | null = null;
      let viewHasData = false;
      try {
        const viewResult = await db.execute(sql`SELECT * FROM core.platform_metrics LIMIT 1`);
        const candidate = viewResult.rows?.[0] as Record<string, unknown> | undefined;
        if (candidate && Number(candidate.real_deals_analyzed ?? 0) > 0) { viewRow = candidate; viewHasData = true; }
      } catch (e: unknown) { console.error("[stats] platform_metrics query failed:", getErrorMessage(e)); viewRow = null; }

      let fallbackRow: Record<string, unknown> | null = null;
      if (!viewHasData) {
        try {
          const fbResult = await db.execute(sql`SELECT COUNT(*) FILTER (WHERE counts_toward_real_deals = TRUE) AS real_deals_analyzed, COUNT(*) FILTER (WHERE ingestion_source = 'user_submitted') AS user_submissions, COUNT(DISTINCT dealer_id) AS unique_dealers, MAX(analyzed_at) AS last_updated_at FROM core.listings`);
          fallbackRow = (fbResult.rows?.[0] as Record<string, unknown>) ?? null;
        } catch (e: unknown) { console.error("[stats] fallback listings query failed:", getErrorMessage(e)); fallbackRow = null; }
      }

      const statsRow = viewRow ?? fallbackRow ?? {};
      let totalDatasetSize = 0, newLast24h = 0;
      try {
        const liveResult = await db.execute(sql`SELECT COUNT(*) AS total_dataset_size, COUNT(*) FILTER (WHERE analyzed_at >= NOW() - INTERVAL '24 hours') AS new_last_24h FROM core.listings`);
        const lr = liveResult.rows?.[0] as Record<string, unknown> | undefined;
        totalDatasetSize = Number(lr?.total_dataset_size ?? 0);
        newLast24h = Number(lr?.new_last_24h ?? 0);
      } catch (e: unknown) { console.error("[stats] live dataset query failed:", getErrorMessage(e)); }

      res.setHeader("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
      res.json({ real_analyzed_deals: Number(statsRow.real_deals_analyzed ?? 0), user_submissions: Number(statsRow.user_submissions ?? 0), total_dataset_size: totalDatasetSize, unique_dealers: Number(statsRow.unique_dealers ?? 0), new_last_24h: newLast24h, last_updated_at: statsRow.last_updated_at ?? null });
    } catch (err) {
      console.error("[stats] /api/stats error:", err);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/stats/count", async (_req, res) => {
    try {
      if (!process.env.DATABASE_URL) return res.json({ count: 0, type: "none" });
      const { db } = await import("../db.js");
      const { sql } = await import("drizzle-orm");
      let count = 0, type: "real_deals" | "none" = "none";
      try {
        const realResult = await db.execute(sql`SELECT COUNT(*) AS cnt FROM core.listings WHERE counts_toward_real_deals = TRUE`);
        const rr = realResult.rows?.[0] as Record<string, unknown> | undefined;
        const realCount = Number(rr?.cnt ?? 0);
        if (realCount > 0) { count = realCount; type = "real_deals"; }
      } catch (e: unknown) { console.error("[stats] count query failed:", getErrorMessage(e)); }
      res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
      res.json({ count, type });
    } catch (err) {
      console.error("[stats] /api/stats/count error:", err);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/warehouse/stats", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      if (!process.env.DATABASE_URL) return res.json([]);
      const { db } = await import("../db.js");
      const { sql } = await import("drizzle-orm");
      const rows = await db.execute(sql`SELECT * FROM core.national_stats LIMIT 1`);
      res.json(rows.rows?.[0] ?? {});
    } catch (err) {
      console.error("[stats] /api/warehouse/stats error:", err);
      res.status(500).json({ error: "Failed to fetch national stats" });
    }
  });

  app.get("/api/warehouse/stats/state/:stateCode", async (req, res) => {
    if (!requireAdminKey(req, res)) return;
    try {
      if (!process.env.DATABASE_URL) return res.json(null);
      const { db } = await import("../db.js");
      const { sql } = await import("drizzle-orm");
      const code = (req.params.stateCode ?? "").toUpperCase().slice(0, 2);
      if (!code) return res.status(400).json({ error: "Invalid state code" });
      const rows = await db.execute(sql`SELECT ss.*, s.doc_fee_cap, s.doc_fee_cap_type, s.doc_fee_cap_statute, s.sales_tax_base, s.trade_in_credit FROM core.state_stats ss LEFT JOIN core.states s ON s.state_code = ss.state_code WHERE ss.state_code = ${code} LIMIT 1`);
      const row = rows.rows?.[0] ?? null;
      if (!row) return res.status(404).json({ error: "State not found" });
      res.json(row);
    } catch (err) {
      console.error("[stats] /api/warehouse/stats/state error:", err);
      res.status(500).json({ error: "Failed to fetch state stats" });
    }
  });
}
