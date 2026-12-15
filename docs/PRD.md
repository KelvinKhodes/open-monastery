# Product Requirements

## Purpose

OpenMonastery is an MIT-licensed, mobile-first website that a Buddhist monastery can operate without a developer for routine publishing. It provides accurate, accessible public information and a small, secure admin area. Each organisation deploys its own fork and Supabase project; this is not a multi-tenant SaaS.

The pilot is Manggala Utama. The Manggala theme is the default. Launch interface text is Indonesian, including navigation, labels, validation, and empty states. UI strings must be centralised for later internationalisation. Code, comments, documentation, and architecture use English.

## Personas

### First-time visitor

Has little context about the vihara and may arrive through a search result or shared link. Needs to quickly understand who the monastery is, what it offers, where it is, and how to attend.

### Congregation member, including older adults

Visits regularly, often on a phone. Needs current schedules, address, events, announcements, and donation instructions that are readable, predictable, and easy to tap.

### Youth participant

Uses a phone and wants to discover programs, events, articles, and volunteer opportunities. Volunteer sign-up is an external Google Form with clearly displayed opening and closing dates.

### Google visitor

Arrives on a specific page from a search result, sometimes with a slow connection or a small screen. Needs a fast, understandable page with a descriptive title, useful snippet, clear next step, and no interaction that depends on hover.

## Public information architecture

Main navigation, in order: Home, Programs, Events, Articles, Gallery, About. Donation is a visually distinct header button. News, FAQ, and Contact are in the footer. The header and footer remain usable by touch on narrow screens.

Public routes:

- `/`: home.
- `/tentang`: About.
- `/program`: Programs.
- `/acara`: Events and event detail pages.
- `/berita` and `/berita/[slug]`: News list and detail.
- `/artikel` and `/artikel/[slug]`: Article list and detail.
- `/galeri`: Gallery.
- `/donasi`: Donation information.
- `/faq`: frequently asked questions.
- `/kontak`: contact information, schedule, and address. This is informational only, not a submission form.
- `/dhamma`: current daily Dhamma quote, also presented on Home.

News and Articles are separate public collections and admin menus backed by one `posts` table distinguished by `type`.

## Homepage content order

1. Hero
2. Schedule and address strip
3. Upcoming Events
4. Programs
5. Daily Dhamma quote
6. About
7. Articles
8. Gallery
9. Volunteer call to action

Do not silently reorder these sections. On small screens, retain the order and make the schedule and address easy to find without forcing a wide layout.

## User stories

### Visitors

- As a first-time visitor, I can identify the monastery and find its address and regular schedule from Home.
- As a congregation member, I can find current programs and upcoming events without an account.
- As an older visitor, I can read body copy comfortably, enlarge it, and operate navigation and actions by touch.
- As a youth participant, I can see whether volunteering is open and follow the event's Google Form link.
- As a reader, I can browse News and Articles independently and open a stable detail URL.
- As a donor, I can see the published bank transfer or QRIS instructions without entering payment details on the site.
- As a visitor, I can read the daily Dhamma quote and see its source, translator, and license information.
- As a visitor, I can find contact information, but cannot submit a message or create an account.

### Editors

- As an editor, I can create, edit, publish, unpublish, restore, and move supported content to Trash without an approval queue.
- As an editor, I can manage News and Articles in distinct menus while they remain `posts` with a type.
- As an editor, I can publish Events with a volunteer form URL and opening and closing times.
- As an editor, I can manage Programs, Gallery, Schedules, Announcements, About content, FAQ, and Quotes.
- As an editor, I can restore a prior content version and recover a trashed item within 30 days.

### Owners

- As an owner, I can do all editor tasks and manage staff access and site settings.
- As an owner, I alone can change donation information.
- As an owner, I can invite or disable staff and assign owner or editor roles. There is no public signup.

## Admin scope

Admin CRUD menus: News, Articles, Events, Programs, Gallery, Schedules, Announcements, About page, FAQ, Quotes, Donation information, Site settings, and Users. Editors publish directly. Owners manage Users, Site settings, and Donation information. All staff accounts require TOTP MFA.

Trash retains deleted content for 30 days and supports restore before permanent deletion. Content version history supports restoring a previous version. The admin interface must be usable by touch and must not require hover, a precise pointer, or a wide desktop table.

Phase 5 content routes are `/admin/posts`, `/admin/events`, `/admin/programs`, `/admin/about`, `/admin/schedules`, `/admin/announcements`, `/admin/faqs`, and `/admin/quotes`. Editors and owners must have an active profile and an `aal2` session. Long-form editing submits allowlisted HTML that is converted server-side to validated Tiptap JSON before any database write; raw HTML is never stored.

Phase 6 media and gallery routes are `/admin/media`, `/admin/gallery`, and `/admin/gallery/[id]`. The media library accepts JPEG, PNG, and WebP files up to 10 MiB, processes images in the browser to a maximum 1600px edge, and requires explicit confirmation before an image is stored in the publicly readable `public-images` bucket. Donation images use the private `private-donations` bucket and may only be uploaded and managed by owners; a published donation QR may be read through a short-lived signed URL. Media records require alternative text and cannot be deleted while referenced. Gallery albums and photos support ordering, publication, Trash, and restore.

Phase 7 owner-only routes are `/admin/donations`, `/admin/settings`, `/admin/users`, and `/admin/audit`. Each loader and mutation verifies an active owner profile and `aal2` assurance on the server. Donation methods support bank transfer and QRIS details, private QR image selection, publication, ordering, Trash, and 30-day restore. Site settings are a singleton editor for public identity, contact channels, map URLs, social links, theme preset, timezone, and SEO metadata. Owners can invite staff, update roles and active status, and reset another staff member's TOTP factors. Owners cannot change their own role or active status or deactivate/demote the last active owner. The audit viewer is read-only and filters tracked changes by table, action, actor, and date.

## Functional requirements and acceptance criteria

### Public experience

- Every public route above is reachable without an account and has Indonesian UI text.
- Home sections appear in the specified order. Schedule, address, and next event information remain legible on a 360px viewport.
- Programs, events, news, articles, gallery, FAQ, About, donation, contact, and Dhamma quote content is sourced from the documented public records. Draft, trashed, and unpublished content is never exposed.
- News and Articles use one content model, with the correct collection and detail paths based on type.
- Volunteer links are HTTPS Google Forms links. The public action is available only within the configured open/close window; event content remains available outside that window. Invalid or incomplete dates cannot be published with a volunteer link.
- Donation pages display published bank or QRIS details only. No card collection, transaction, or payment-processing flow exists.
- Contact has published address, schedule, phone/email or other approved contact channels; there is no contact submission form.
- Dhamma quote display includes source and translator. v1.0 uses Bhikkhu Sujato's English Dhammapada translation under CC0. No unreviewed Indonesian translation is presented as canonical.
- Every public page has a unique, descriptive title and summary, semantic headings, a canonical URL, and social/search metadata where applicable.

### Admin and security

- Unauthenticated users cannot access admin content or operations. There is no public registration path.
- Staff sign-in requires TOTP MFA. Editors can publish directly. No approval or review queue blocks publishing.
- Authorization is enforced server-side and by database RLS, not only by hiding UI controls.
- Editor access cannot manage users, global settings, or donation information. Only owners can perform those operations.
- Every exposed database table has RLS. Anonymous read access is limited to published, non-trashed public content and explicitly public settings.
- A trashed item can be restored for 30 days. Authorized staff can restore a prior version. Expired trash is purged according to the retention policy.
- Uploads are constrained by type, size, ownership, and path. Public assets have meaningful alt text unless explicitly decorative.
- Editors and owners can select or upload general images for About, posts, events, programs, and gallery items. Gallery albums can select a cover image and manage multiple photos with captions and display order.
- Donation media uploads and management are owner-only. Publicly readable general images are clearly identified and require confirmation before upload.
- Owner-only actions re-check the protected profile and `aal2` assurance before each mutation. Staff deactivation, TOTP reset, donation account edits, and Trash actions require an explicit confirmation.
- The audit viewer displays append-only `audit_logs` data with escaped JSON before/after payloads. Application routes cannot create, edit, or delete audit entries.

### Mobile, accessibility, and usability

- Design and test at 360 CSS pixels before desktop. At that width, no screen has horizontal page scrolling or clipped essential content.
- Every public and admin action is available by touch, with at least 48 by 48 CSS pixel targets where practical and no hover-only behavior.
- Body text is at least 17px. Text can be resized to 200% without loss of content or function.
- Color contrast meets WCAG 2.2 AA. Keyboard focus is visible; forms have labels and understandable errors; content has a logical reading and heading order.
- Admin lists adapt to narrow viewports rather than requiring users to scroll a wide table sideways.
- Status, validation, and action feedback is conveyed with text and not color alone.

### Performance and reliability

- Schedule and timed-announcement data is revalidated at least every 60 seconds and at the next time boundary that changes visibility.
- Admin responses are never served from a shared public cache.
- Core public text remains readable when optional imagery or third-party Google Forms are unavailable.

## Design and copy constraints

Use the Manggala preset by default. Use one standard icon library, Lucide, only for functional icons paired with text labels. Do not use custom-drawn or AI-generated SVG icons or illustrations. Avoid decorative rules, divider ornaments, arrows, gradient blobs, and generic template decoration. Prefer whitespace, readable typography, and real photography.

Do not use em dashes or text arrows in Indonesian UI copy, headings, or descriptions. Use standard punctuation naturally.

## Out of scope

- Payments or payment processing.
- Visitor accounts, public signup, or comments.
- Contact form submissions.
- Page builder or user-authored custom HTML/JavaScript.
- Volunteer roster, applicant management, or volunteer PII in v1.0. Events expose an external Google Form only. Keep the event ID stable for a future `volunteers.event_id` foreign key in v1.1.
- Indonesian Dhammapada translation before editorial review.
- Multi-tenant hosting within one deployment.
