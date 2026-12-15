# Project Progress

## Current status

Phases 1 through 8 are implementation-complete: project skeleton, database foundation, staff authentication and admin shell, public website, content-management workflows, media and gallery management, owner panel, and final hardening/deployment documentation.

## Phase 1 delivered

- SvelteKit 3 with Svelte 5 runes, strict TypeScript, Tailwind CSS v4, and the Vercel adapter, configured in `vite.config.ts`.
- npm scripts for development, checking, linting, typechecking, Vitest, and production builds, with `package-lock.json`.
- Typed environment definitions in `src/env.ts`. Public Supabase URL and publishable key are explicitly public; `SUPABASE_SECRET_KEY` is private and accessed only through a `.server.ts` module boundary. `.env.example` contains placeholders.
- Server-hook Content Security Policy with `frame-ancestors`, Referrer-Policy, and `X-Content-Type-Options: nosniff`.
- Vitest coverage for rendering the starter home page and applying security headers.
- Supabase CLI configuration in `supabase/config.jsonc` with public signup disabled for local Auth. Phase 2 schema migrations are tracked under `supabase/migrations/`.
- GitHub Actions workflow with read-only repository permissions, lockfile-based `npm ci`, lint, typecheck, tests, and build. No secrets are requested or passed to pull-request jobs.
- Dependabot configuration for npm and GitHub Actions.
- English local setup and repository security settings instructions in `README.md`.

## Validation

Run the checks with Node.js `22.23.2`:

- `npm ci`: passed from `package-lock.json`; dependency audit reported 0 vulnerabilities.
- `npm run lint`: passed.
- `npm run typecheck`: passed; `svelte-check` reported 0 errors and 0 warnings.
- `npm test`: passed; 2 Vitest files and 2 tests passed.
- `npm run build`: passed using `@sveltejs/adapter-vercel`.
- Live local HTTP check: home route returned 200 and included CSP with `frame-ancestors 'none'`, Referrer-Policy, and nosniff headers.
- Built client assets did not contain a test-only `sb_secret_` sentinel.
- `npm audit`: passed with 0 vulnerabilities.
- Supabase CLI initialized the local `config.jsonc`. `supabase start` was not run because Docker is unavailable in this environment.
- GitHub-hosted CI was not run from this workspace; verify the workflow after pushing.

## Manual GitHub settings

On the repository page, select **Settings > Security > Code security and analysis** and enable **Dependabot alerts** and **Dependabot security updates**. Then select **Settings > Security > Advanced Security** (or **Code security and analysis** on some accounts), click **Enable** under **Secret Protection**, confirm, and enable **Secret scanning** and **Push protection** if offered. Availability depends on repository visibility and GitHub plan; public repositories receive secret scanning automatically.

## Remaining work before release

- End-to-end authentication verification against a live Supabase project.
- Authenticated dashboard and MFA visual QA; only the unauthenticated login page was checked at 360 CSS pixels.

## Phase 2 delivered

- Added sequential migrations for the documented application tables, constraints, indexes, explicit grants, RLS policies, timestamp/actor triggers, content revisions, sensitive-change audit records, slug redirects, and Storage buckets/policies.
- Added `supabase/seed.sql` with fictional Indonesian Manggala Utama pilot content for settings, About, schedules, FAQs, a Dhamma quote, posts, an event, and a program. Seed runs with `session_replication_role` set to `replica` and restores it to `origin` at the end; seeded author IDs are fixture UUIDs because no Auth user is created.
- Added `supabase/tests/rls_verification.test.sql` for RLS enablement and grants, anonymous/public policy coverage, authenticated users without profiles, editor active state, owner/editor MFA assurance levels, and Storage bucket constraints.
- Public signup remains disabled in local `supabase/config.jsonc`. Production Auth signup must also be disabled in the Supabase Dashboard under **Authentication > Settings > User Signups**.

## Phase 2 validation and remaining work

- Docker is unavailable, so migrations and pgTAP tests were not run against a local Supabase database. SQL integration behavior remains to be verified in an environment with Supabase CLI and Docker.
- The Phase 2 pgTAP file was added but not executed. The lint, typecheck, test, and build scripts were not rerun for this finalization.
- The seed intentionally has no Auth or Storage fixture setup. Its creator UUIDs are placeholders and must be reconciled with an invited staff profile before relying on those seeded rows where referential integrity is checked.
- Validate the production Dashboard signup setting and review the migration/test results against a disposable Supabase project before deployment.

## Phase 3 delivered

- Added `@supabase/ssr` and `@supabase/supabase-js`, typed definitions for all application-owned database tables, and separate browser/server Supabase client modules using only public Supabase configuration.
- Added server-side session initialization, authentication assurance checks, profile activity validation, no-store admin responses, and owner-only route enforcement. Missing or inactive staff profiles are signed out; editors are denied owner-only paths.
- Added an Indonesian staff login page with generic credential errors and no signup link, plus TOTP enrollment and verification that confirms the resulting session is `aal2`.
- Added a responsive admin shell and dashboard with role and MFA status.
- Added Vitest coverage for unauthenticated, MFA-required, missing/inactive profile, identity mismatch, and editor/owner route outcomes.

## Phase 3 validation and remaining work

- Using Node.js `22.23.2`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all passed.
- The login route returned HTTP 200 and was checked at 360 CSS pixels with no horizontal page overflow.
- Live Auth enrollment/sign-in was not run because no project credentials or running local Supabase stack were available. Docker is unavailable in this environment.
- Before deployment, run the Auth flow against a disposable Supabase project with public signup disabled and confirm TOTP enrollment, `aal2` protection, inactive-profile sign-out, and owner/editor access.

## Phase 4 delivered

- Added the public site shell with Indonesian navigation, footer, Manggala default branding, all four design presets, active announcement banner, and safe default settings when Supabase is absent or unavailable.
- Added fail-soft public data helpers with narrow selects and published, non-deleted, publication-time filters. Timed announcements and volunteer registration are evaluated against the current request time.
- Added the homepage with the daily Dhammapada quote and PNG canvas download, schedule/address summary, upcoming events, programs, latest news, About, gallery, volunteer, and donation calls to action.
- Added public About, News, Articles, Events, Programs, Schedule, Gallery, Donation, FAQ, Contact, and Dhamma routes, including detail pages, pagination/search, safe redirects, SEO metadata, and accessible gallery viewing.
- Added an allowlist Tiptap renderer that escapes text, validates link schemes and document structure, and displays a fallback for invalid rich text.
- Added unit coverage for public data fallbacks, announcement and volunteer time windows, and rich-text formatting/sanitization.

## Phase 4 validation and remaining work

- With Node.js `22.23.2`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all passed. Vitest passed 4 files and 12 tests; `svelte-check` reported 0 errors and 0 warnings.
- Browser checked 360 CSS pixel behavior across public collection pages and aliases. No horizontal overflow was detected, the mobile menu opened with an updated expanded state, collection routes returned 200, and missing detail records returned 404 rather than 500.
- No live Supabase project was configured, so public content, Storage media, and RLS behavior were not integration-tested. Verify with a disposable Supabase project and review contrast, keyboard behavior, and screen-reader output before release.

## Phase 5 delivered

- Added active-staff, `aal2`-protected admin CRUD routes for posts, events, programs, the About singleton, schedules, announcements, FAQs, and Dhamma quotes. News and Articles remain separated by post type.
- Added responsive record cards and forms with status and Trash filters, explicit publish/restore/trash actions, 30-day restore checks, and revision history with restore actions.
- Added slug generation with active-slug collision suffixes, event volunteer-window validation, SEO fields for posts/events/programs, schedule category, and announcement severity.
- Added a keyboard-operable rich-text editor. Submitted HTML is converted server-side to allowlisted Tiptap JSON; active content and unsafe attributes are discarded before database writes.
- Added a Phase 5 migration for SEO metadata, schedule category, and announcement severity, plus matching database types and public SEO/severity/category rendering.
- Added Vitest coverage for form validation, slug normalization, sanitization on form submission, Trash retention, and revision identity helpers.

## Phase 5 validation and remaining work

- With Node.js `22.24.0`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all passed. `svelte-check` reported 0 errors and 0 warnings; Vitest passed 5 files and 16 tests.
- Authenticated CRUD, RLS/revision behavior, and 360px visual inspection of admin routes require a configured Supabase staff session; verify these against a disposable Supabase project before release.

## Phase 6 delivered

- Added browser-side image processing that accepts JPEG, PNG, and WebP, resizes images to a maximum 1600px edge, prefers WebP, and falls back to the source JPEG/PNG format when WebP encoding is unavailable.
- Added server-side signature, MIME, size, and image-dimension checks, strict public/private bucket routing, owner-only donation uploads, and storage cleanup on metadata-write failures.
- Added the admin media library and upload endpoint with public-image consent, alt text and captions, usage counts across active content and revision snapshots, and referenced-media deletion protection.
- Added a reusable media picker for posts, events, programs, and About, plus Indonesian album and photo management with cover images, ordering, publication controls, captions, and Trash/restore.
- Added the Phase 6 migration for the `public-images` and `private-donations` buckets, Storage/database policies, media captions, and gallery covers; updated public gallery and donation QR rendering and security documentation.
- Added unit coverage for image signatures and limits, bucket role restrictions, and gallery photo ordering. Extended the pgTAP verification for the new bucket settings.

## Phase 6 validation and remaining work

- With Node.js `22.24.0`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` all passed. `svelte-check` reported 0 errors and 0 warnings; Vitest passed 6 files and 21 tests.
- Docker and a configured Supabase staff session were unavailable. The migration and pgTAP/RLS checks, authenticated media/gallery workflows, and 360px admin visual inspection still need verification against a disposable Supabase project before release.

## Phase 7 delivered

- Added owner-only donation, site settings, staff management, and read-only audit routes. Each loader and action verifies the current Auth user, AAL2, and a freshly-read active owner profile.
- Added donation-method CRUD, publication, ordering, Trash and 30-day restore, with private QRIS media selection through the existing validated upload flow.
- Added singleton settings editing for identity, contact channels, map URLs, social links, theme, timezone, and SEO metadata. Public WhatsApp display and the constrained Google Maps embed are wired into the site.
- Added staff invitations through a server-only Supabase Auth admin client, role and active-state management, and TOTP factor reset. Self-demotion/deactivation is denied, and a database advisory lock protects the last active owner from concurrent demotion or deactivation.
- Added a filterable, read-only audit viewer with Indonesian summaries and escaped JSON before/after details. Centralized all new launch UI strings and documented the Phase 7 security and design rules.
- Added Vitest coverage for owner authorization, self/last-owner protections, and audit summaries and filters.

## Phase 7 validation and remaining work

- With Node.js `22.23.2` from `.nvmrc`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` passed. `svelte-check` reported 0 errors and 0 warnings; Vitest passed 7 files and 27 tests.
- `git diff --check` passed. The build was run with the repository-pinned Node.js runtime because the workspace's default Node.js 20 does not satisfy `package.json`'s Node.js `>=22.17.0` requirement.
- Live Auth invitations, TOTP reset, RLS behavior, and migration execution were not integration-tested because no configured Supabase project or Docker-backed local stack was available.
- Authenticated owner-route visual QA at 360 CSS pixels remains to be done against a disposable Supabase project. Static layouts use single-column mobile forms and controls with at least 48px height.

## Phase 8 delivered

- Added nonce-based SvelteKit CSP generation and server response headers for framing, content sniffing, referrers, browser permissions, and configured Supabase Auth/Storage origins.
- Added active 301 redirect resolution before route handling, using public RLS reads from `redirects` and rejecting non-local, malformed, or looping destinations. Event redirects resolve against the schema's `/acara` paths while `/kegiatan` remains the implemented route.
- Added generated `/sitemap.xml` and `/robots.txt`. The sitemap includes fixed public routes and only published, non-trashed content; it excludes admin paths and retains fixed public entries when Supabase is unavailable.
- Applied `public, max-age=60, stale-while-revalidate=300` to cacheable public GET/HEAD responses while preserving private/no-store responses and setting all `/admin` responses to `no-store`.
- Added the bilingual production runbook covering Supabase migrations and Storage, first-owner bootstrap and MFA, Vercel/Cloudflare/Node.js environment setup, backups, Storage monitoring, and MFA recovery. Linked it from `README.md`.
- Added Vitest coverage for open-redirect rejection, response security/cache headers, and sitemap/robots generation.

## Phase 8 validation and remaining operational work

- Using Node.js `22.23.2`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` passed. Vitest passed 9 files and 35 tests; `svelte-check` reported 0 errors and 0 warnings.
- Production-preview smoke checks returned HTTP 200 for `/robots.txt` and `/sitemap.xml`, confirmed their Supabase-unavailable fallback, verified nonce CSP and public cache/security headers on `/`, and confirmed `/admin` errors return `Cache-Control: no-store`.
- All code phases are complete. Live Supabase migrations, Auth/MFA workflows, redirect-table integration, and production-host configuration still require verification in a disposable Supabase project and the selected hosting account.
