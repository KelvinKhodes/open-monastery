# OpenMonastery

OpenMonastery is an MIT-licensed website template for Buddhist monasteries. It includes a mobile-first Indonesian public site, staff-only administration with TOTP MFA, Supabase-backed content workflows, and operational deployment guidance.

## Requirements

- Node.js 22.17 or newer
- npm 10 or newer
- Docker, only when running the local Supabase stack

## Local application setup

```sh
git clone <repository-url>
cd open-monastery
npm ci
cp .env.example .env
npm run dev
```

The public starter route runs without Supabase credentials. Admin authentication requires `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY`, set to the values reported by `npm run supabase:start` or your Supabase project settings. Both are public values. `SUPABASE_SECRET_KEY` is server-only and must never be added to client code or committed; the Phase 3 authentication flow does not use it.

## Local Supabase

Docker must be running before starting Supabase. The CLI configuration lives in `supabase/`; migrations belong in `supabase/migrations/`. Public signup is disabled in the local Auth configuration. Production Auth signup must also be disabled in the Supabase Dashboard.

```sh
npm run supabase:start
# The local stack applies tracked migrations during startup.
npm run supabase:stop
```

## Production deployment

See the bilingual [deployment and operations runbook](./docs/DEPLOYMENT.md) for Supabase setup, the first owner account, hosting environment variables, backups, Storage monitoring, and MFA recovery.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs Vitest tests, including server security-header, redirect, and SEO coverage. Visual and mobile checks are performed manually.

## GitHub repository security settings

The repository includes Dependabot configuration for npm dependencies and GitHub Actions. On the repository page:

1. Select **Settings > Security > Code security and analysis**. Under **Dependabot**, enable **Dependabot alerts** and **Dependabot security updates**.
2. Select **Settings > Security > Advanced Security** (some accounts show **Code security and analysis**). Under **Secret Protection**, click **Enable**, review the impact, and confirm **Enable Secret Protection**. Then enable **Secret scanning** and **Push protection** if offered.

Secret-scanning availability depends on repository visibility and the GitHub plan. Public repositories receive secret scanning automatically; private repositories may require GitHub Secret Protection.

## CI

GitHub Actions uses `npm ci` and runs lint, typecheck, Vitest tests, and the production build. It uses read-only repository permissions and does not request secrets for pull requests.
