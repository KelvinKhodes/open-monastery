# Project Progress

## Current status

Phase 1 project skeleton is complete. The workspace has a minimal SvelteKit 3 application foundation and local Supabase CLI configuration. Product routes, features, database schema, and migrations are intentionally not implemented.

## Phase 1 delivered

- SvelteKit 3 with Svelte 5 runes, strict TypeScript, Tailwind CSS v4, and the Vercel adapter, configured in `vite.config.ts`.
- npm scripts for development, checking, linting, typechecking, Vitest, and production builds, with `package-lock.json`.
- Typed environment definitions in `src/env.ts`. Public Supabase URL and publishable key are explicitly public; `SUPABASE_SECRET_KEY` is private and accessed only through a `.server.ts` module boundary. `.env.example` contains placeholders.
- Server-hook Content Security Policy with `frame-ancestors`, Referrer-Policy, and `X-Content-Type-Options: nosniff`.
- Vitest coverage for rendering the starter home page and applying security headers.
- Supabase CLI configuration in `supabase/config.jsonc`, public signup disabled for local Auth, and a tracked empty `supabase/migrations/` directory. No blank or product schema migration was added.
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

## Not started

- Public or admin product routes and features.
- Supabase schema migrations, RLS policies, production Auth configuration, or Storage policies.
- Manual visual/mobile QA for product screens; there are no product screens in this phase.
