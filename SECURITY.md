# Security policy

Use [GitHub private vulnerability reporting](https://github.com/jclekkas/Odigos/security/advisories/new). Include the affected version, expected behavior, impact and a minimal fictional example. Never attach a real quote, personal information, credentials or database dumps. Keep security details out of public issues.

The maintainer reviews reports privately, reproduces issues in isolation and publishes fixes for the latest 1.x release. There is no guaranteed response time. Upgrade to the latest patch before reporting.

## Release safeguards

Run the Release checks, Docker smoke and E2E Tests (Playwright) jobs before merging. View the [actual CI definition](.github/workflows/ci.yml) and [latest runs](https://github.com/jclekkas/Odigos/actions). Enable private reporting, secret scanning, push protection and dependency alerts on any fork that supports them. Check branch rules separately on forks.

## Hosting

Keep secrets outside Git. Bind development services to loopback. Replace local database credentials before exposing a service. Configure your own retention, backups and access controls. Do not enable email, analytics, payment credentials or scheduled jobs unless you operate those services. Rotate exposed credentials immediately, even if a later commit removed the file.
