# Maintenance and releases

The [monthly read-only job](.github/workflows/maintenance.yml) checks repository counts, recent CI, dependencies, availability and stale state rows on the second of each month. It creates no issues or messages. Standard GitHub-hosted Linux runners only. Review Actions permissions and billing before enabling on a private fork.

Each month the owner should inspect the job summary, security alerts, open issues, pending changes, test failures and adoption. Privately verify that cleanup ran, analytics remain optional, commercial consent is separate and hosting costs are acceptable. Never publish private metrics or database contents.

In January, April, July and October the job also checks primary fee URLs. A reachable URL cannot prove a number. Review each agency notice, effective dates, percentage limits and transaction types, including states without recorded ceilings. Refresh sooner at annual and midyear adjustments. Run the [dataset checklist](data/README.md) and boundary tests.

For each release use a clean Node 24 checkout, pass all CI jobs and review npm audit, the changelog, documentation, licenses, screenshots and data limitations. Tag the exact tested commit. Verify both public routes and the release archive. For regressions redeploy the prior known-good revision and issue a patch without rewriting a tag.

Review 90-day progress toward 25 stars, 5 forks, 3 external contributors, 3 merged external PRs, 5 independently confirmed installations, 51 sourced cap determinations, 2 releases and zero unresolved critical security findings. Leave unknowns unscored.

## Monitoring checks

The scheduled smoke workflow checks the live service every six hours. Inspect the workflow state as well as the latest run. GitHub can suspend inactive schedules. Treat smoke evidence older than 12 hours as stale. Check the monthly run on the second after 12:15 UTC. No workflow sends application email.

If GitHub returns an empty workflow list, use [project status](https://odigosauto.com/api/project-status). It reads only public GitHub APIs. Compare the reported SHA with main. Allow for caching and treat snapshots older than two hours as stale. Null values and missing paths mean unavailable. Schedule results come from the most recent 100 main runs. Use the corresponding workflow history to check older runs. CodeQL default setup runs separately. Check private scanning alerts independently of workflow success. Never publish sensitive alert details.

Apply [migration 0010](migrations/0010_monitoring.sql) for private operational reporting. Count install_confirmations by confirmed_at without selecting hashes. These opt-in reports are not authenticated users. One checkout can receive a new receipt after deletion or reinstallation. The hosted daily cleanup expires receipts after 100 days. Self-hosters must schedule equivalent cleanup if accepting reports.

### Private hosting costs

Match the Vercel project owner to the team plan and check the Neon project subscription. Store dated observations separately from project-attributed daily charges. Record only evidence supplied by the provider, including explicit zeroes. Never copy credentials, account IDs or team totals into charge records. A free tier identifies the base fee only. Missing days remain unknown. AI and domain charges have separate scopes.

For the private UTC review, read hosting_daily_report and compare count(reported_usd) with the number of completed days for each provider. Report current plan, check date and base fee separately. Only sum across providers if every day has evidence. Refresh plan evidence when plans change. The review itself is read-only. Never publish costs in CI output.
