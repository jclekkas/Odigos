# Architecture

- Start with client/src/App.tsx for routes and client/src/components/QuoteWorksheet.tsx for browser arithmetic. The worksheet sends optional progress flags through usePaperwork. Amounts stay local.
- The hosted analyzer submits to server/routes/analyze.ts. The service in server/services/analyzeService.ts combines extraction with [deterministic rules](docs/ARCHITECTURE.md). The model provider sees submitted content.
- shared/schema.ts describes request and storage types. PostgreSQL is optional for local use. The operational reporting model is documented in [buyer outcomes](docs/BUYER_OUTCOMES.md).
- data/state_fees.json holds the structured records. data/fee-review.json tracks fee-specific evidence and exceptions. Run node script/coverage.mjs to rebuild the public summary. Update narrative guides separately.
- script/render.tsx verifies the sitemap, metadata and internal links at build time. server/index.ts starts Express. The Docker runtime serves dist and data.
- Legacy payment compatibility endpoints exist for old clients. Checkout is disabled. No Stripe credentials are needed.
