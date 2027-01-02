import * as Sentry from "@sentry/node";
import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import express, { type Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import Redis from "ioredis";
import { registerRoutes } from "./routes.js";
import { serveStatic } from "./static.js";
import { trackEvent } from "./metrics.js";
import { enterRequestSeal, isSealedSynthetic, requestBodyIsSynthetic, syntheticSentryEvent } from "./syntheticGuard.js";
import { db } from "./db.js";
import { writeAuditEvent } from "./audit.js";
import { logger } from "./logger.js";
import { logStatutoryThresholdGaps } from "./statutoryThresholds.js";
import { isAllowedCorsOrigin } from "./corsOrigin.js";
import { getOpenAIRuntimeConfig, isOpenAIConfigured } from "./openaiClient.js";
import { AI_PRIMARY_MODEL, AI_FALLBACK_MODEL } from "./config/aiModel.js";
import { createServer } from "http";
import { sql } from "drizzle-orm";

const SENSITIVE_KEYS = ["dealerText", "body", "text", "content", "rawBody", "file", "buffer", "password", "token"];

function sanitizeEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent | null {
  if (event.request) {
    delete event.request.data;
    if (event.request.headers) {
      delete (event.request.headers as Record<string, unknown>)["authorization"];
      delete (event.request.headers as Record<string, unknown>)["cookie"];
    }
  }
  if (event.extra) {
    for (const key of SENSITIVE_KEYS) {
      if (key in event.extra) {
        delete event.extra[key];
      }
    }
  }
  return event;
}

const sentryEnabled = !!(process.env.SENTRY_DSN &&
  (process.env.NODE_ENV === "production" || process.env.SENTRY_ENABLED === "true"));

if (sentryEnabled) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    integrations: [Sentry.expressIntegration()],
    tracesSampleRate: 0.1,
    beforeSend(event) {
      if (syntheticSentryEvent(event) == null) return null;
      return sanitizeEvent(event);
    },
  });

  process.on("unhandledRejection", (reason) => {
    Sentry.captureException(reason);
  });

  process.on("uncaughtException", (err) => {
    Sentry.captureException(err);
  });
}

const app = express();

// Module-level init state so that diagnostic routes (e.g. /api/health) can
// report whether initialize() succeeded. Updated from inside initialize().
const initState: { done: boolean; error: unknown } = { done: false, error: null };
export function getInitState(): Readonly<{ done: boolean; error: unknown }> {
  return initState;
}

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// ── Security headers ─────────────────────────────────────────────────────────
// Generate a per-request cryptographic nonce for CSP script-src.
app.use((_req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString("base64");
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", "https://js.stripe.com", (_req, res) => `'nonce-${(res as Response).locals.cspNonce}'`],
        connectSrc: ["'self'", "https://*.stripe.com", "https://*.sentry.io", "https://app.posthog.com", "https://us.posthog.com", "https://*.blob.vercel-storage.com"],
        frameSrc: ["'self'", "https://*.stripe.com"],
        childSrc: ["'self'", "https://*.stripe.com"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:", "https:"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null,
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  })
);

// ── CORS ─────────────────────────────────────────────────────────────────────
// Exclude /api/stripe-webhook and /api/health from CORS enforcement
// (these are server-to-server routes)
const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (isAllowedCorsOrigin(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"), false);
  },
  methods: ["GET", "POST"],
  credentials: true,
});

function redirectCanonical(req: Request, res: Response) {
  const path = req.originalUrl;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return res.sendStatus(400);
  }
  return res.redirect(301, "https://odigosauto.com/" + path.slice(1));
}

app.use((req, res, next) => {
  if (req.hostname === "www.odigosauto.com") {
    return redirectCanonical(req, res);
  }
  return next();
});

app.use((req, res, next) => {
  if (req.hostname && req.hostname.endsWith(".replit.app")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (process.env.CANONICAL_DOMAIN_ACTIVE === "true") {
      return redirectCanonical(req, res);
    }
  }
  return next();
});

// Admin pages share the SPA shell title and have no useful public content.
// Keep them out of Google's index so they don't dilute the site's quality
// signals as duplicate homepage clones.
app.use((req, res, next) => {
  if (req.path === "/admin" || req.path.startsWith("/admin/")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }
  return next();
});

app.use((req, res, next) => {
  if (req.path === "/api/stripe-webhook" || req.path === "/api/health") {
    return next();
  }
  if (req.path.startsWith("/api/")) {
    return corsMiddleware(req, res, next);
  }
  return next();
});

// ── Proxy trust (required for rate limiter to work behind Replit/CF reverse proxy) ───
app.set("trust proxy", 1);

// ── Rate limiting ─────────────────────────────────────────────────────────────
//
// Builds and registers rate limiters. Uses Redis when REDIS_URL is set,
// verified with a ping before committing, so bad/unreachable URLs fall back
// cleanly to in-memory without repeated errors or warning spam.
// Called once from the startup IIFE below (avoids top-level await).
async function initRateLimiters(): Promise<void> {
  let rateLimitStore: RedisStore | undefined;

  if (process.env.REDIS_URL) {
    let redisClient: Redis | undefined;
    try {
      redisClient = new Redis(process.env.REDIS_URL, {
        enableOfflineQueue: false,
        lazyConnect: true,
        maxRetriesPerRequest: 0,
        connectTimeout: 5000,
      });
      const suppressError = () => { /* suppress default ioredis error output during probe */ };
      redisClient.on("error", suppressError);
      await redisClient.connect();
      await redisClient.ping();
      redisClient.off("error", suppressError);
      redisClient.on("error", (err: Error) => console.error("[rate-limiter] Redis error:", err));
      rateLimitStore = new RedisStore({
        sendCommand: (command: string, ...args: string[]) =>
          redisClient!.call(command, ...args) as Promise<RedisReply>,
      });
      console.log("Rate limiter: redis");
    } catch (err) {
      console.error("Rate limiter: failed to connect to Redis, falling back to in-memory:", err);
      try { redisClient?.disconnect(); } catch (_) { /* ignore */ }
      rateLimitStore = undefined;
      console.log("Rate limiter: in-memory");
    }
  } else {
    console.log("Rate limiter: in-memory");
  }

  const storeOption = rateLimitStore ? { store: rateLimitStore } : {};

  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    ...storeOption,
    handler: async (req, res) => {
      await writeAuditEvent(req, "rate_limit_breach", "failure", {
        route: req.originalUrl,
        method: req.method,
        rateLimitBucket: "general",
        statusCode: 429,
      });
      res.status(429).json({ error: "Too many requests", message: "Rate limit exceeded. Please try again in a minute." });
    },
  });

  const analyzeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    ...storeOption,
    handler: async (req, res) => {
      await writeAuditEvent(req, "rate_limit_breach", "failure", {
        route: req.originalUrl,
        method: req.method,
        rateLimitBucket: "analyze",
        statusCode: 429,
      });
      res.status(429).json({ error: "Too many requests", message: "Analysis rate limit exceeded. Please wait a minute before trying again." });
    },
  });

  // Blob upload path: cap anonymous callers at 10 token-issues + extract calls
  // per 10-minute window per IP.  Shares a single bucket across both routes
  // so one completed large upload costs one token from the bucket.
  const blobUploadLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    ...storeOption,
    handler: async (req, res) => {
      await writeAuditEvent(req, "rate_limit_breach", "failure", {
        route: req.originalUrl,
        method: req.method,
        rateLimitBucket: "blob_upload",
        statusCode: 429,
      });
      res.status(429).json({ error: "Too many requests", message: "Upload rate limit exceeded. Please wait a few minutes before trying again." });
    },
  });

  // Outbound email is expensive to abuse and cheap to trigger, so it gets a
  // far tighter bucket than the general /api/ limit.
  const emailPreviewLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    ...storeOption,
    handler: async (req, res) => {
      await writeAuditEvent(req, "rate_limit_breach", "failure", {
        route: req.originalUrl,
        method: req.method,
        rateLimitBucket: "email_preview",
        statusCode: 429,
      });
      res.status(429).json({
        error: "Too many requests",
        message: "You've sent several emails already. Please try again later.",
      });
    },
  });

  app.use("/api/", generalLimiter);
  app.use("/api/analyze", analyzeLimiter);
  app.use("/api/blob/upload-token", blobUploadLimiter);
  app.use("/api/extract-text-from-blob", blobUploadLimiter);
  app.use("/api/email-preview", emailPreviewLimiter);
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

/** @deprecated Use `logger` from "./logger.js" instead. */
export function log(message: string, source = "express") {
  logger.info(message, { source });
}

export function buildApiLogLine(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  capturedJsonResponse: Record<string, any> | undefined
): string {
  let logLine = `${method} ${path} ${statusCode} in ${duration}ms`;
  if (statusCode >= 400 && capturedJsonResponse) {
    const safeValue = capturedJsonResponse.message ?? capturedJsonResponse.error;
    if (typeof safeValue === "string") {
      logLine += ` :: ${safeValue}`;
    }
  }
  return logLine;
}

app.use((req, res, next) => {
  enterRequestSeal(requestBodyIsSynthetic(req.body), () => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", AsyncLocalStorage.bind(() => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        const logLine = buildApiLogLine(req.method, path, res.statusCode, duration, capturedJsonResponse);

        log(logLine);

        // Synthetic QA does not add API counters. The request line above is
        // operational output, not the metrics table. See docs/SYNTHETIC_QA.md.
        if (isSealedSynthetic()) return;

        const trackedEndpoints = ["/api/analyze", "/api/extract-text", "/api/track", "/api/metrics", "/api/checkout"];
        const matchedEndpoint = trackedEndpoints.find(e => path === e || path.startsWith(e + "/"));
        if (matchedEndpoint) {
          const statusCode = res.statusCode;
          if (statusCode >= 400) {
            const errorMessage = capturedJsonResponse
              ? (capturedJsonResponse.message || capturedJsonResponse.error || undefined)
              : undefined;
            trackEvent("api_error", {
              endpoint: matchedEndpoint,
              method: req.method,
              statusCode,
              responseTimeMs: duration,
              errorMessage: typeof errorMessage === "string" ? errorMessage : undefined,
            });
          } else {
            trackEvent("api_request", {
              endpoint: matchedEndpoint,
              method: req.method,
              statusCode,
              responseTimeMs: duration,
            });
          }
        }
      }
    }));

    next();
  });
});

// Always-available diagnostic endpoint. Registered synchronously at module
// load (before initialize() runs) so that operators can still reach
// /api/health and read initState even when initialization failed.
//
// Because it is registered before initRateLimiters() adds the /api/ limiter,
// it needs its own bucket — otherwise it is the one unmetered route on the
// service, and it runs a database probe on every call. 30/minute stays above
// a Docker or CI probe (a single curl, or a check every few seconds) and the
// admin dashboard's 30s poll. The unauthenticated body keeps `status`,
// uptime, and memory so those probes and the admin status cards keep working.
/**
 * Non-responding admin key check, used to decide how much detail /api/health
 * returns. Unlike requireAdminKey() in routes/admin.ts this never writes to
 * the response — an anonymous caller gets the lean body, not a 401.
 */
function hasValidAdminKey(req: Request): boolean {
  const configuredKey = process.env.ADMIN_KEY;
  if (!configuredKey) return false;
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  try {
    const a = Buffer.from(configuredKey);
    const b = Buffer.from(authHeader.slice("Bearer ".length));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

// Vercel does not keep the standalone process timers alive between requests.
app.get("/api/search-console-sync", async (req,res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.sendStatus(401);
  res.setHeader("Cache-Control", "no-store");
  try {
    const { refreshSearchConsole } = await import("./jobs/searchConsole.js");
    await refreshSearchConsole();
    return res.sendStatus(204);
  } catch {
    return res.sendStatus(503);
  }
});

app.get("/api/maintenance", async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.sendStatus(401);
  }
  res.setHeader("Cache-Control", "no-store");
  try {
    const { runPiiCleanup } = await import("./jobs/piiCleanup.js");
    const result = await runPiiCleanup({ dryRun: process.env.ENABLE_RETENTION_CLEANUP !== "true", batchSize: 500 });
    if (result.tables.some(table => table.error)) return res.sendStatus(500);
    const { runDlqReplay } = await import("./warehouse/dlqReplay.js");
    await runDlqReplay();
    await db.execute(sql`DELETE FROM public.install_confirmations WHERE confirmed_at < now() - interval '100 days'`);
    await db.execute(sql`DELETE FROM public.paperwork_attempts WHERE started_at < now() - interval '35 days'`);
    await db.execute(sql`DELETE FROM public.quote_attempts WHERE started_at < now() - interval '35 days'`);
    return res.json({ cleared: result.totalCleared });
  } catch {
    return res.sendStatus(500);
  }
});

const healthLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ error: "Too many requests" });
  },
});

app.get("/api/health", healthLimiter, async (req, res) => {
  const uptimeSeconds = process.uptime();
  const mem = process.memoryUsage();
  const heapUsedMb = Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10;
  const heapTotalMb = Math.round((mem.heapTotal / 1024 / 1024) * 10) / 10;
  const rssMb = Math.round((mem.rss / 1024 / 1024) * 10) / 10;
  const memoryStatus = rssMb > 1536 ? "degraded" : "ok";
  const status = initState.error ? "degraded" : memoryStatus;

  // Quick DB connectivity probe (2s timeout). Non-blocking — failure is
  // reported as { connected: false } without crashing the health endpoint.
  let dbConnected = false;
  if (process.env.DATABASE_URL) {
    try {
      const probe = db.execute(sql`SELECT 1`);
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 2000),
      );
      await Promise.race([probe, timeout]);
      dbConnected = true;
    } catch (_) {
      // leave dbConnected = false
    }
  }

  // Public shape: enough for uptime monitoring, the smoke test, Docker/CI
  // probes, and the admin status cards. Nothing here helps someone map the
  // deployment. The diagnostic detail (init errors, AI routing, key
  // provenance) is behind the admin key, and the API key suffix is never
  // returned.
  const publicBody = {
    status,
    uptimeSeconds: Math.round(uptimeSeconds),
    memory: { heapUsedMb, heapTotalMb, rssMb },
    initialized: initState.done,
    db: { connected: dbConnected },
  };

  if (!hasValidAdminKey(req)) {
    return res.json(publicBody);
  }

  const ai = getOpenAIRuntimeConfig();
  return res.json({
    ...publicBody,
    initError: initState.error
      ? String((initState.error as Error)?.message ?? initState.error)
      : null,
    db: {
      configured: Boolean(process.env.DATABASE_URL),
      connected: dbConnected,
    },
    ai: {
      configured: isOpenAIConfigured(),
      model: AI_PRIMARY_MODEL,
      fallbackModel: AI_FALLBACK_MODEL,
      baseURL: ai.baseURLSource === "default"
        ? "(default: api.openai.com)"
        : "(custom)",
      apiKeySource: ai.keySource,
    },
  });
});

/**
 * Ensures the warehouse schema exists on every server startup.
 *
 * Checks for the presence of raw.user_analyses. If it does not exist the full
 * warehouse bootstrap runs (schemas → tables → materialized views → reference
 * data). If it already exists nothing is touched. All errors are caught so the
 * server always starts even if the warehouse is unavailable.
 */
async function ensureWarehouseSchema(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.log("[warehouse] DATABASE_URL not set — skipping schema bootstrap.");
    return;
  }
  try {
    const result = await db.execute(sql`
      SELECT EXISTS (
        SELECT 1 FROM pg_tables
        WHERE schemaname = 'raw' AND tablename = 'user_analyses'
      ) AND to_regclass('core.dealers') IS NOT NULL
        AND to_regclass('core.analysis_line_items') IS NOT NULL
        AND to_regclass('core.state_market_stats') IS NOT NULL AS exists
    `);

    const exists = (result.rows[0] as { exists: boolean }).exists;

    if (exists) {
      console.log("[warehouse] Schema already exists — skipping bootstrap.");
      // Ensure dealer_submission_id column exists on core.listings (idempotent).
      try {
        await db.execute(sql`
          ALTER TABLE core.listings
            ADD COLUMN IF NOT EXISTS dealer_submission_id varchar(36)
        `);
        await db.execute(sql`
          CREATE INDEX IF NOT EXISTS core_listings_dealer_submission_idx
            ON core.listings (dealer_submission_id)
        `);
        console.log("[warehouse] dealer_submission_id column ensured on core.listings.");
      } catch (colErr) {
        console.error("[warehouse] Failed to ensure dealer_submission_id column (non-fatal):", colErr);
      }
      // Ensure content_hash column exists on core.listings (idempotent).
      try {
        await db.execute(sql`
          ALTER TABLE core.listings
            ADD COLUMN IF NOT EXISTS content_hash text
        `);
        console.log("[warehouse] content_hash column ensured on core.listings.");
      } catch (hashColErr) {
        console.error("[warehouse] Failed to ensure content_hash column (non-fatal):", hashColErr);
      }
      // Ensure duplicate_of_listing_id column exists on core.listings (idempotent).
      try {
        await db.execute(sql`
          ALTER TABLE core.listings
            ADD COLUMN IF NOT EXISTS duplicate_of_listing_id varchar(36)
        `);
        await db.execute(sql`
          ALTER TABLE core.listings
            ADD COLUMN IF NOT EXISTS sanity_flags jsonb NOT NULL DEFAULT '[]'::jsonb
        `);
        console.log("[warehouse] duplicate_of_listing_id and sanity_flags columns ensured on core.listings.");
      } catch (dupColErr) {
        console.error("[warehouse] Failed to ensure duplicate_of_listing_id column (non-fatal):", dupColErr);
      }
      // Ensure the dealer_feedback_stats view exists (idempotent via CREATE OR REPLACE).
      try {
        await db.execute(sql`
          CREATE OR REPLACE VIEW core.dealer_feedback_stats AS
          SELECT
            cl.dealer_id,
            SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::bigint AS positive_feedback_count,
            COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)::bigint AS total_feedback_count,
            CASE
              WHEN COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END) > 0
              THEN SUM(CASE WHEN df.rating = true THEN 1 ELSE 0 END)::float
                   / COUNT(CASE WHEN df.rating IS NOT NULL THEN 1 END)
              ELSE NULL
            END AS feedback_agreement_pct
          FROM public.deal_feedback df
          JOIN public.dealer_submissions ds ON ds.id = df.listing_id
          JOIN core.listings cl ON cl.dealer_submission_id = ds.id
          GROUP BY cl.dealer_id
        `);
        console.log("[warehouse] dealer_feedback_stats view ensured.");
      } catch (viewErr) {
        console.error("[warehouse] Failed to ensure dealer_feedback_stats view (non-fatal):", viewErr);
      }
      return;
    }

    console.log("[warehouse] Incomplete warehouse schema — running warehouse bootstrap...");

    const { setupWarehouseViews } = await import("./warehouse/setupViews.js");
    await setupWarehouseViews();

    const { seedReferenceData } = await import("./warehouse/seedReference.js");
    await seedReferenceData();

    console.log("[warehouse] Bootstrap complete.");
  } catch (err) {
    console.error("[warehouse] Bootstrap failed (server will still start):", err);
  }
}

async function ensureAppSchema(): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS deal_feedback (
        id serial PRIMARY KEY,
        listing_id varchar NOT NULL REFERENCES dealer_submissions(id) ON DELETE CASCADE,
        rating boolean,
        comment text,
        created_at timestamptz DEFAULT now() NOT NULL,
        CONSTRAINT deal_feedback_listing_id_unique UNIQUE (listing_id)
      )
    `);
    // Allow an outcome without forcing or inventing a helpfulness rating.
    const ready = await db.execute(sql`SELECT count(*) AS n FROM information_schema.columns
      WHERE table_schema='public' AND table_name='deal_feedback'
      AND ((column_name='rating' AND is_nullable='YES') OR column_name IN
        ('user_paid_amount_final','doc_fee_removed','add_ons_removed','overpayment_estimate_felt_accurate',
         'final_paid_amount','fees_removed','outcome_status','follow_up_completed_at'))`);
    if (Number(ready.rows[0]?.n) !== 9) await db.execute(sql`ALTER TABLE public.deal_feedback
  ALTER COLUMN rating DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS user_paid_amount_final numeric,
  ADD COLUMN IF NOT EXISTS doc_fee_removed boolean,
  ADD COLUMN IF NOT EXISTS add_ons_removed text[],
  ADD COLUMN IF NOT EXISTS overpayment_estimate_felt_accurate boolean,
  ADD COLUMN IF NOT EXISTS final_paid_amount numeric,
  ADD COLUMN IF NOT EXISTS fees_removed boolean,
  ADD COLUMN IF NOT EXISTS outcome_status text,
  ADD COLUMN IF NOT EXISTS follow_up_completed_at timestamptz`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS public.quote_attempts (
  attempt uuid PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted boolean NOT NULL DEFAULT false,
  completed boolean NOT NULL DEFAULT false,
  failed boolean NOT NULL DEFAULT false
)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS public.search_entries_daily (
  day date NOT NULL,
  engine text NOT NULL,
  page text NOT NULL,
  hits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(day,engine,page)
)`);
    await db.execute(sql`ALTER TABLE public.quote_attempts ADD COLUMN IF NOT EXISTS elapsed_ms integer`);
    await db.execute(sql`ALTER TABLE public.dealer_submissions ADD COLUMN IF NOT EXISTS commercial_opt_in_v1 boolean`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS public.install_confirmations (
  receipt_hash text PRIMARY KEY CHECK(length(receipt_hash)=64),
  confirmed_at timestamptz NOT NULL DEFAULT now()
)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS public.paperwork_attempts (
  attempt uuid PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(),
  home boolean NOT NULL, started boolean NOT NULL, discrepancy boolean,
  useful boolean, correction text, version integer NOT NULL
)`);
    await db.execute(sql`CREATE OR REPLACE VIEW public.commercial_fee_summary_v1 AS
SELECT state_code, count(DISTINCT content_hash) AS quotes, round(avg(total_fees_amount),0) AS mean_fees
FROM public.dealer_submissions
WHERE commercial_opt_in_v1 IS TRUE AND NOT is_seeded AND NOT exclude_from_metrics AND state_code ~ '^[A-Z]{2}$'
  AND total_fees_amount IS NOT NULL AND content_hash IS NOT NULL
GROUP BY state_code HAVING count(DISTINCT content_hash)>=10`);
    await db.execute(sql`ALTER TABLE public.quote_attempts ADD COLUMN IF NOT EXISTS organic boolean`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS public.buyer_activity_daily (
  day date NOT NULL,
  action text NOT NULL,
  hits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(day, action)
)`);
    console.log("[app-schema] deal_feedback table ensured.");
  } catch (err) {
    console.error("[app-schema] Failed to ensure deal_feedback schema (non-fatal):", err);
  }

  // ── DLQ replay columns migration (idempotent) ────────────────────────────
  try {
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS status varchar(16) NOT NULL DEFAULT 'pending'`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS max_attempts integer NOT NULL DEFAULT 5`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now()`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS first_failed_at timestamptz NOT NULL DEFAULT now()`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS last_failed_at timestamptz NOT NULL DEFAULT now()`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS lease_expires_at timestamptz`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS last_error_code varchar(64)`);
    await db.execute(sql`ALTER TABLE failed_warehouse_writes ADD COLUMN IF NOT EXISTS last_error_message text`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS dlq_status_next_attempt_idx ON failed_warehouse_writes (status, next_attempt_at)`);
    console.log("[app-schema] DLQ replay columns ensured.");
  } catch (err) {
    console.error("[app-schema] Failed to ensure DLQ replay columns (non-fatal):", err);
  }

  try {
    await db.execute(sql`
      DO $$ BEGIN
        CREATE TYPE audit_event_type AS ENUM ('analyze', 'payment', 'admin_action', 'rate_limit_breach');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await db.execute(sql`
      DO $$ BEGIN
        CREATE TYPE audit_outcome AS ENUM ('success', 'failure');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS audit_log (
        id serial PRIMARY KEY,
        event_type audit_event_type NOT NULL,
        occurred_at timestamptz DEFAULT now() NOT NULL,
        ip_hash text NOT NULL,
        user_agent_hash text NOT NULL,
        outcome audit_outcome NOT NULL,
        meta jsonb NOT NULL DEFAULT '{}'
      )
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS audit_log_event_type_idx ON audit_log (event_type)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS audit_log_occurred_at_idx ON audit_log (occurred_at)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS audit_log_event_type_occurred_at_idx ON audit_log (event_type, occurred_at)
    `);
    console.log("[app-schema] audit_log table ensured.");
  } catch (err) {
    console.error("[app-schema] Failed to ensure audit_log schema (non-fatal):", err);
  }

  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS metrics_events (
        id serial PRIMARY KEY,
        event_type text NOT NULL,
        created_at timestamptz DEFAULT now() NOT NULL,
        metadata jsonb NOT NULL DEFAULT '{}'
      )
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS metrics_events_event_type_idx ON metrics_events (event_type)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS metrics_events_created_at_idx ON metrics_events (created_at)
    `);
    console.log("[app-schema] metrics_events table ensured.");
  } catch (err) {
    console.error("[app-schema] Failed to ensure metrics_events schema (non-fatal):", err);
  }
}

// ── Async initialization (shared by Vercel serverless + standalone) ─────────
//
// The init order matters for Vercel: routes + static serving must be registered
// FIRST so the function can handle requests even if the DB is slow/unreachable.
// Schema bootstrap is nice-to-have at cold start — the tables are created
// idempotently, so a missed bootstrap just means it runs on the next cold start.
export async function initialize(): Promise<void> {
  try {
    // Structured log of which critical env vars are present. Boolean-only
    // (no values) so this cannot leak secrets. Essential for diagnosing
    // Vercel production failures where misconfigured env vars are the most
    // common root cause.
    logStatutoryThresholdGaps((message, fields) => logger.warn(message, fields));

    logger.info("startup env presence", {
      DATABASE_URL: Boolean(process.env.DATABASE_URL),
      AI_INTEGRATIONS_OPENAI_API_KEY: Boolean(process.env.AI_INTEGRATIONS_OPENAI_API_KEY),
      OPENAI_API_KEY: Boolean(process.env.OPENAI_API_KEY),
      AI_BASE_URL_ROUTING: getOpenAIRuntimeConfig().baseURLSource === "default"
        ? "direct-openai"
        : "custom",
      OPENAI_MODEL: process.env.OPENAI_MODEL ?? null,
      OPENAI_FALLBACK_MODEL: process.env.OPENAI_FALLBACK_MODEL ?? null,
      AI_INTEGRATIONS_OPENAI_MODEL: process.env.AI_INTEGRATIONS_OPENAI_MODEL ?? null,
      AI_INTEGRATIONS_OPENAI_FALLBACK_MODEL: process.env.AI_INTEGRATIONS_OPENAI_FALLBACK_MODEL ?? null,
      REDIS_URL: Boolean(process.env.REDIS_URL),
      SENTRY_DSN: Boolean(process.env.SENTRY_DSN),
      EMAIL_TOKEN_SIGNING: Boolean(process.env.EMAIL_TOKEN_SECRET || process.env.SESSION_SECRET),
      NODE_ENV: process.env.NODE_ENV ?? null,
      VERCEL: Boolean(process.env.VERCEL),
    });

    await initRateLimiters();

    // ── Critical path: routes + static (must complete for function to work) ──
    await registerRoutes(app);

    if (sentryEnabled) {
      Sentry.setupExpressErrorHandler(app);
    }

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      logger.error("unhandled error", { statusCode: status, error: message, stack: err?.stack });
      if (!res.headersSent) {
        res.status(status).json({ message });
      }
    });

    // In production, serve static assets and inject SEO metadata.
    // In development, Vite dev server is set up in the standalone block below.
    if (process.env.NODE_ENV === "production") {
      serveStatic(app);
    }

    // ── Non-critical path: DB schema bootstrap ──────────────────────────────
    // On Vercel, run schema bootstrap with a hard timeout so a slow/unreachable
    // database can't eat into the 30s function budget. On standalone (Replit /
    // local), await it normally since there's no timeout pressure.
    const schemaBootstrap = async () => {
      await ensureWarehouseSchema();
      await ensureAppSchema();
    };

    if (process.env.VERCEL) {
      const SCHEMA_TIMEOUT_MS = 8_000;
      const timeout = new Promise<"timeout">((resolve) =>
        setTimeout(() => resolve("timeout"), SCHEMA_TIMEOUT_MS),
      );
      const result = await Promise.race([
        schemaBootstrap().then(() => "ok" as const),
        timeout,
      ]);
      if (result === "timeout") {
        logger.error("schema bootstrap timed out on Vercel", {
          timeoutMs: SCHEMA_TIMEOUT_MS,
          note: "Routes are registered — app is functional. Schema will retry on next cold start.",
        });
      }
    } else {
      await schemaBootstrap();
    }

    initState.done = true;
  } catch (err) {
    initState.error = err;
    logger.error("initialize() failed", {
      error: String(err),
      stack: (err as Error)?.stack,
    });
  }
}

export { app };

// ── Standalone server (Replit / local dev — skipped on Vercel) ──────────────
if (!process.env.VERCEL) {
  (async () => {
    await initialize();

    const httpServer = createServer(app);

    // Set up Vite dev server in development (after all routes so catch-all
    // doesn't interfere)
    if (process.env.NODE_ENV !== "production") {
      const { setupVite } = await import("./vite.js");
      await setupVite(httpServer, app);
    }

    const port = parseInt(process.env.PORT || "5000", 10);
    httpServer.listen(
      {
        port,
        host: process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1"),
        reusePort: process.platform === "linux",
      },
      async () => {
        logger.info("server started", { port });
        if (!process.env.DATABASE_URL) return;

        try {
          const { startDailyScheduler } = await import("./warehouse/scheduler.js");
          startDailyScheduler();
        } catch (err) {
          logger.error("Failed to start daily scheduler", { source: "scheduler", error: String(err) });
        }

        try {
          const { startAlertScheduler } = await import("./alerts.js");
          startAlertScheduler();
        } catch (err) {
          logger.error("Failed to start alert scheduler", { source: "alerts", error: String(err) });
        }

        try {
          const { startDlqReplayWorker } = await import("./warehouse/dlqReplay.js");
          startDlqReplayWorker();
        } catch (err) {
          logger.error("Failed to start DLQ replay worker", { source: "dlq-replay", error: String(err) });
        }
      },
    );

    // ── Graceful shutdown ──────────────────────────────────────────────────────
    let shuttingDown = false;
    async function shutdown(signal: string) {
      if (shuttingDown) return;
      shuttingDown = true;
      logger.info("starting graceful shutdown", { signal });

      httpServer.close(() => {
        logger.info("HTTP server closed");
      });

      try {
        const { stopDailyScheduler } = await import("./warehouse/scheduler.js");
        stopDailyScheduler();
      } catch { /* scheduler may not have been imported */ }

      try {
        const dbModule = await import("./db.js");
        if (dbModule.isPoolInitialized()) {
          await dbModule.pool.end();
          logger.info("Database pool drained");
        }
      } catch { /* pool may not exist */ }

      if (sentryEnabled) {
        await Sentry.close(2000);
      }

      process.exit(0);
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  })();
}
