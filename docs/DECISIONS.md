# Decisions

This log separates fixed product decisions from architectural proposals. Fixed decisions are requirements for v1.0. Proposed schema and implementation details are documented contracts for review before application code or migrations are created.

## Fixed for v1.0

| Topic | Decision |
|---|---|
| License and deployment model | MIT. OpenMonastery is forked and deployed independently by each organisation; the pilot is Manggala Utama. |
| Stack | SvelteKit 3, Svelte 5 runes, strict TypeScript, Tailwind CSS v4, Supabase Postgres/Auth/Storage, Tiptap JSON, Vercel launch hosting with Cloudflare portability. |
| UI language | Indonesian only at launch, with strings centralised for later i18n. Code, comments, documentation, and architecture use English. |
| Theme | Manggala is the pilot default. Manggala fixed tokens are background `#F8FBFD`, text `#14283D`, primary `#14618F`, gold `#8A6A32`, sky `#76C6F2`, and lotus pink `#EE9CA2`. Sky and lotus are fills/decorative accents only. |
| Dhammapada | v1.0 uses Bhikkhu Sujato's English translation under CC0. Add an Indonesian translation only after review. |
| Public scope | Home, About, Programs, Events, News, Articles, Gallery, Donation, FAQ, Contact, and the Dhamma quote. Contact is informational, not a form. |
| Public navigation | Main navigation: Home, Programs, Events, Articles, Gallery, About. Donation is a header button. News, FAQ, and Contact are in the footer. |
| Home order | Hero, schedule/address strip, Upcoming Events, Programs, Daily Dhamma quote, About, Articles, Gallery, Volunteer CTA. |
| Admin scope | CRUD for News, Articles, Events, Programs, Gallery, Schedules, Announcements, About, FAQ, Quotes, Donation information, Site settings, and Users. |
| Publishing model | News and Articles share one `posts` table with a `type` column, distinct admin menus, and `/berita` and `/artikel` public URLs. Editors publish directly; no approval workflow. |
| Volunteer | Event fields link to Google Forms and hold open/close dates. No volunteer management in MVP. Keep the event identity ready for a future `volunteers` foreign key. |
| Staff | Roles are owner and editor. No public signup. All staff require TOTP MFA. Trash and restore are available for 30 days, and prior versions can be restored. |
| Donation | Display bank transfer and QRIS information only. No payment processing. Donation management is owner-only. |
| Non-goals | Payments, visitor accounts, comments, contact form, page builder, and custom HTML/JavaScript fields. |
| Responsive quality | Every public and admin screen must be comfortable on a phone and good on desktop. Design and test at 360px first; no horizontal page scroll or hover-only actions. |
| Design/copy constraints | One standard icon library, Lucide, for functional icons with text labels. No custom-drawn or AI-generated SVG icons or illustrations, decorative template ornaments, em dashes, or text arrows in Indonesian UI copy. |

## Architecture proposals for implementation review

| Topic | Proposal | Status |
|---|---|---|
| Independent deployment | One monastery per deployment and Supabase project; no shared multi-tenant database. | Proposed in docs |
| Public routes | Use Indonesian paths and a `/dhamma` route for a shareable daily quote; show the same quote on Home. | Proposed in docs |
| Singleton pages/settings | Represent About and Site settings as single-row tables with a constrained boolean key. | Proposed in docs |
| Content history | Capture pre-change snapshots in `content_revisions`; use soft deletion and a 30-day Trash retention window. | Proposed in docs |
| Event extension | Keep `events.id` as a stable UUID. A future v1.1 volunteer record can reference it with `event_id`; do not store applicant records in v1.0. | Proposed in docs |
| Media privacy | Keep Storage private. Serve public images through a server route that verifies a published record reference. | Proposed in docs |
| Timed content | Revalidate schedules and announcements within 30 seconds and account for the next visibility boundary. | Proposed in docs |
| Package scripts | Document expected standard npm commands: `npm run dev`, `npm run check`, `npm run test`, and `npm run build`. They are not executable until a future scaffold defines them. | Fixed command preference; scripts pending scaffold |

Before creating application code or migrations, confirm proposed schema details against the actual Supabase and library versions, read current documentation, and review the RLS/storage implementation. Do not treat this documentation as permission to relax any security rule.
