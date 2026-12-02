# MoviesHubME production readiness audit

This audit reflects the source tree in this workspace. It describes code that is present; it does not certify production security, hosting, content rights, or behavior against a live production environment.

## Current state

| Area | Status | Evidence and limits |
|---|---|---|
| Public catalogue | In progress | Homepage, movie and series listings, search, details, and episode pages exist. Public pages read from PostgreSQL. About, contact, categories, and user profile pages are absent. |
| Content administration | In progress | Admin has movie editing, publishing, scheduling, genres, series/seasons/episodes, and activity pages. Season and episode operations exist in admin APIs. |
| Authentication | Partial | Auth.js credentials login uses bcrypt and an eight-hour JWT session. The only sign-in flow is administrator-oriented; registration, email verification, recovery, MFA, and session management are absent. |
| Authorization | Partial | Admin routes commonly check the `admin` role server-side. The model has only `user` and `admin`; no editor/super-admin permission matrix exists. Review each API independently before launch. |
| User features | Partial | User records and a Watchlist model exist. No public registration, watchlist/history screens, or corresponding user-facing APIs were found. Playback progress is stored in browser local storage, not synced to an account. |
| Media | Partial | Poster upload validates image signatures and size, then writes under `public/uploads`. Download uploads use local storage. These local filesystem paths are not durable shared storage for many container/serverless deployments. No image processing or video transcoding worker is configured. |
| Streaming and downloads | Partial | HLS.js playback, subtitle selection, authorized download flows, and transfer logs exist. HLS generation, video CDN delivery, and resumable/range download behavior are not established by this code audit. |
| Advertising | Substantial | Advertisers, campaigns, placements, creatives, revisions, and event records have admin pages/APIs. Production billing and fraud controls are not evidenced. |
| Database | Substantial | PostgreSQL/Prisma schema has relational constraints, indexes, and migrations for core content and ads. Backup/restore, connection pooling configuration, and a production migration runbook are absent. |
| Security | Partial | Password hashing, admin guards, request-size helpers, URL checks, upload signature checks, and some same-origin checks exist. No centralized rate limiter, MFA, role hierarchy, or security test suite was found. |
| SEO | Partial | Global metadata and per-title SEO fields exist. Sitemap, robots, and structured-data routes were not found. Per-title metadata generation needs review. |
| Performance | Partial | Catalogue pagination, query bounds, HLS support, and Next.js image handling for selected Unsplash assets exist. Redis, CDN, real-user Web Vitals, server monitoring, and shared caching are not configured. |
| Resilience and operations | Missing | No automated backup/restore flow, health checks, error-monitoring integration, Docker/deployment workflow, staging environment, or incident/recovery runbook was found. |
| Legal and launch readiness | Unverified | Privacy policy, terms, copyright/content authorization records, and production domain/HTTPS configuration cannot be verified from the checked-in source. |
| Automated tests | Missing | No test files or test script were found in the project manifest. |

## Verification run

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed after correcting the performance dashboard render-time measurement and moving the video source state reset into the source-selection handler.
- Production build: not run because the local site is open in the browser and a Next.js build can replace the development server's `.next` output.
- Automated behavior tests: none are configured, so end-to-end behavior remains unverified.

## Recommended completion order

### P0 — Establish a safe production baseline

- Add `.env.example` with names and safe placeholders only; document required secrets and production settings.
- Define the production host, persistent upload/object-storage provider, PostgreSQL host, and backup target before relying on local files.
- Add automated database backups and perform a restore drill before production data is accepted.
- Add a centralized server-side authorization helper and audit every write API; define whether there are only admins or distinct editor/super-admin roles.
- Add request rate limits to login, comments, search suggestions, upload, and download-start endpoints.
- Add automated tests for login/admin boundaries, movie/series CRUD, upload validation, and protected download access.

### P1 — Finish visitor accounts and core journeys

- Implement registration, email verification, password recovery, and account privacy/deletion flows.
- Add authenticated watchlists and server-side watch history/progress, or clearly scope these features out.
- Add accessible loading, error, empty, and not-found states; verify mobile and keyboard journeys.
- Add persistent media storage with per-file authorization and a migration path from local uploads.

### P2 — Production media and observability

- Decide whether video is direct authorized hosting or transcoded HLS. If transcoded, implement a separate queue/worker and object storage.
- Add image processing and a CDN after media URLs are stable.
- Collect actual Web Vitals and server/database telemetry; do not use admin page render timings as visitor metrics.
- Add health checks, error reporting, and operational alerts.

### P3 — Discoverability and deployment

- Add sitemap, robots policy, structured data, canonical URL validation, and per-title metadata checks.
- Add staging and production environments, reviewed migrations, CI lint/type/test/build checks, and rollback guidance.
- Publish privacy, terms, and content-rights policies appropriate to the service and jurisdictions.

## Immediate next milestone

Complete P0 first. The largest launch blockers are durable backups and media storage, reliable authorization/rate limiting, and automated coverage for sensitive flows. Redis, a broad performance-control panel, and additional admin features should follow those foundations.
