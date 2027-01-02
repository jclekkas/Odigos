# Maintenance and releases

The [monthly read-only job](.github/workflows/maintenance.yml) checks repository counts, recent CI, dependencies, availability and stale state rows on the second of each month. It creates no issues or messages. Standard GitHub-hosted Linux runners only. Review Actions permissions and billing before enabling on a private fork.

Each month the owner should inspect the job summary, security alerts, open issues, pending changes, test failures and adoption. Privately verify that cleanup ran, analytics remain optional, commercial consent is separate and hosting costs are acceptable. Never publish private metrics or database contents.

In January, April, July and October the job also checks primary fee URLs. A reachable URL cannot prove a number. Review each agency notice, effective dates, percentage limits and transaction types, including states without recorded ceilings. Refresh sooner at annual and midyear adjustments. Run the [dataset checklist](data/README.md) and boundary tests.

For each release use a clean Node 24 checkout, pass all CI jobs and review npm audit, the changelog, documentation, licenses, screenshots and data limitations. Tag the exact tested commit. Verify both public routes and the release archive. For regressions redeploy the prior known-good revision and issue a patch without rewriting a tag.

Review 90-day progress toward 25 stars, 5 forks, 3 external contributors, 3 merged external PRs, 5 independently confirmed installations, 51 sourced cap determinations, 2 releases and zero unresolved critical security findings. Leave unknowns unscored.
