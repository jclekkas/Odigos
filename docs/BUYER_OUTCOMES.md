# Understanding buyer outcomes

On the hosted site, open **Admin → Business → Buyer Outcomes** with an admin key. The panel covers today and the prior 29 UTC dates. Daily counters begin at deployment. They keep totals by action without IDs, URLs or quote contents, independently of the rolling event log. Self-hosted installations need PostgreSQL and the [feedback migration](../migrations/0004_buyer_outcomes.sql). The server checks these columns on startup.

- Completed checks, comparisons and copy actions are browser events. Retries, blocked analytics and event retention affect counts. A copy does not prove a message was sent.
- A comparison has two inputs. Revisions use the previous result’s comparison button and retain the original quote. Comparisons include revisions. Entry through the comparison link alone does not count.
- Each submission has at most one outcome. Buyers can submit an outcome independently of a helpfulness rating. Final prices and fee removal are optional. Latest answers update the existing record. Outcome time can differ from analysis time.
- An optional homepage reminder stores only an ID and expiry in the same browser. It does not retrieve a quote or send a notification.
- Report responses by category, with the sample size. These are self-reports, not verified purchases, unique people or attributable savings. Do not infer savings by subtracting two totals without checking equipment, financing and trade terms.
- After 30 days, compare earned search visits, completed checks, revision usage and reports of fees removed. Review the six search intents separately. Do not combine historical automation traffic with new buyer activity.

Keep private reports and user records out of this repository.

## Optional measurement

Browser analytics require opt-in. Apply the [attempt migration](../migrations/0005_quote_attempts.sql) for the completion report. Each attempt stores a random ID, start time and status flags for 35 days before scheduled cleanup. An incomplete attempt with no reported failure counts as estimated abandonment after 30 minutes. A later completion corrects that estimate. A retry can complete the same attempt. Lost events and slow sessions can inflate abandonment. Compare counts within this consenting sample only.

## Organic discovery and wait times

Apply [migration 0006](../migrations/0006_search_and_timing.sql). In Admin → Business → Buyer Outcomes, expand **Estimated organic search arrivals**. For a fixed period, sum hits in public.search_entries_daily grouped by engine and page, filtering day by the inclusive UTC date range. For the relaunch review use 2026-12-30 through 2027-01-28. Collection began partway through launch day. Count one arrival per opted-in document load from a recognized search host. Exclude common paid click IDs and non-organic campaign media. The counter stores no search queries, raw referrer, user ID or URL parameters. Referrer blocking, consent, untagged ads, reloads and bots affect counts. This estimate cannot measure impressions, rank, or unique visitors.

In public.quote_attempts, elapsed_ms measures browser time between the latest submit and successful result, excluding durations over one hour. Report the median and 90th percentile with the number timed. Split estimated abandonment by submitted versus never submitted. The threshold runs from first entry, so these counts cannot tell us why someone left. Reconfirming the same analytics preference preserves the attempt ID.

## Google Search Console

The protected daily search-console-sync job reads Google Web Search for the previous 60 Pacific dates through yesterday. It uses the existing service account with webmasters.readonly access. Apply migrations 0007 and 0008 and configure GOOGLE_SERVICE_ACCOUNT_JSON, DATABASE_URL and CRON_SECRET on the host. The production build initializes an empty report. Keep credentials server-side.

Use the newest public.gsc_reports row only. Check fetched_at, start_day, end_day, incomplete_from and limited. Expand daily and keywords separately with jsonb_to_recordset, using day date, clicks bigint, impressions bigint, position numeric and, for keywords, query text. Filter dates before grouping. Sum clicks and impressions. Calculate CTR from totals and weight position by impressions. Google may omit queries for privacy or limit rows. Additional identifier filtering applies. Never calculate site totals by adding keyword rows. Google counts clicks on Pacific dates independently of opt-in referral events on UTC dates.

The breakdowns column contains independent page, query_page, device and country reports. Use each rows array separately. Check limited on each report and treat absent reports as unavailable. Never add dimensions together. The daily job inspects up to eight sitemap URLs per run, prioritizing uninspected pages and then the oldest checks. In public.gsc_index_checks, PASS is the indexed count among inspected pages only. A page can be live before Google indexes it.

For estimated organic completions filter public.quote_attempts by completed AND organic IS TRUE. The browser records the source on a consenting attempt within 30 minutes of a recognized referral in the same tab. A retry is still one attempt. This attribution began during launch day and cannot be reconstructed for older events.

For the first 30 days, compare with 200 impressions, 5 Google clicks, 25 distinct visible queries, 3 nonbrand queries with weighted average position 1–20, and 2 estimated organic completions. The 90-day benchmarks are 1,500 monthly impressions, 50 monthly clicks, 100 visible queries, 15 nonbrand top-20 queries and 15 organic completions per month.

## Final paperwork and optional data contribution

Apply [migration 0009](../migrations/0009_paperwork.sql). A homepage link click is a consented metrics_events cta_click with ctaId home_paperwork. A tagged arrival can also come from a shared link or reload. Compare the counts separately.

One random paperwork_attempts ID represents a worksheet. The first manual amount starts it. Confirm comparison records a boolean difference across line items or printed totals. A null discrepancy means no current confirmation. Editing clears the confirmation and feedback. Clear begins a fresh comparison after a manual start. Example loads and edits never count as manual checks. Feedback is optional. Report yes, no, pending and missing separately. Screens can be revisited, so these counts do not identify people or prove savings. No worksheet amounts are posted. Daily cleanup removes attempts older than 35 days.

Commercial permission is separate from usage analytics. Count eligible dealer_submissions excluding seeded and excluded rows. commercial_opt_in_v1 is null for older rows, false without an explicit opt-in, true for permission on that quote. Only the commercial_fee_summary_v1 view is for commercial aggregate reporting. It requires ten distinct quote hashes per state and affirmative permission. Internal data and the warehouse must never be exported for commercial use.
