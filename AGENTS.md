# OpenMonastery

OpenMonastery is an MIT-licensed website template for Buddhist monasteries. Manggala Utama is the pilot site, with the Manggala theme as its default.

## Stack and language

- SvelteKit 3 with Svelte 5 runes, strict TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Storage), Tiptap JSON, and Vercel. Keep hosting portable to Cloudflare.
- Use Indonesian for all launch UI strings. Centralise UI strings for future i18n. Write code, comments, documentation, and architecture in English.
- Use the English Dhammapada translation by Bhikkhu Sujato (CC0) for v1.0. Add an Indonesian translation only after review.
- Priorities: security, mobile usability, maintainability by non-developers, accessibility for older users, SEO, low cost, then visual polish.

## Commands

The workspace has no application scaffold or package manifest yet. A future scaffold should expose these npm scripts:

- `npm run dev`
- `npm run check`
- `npm run test`
- `npm run build`

Do not claim these scripts work until the scaffold provides them. Use the smallest relevant verification command.

## Target layout

- `src/routes/`: public and admin SvelteKit routes.
- `src/lib/`: shared UI and domain code, imported through `#lib`.
- `src/env.ts`: validated, typed environment declarations.
- `supabase/migrations/`: database schema, functions, grants, and RLS policies.
- `docs/`: product, architecture, security, design, decisions, and progress.
- `.github/instructions/`: focused database, Svelte, and security guidance.

## Hard rules

- SvelteKit 3 only. Configure it in `vite.config.ts`; use `#lib` imports with file extensions, `$app/state`, and environment declarations in `src/env.ts`. Never use `svelte.config.js`, `$lib`, `$app/stores`, or `$env/*`.
- Supabase credentials: use publishable and secret keys only. Never use legacy `anon` or `service_role` keys. Secret keys belong only in trusted server environments.
- Before using any library API, inspect the installed version and read its current documentation. Do not rely on memory for APIs.
- Never disable RLS, weaken a policy, or skip a test to make something pass. Stop and ask for guidance instead.
- Ask before adding a dependency. Prefer existing project utilities where suitable.
- Design and test at 360px first, then desktop. Every public and admin screen must work by touch, without horizontal page scrolling or hover-only actions. Target at least 48px touch controls.
- Every screen must be comfortable on a phone; desktop polish does not compensate for a broken mobile experience.
- Keep authentication staff-only: no public signup. Require TOTP MFA for staff. Editors publish directly; there is no approval workflow.
- Do not add payment processing, visitor accounts, comments, contact submissions, page builders, or custom HTML/JavaScript fields.
- Donation information is display-only and editable by owners only. Soft-deleted content is recoverable for 30 days; retain prior versions for restore.
- Centralise Indonesian UI strings. Do not use em dashes or text arrows in Indonesian UI copy, headings, or descriptions.
- Use one standard icon library, Lucide, only for functional icons paired with text labels. Do not create or use custom-drawn or AI-generated SVG icons or illustrations.
- Avoid decorative rules, divider ornaments, text arrows, gradient blobs, and generic template decoration. Prefer whitespace, typography, and real photography.
- Rich text is Tiptap JSON, never trusted HTML. Follow `docs/SECURITY.md` before reading, rendering, or changing content.

## Workflow

1. Plan the requested work and identify affected surfaces.
2. Implement the smallest complete change. Ask before adding dependencies or relaxing a security/test requirement.
3. Verify the exact behavior, including the 360px touch experience for UI changes.
4. Update `docs/PROGRESS.md` with completed work, validation, and remaining work.
5. Summarise results and stop for review. Do not claim unrun checks passed.

## Detailed guidance

- File-specific instructions add narrow domain rules; do not copy or restate these global requirements there.
- Product scope and acceptance criteria: `docs/PRD.md`
- Routes, schema, caching, and hosting boundary: `docs/ARCHITECTURE.md`
- Threat model and access rules: `docs/SECURITY.md`
- Tokens, themes, components, accessibility, and copy rules: `docs/DESIGN.md`
- Fixed decisions and current state: `docs/DECISIONS.md` and `docs/PROGRESS.md`
