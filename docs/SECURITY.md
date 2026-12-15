# Security

## Security objectives

Protect staff accounts and private drafts, prevent unauthorized publication or configuration changes, limit the impact of compromised content, and expose only intentionally published public information. Security controls are enforced on the server and in Postgres RLS; UI visibility is not an access control.

## Threat model

### Assets

- Staff credentials, active sessions, MFA state, and owner/editor assignments.
- Drafts, Trash, revision history, internal media previews, and unpublished announcements.
- Public content integrity and site settings.
- Donation instructions before an owner publishes them.
- Supabase secret keys and trusted server environment.

### Threats and controls

| Threat | Required controls |
|---|---|
| Anonymous access to staff operations | No public signup; invite-only staff; server authorization; MFA; RLS; no shared caching of admin responses. |
| Stolen password or session | TOTP MFA required for staff; require an MFA-assured session for admin reads and writes; short-lived sessions where supported; provide owner-controlled deactivation and session revocation. |
| Role escalation | Roles come from protected `profiles`, never user-editable auth metadata or request fields. Owner-only role changes; prevent removal or deactivation of the last active owner. |
| Draft, Trash, revision, or media leakage | RLS excludes drafts and trashed rows from anonymous database reads. `content_revisions` and audit logs are staff-restricted. Donation media is kept in private Storage; public general-media uploads require explicit confirmation and are intentionally readable by anyone with the URL. |
| Stored XSS or malicious links | Treat Tiptap JSON as untrusted; allowlist nodes, attributes, and URL schemes; never render arbitrary HTML or executable embeds. |
| Malicious or oversized upload | Strict JPEG/PNG/WebP signature and MIME checks, 10 MiB size and 1600px edge limits, generated paths, server-side role routing, explicit public-image confirmation, and rejection of SVG and active formats. |
| Unauthorized donation changes | Donation method reads are limited to published entries; only owners can create, edit, publish, restore, or delete donation data. |
| Secret key exposure or RLS bypass | Publishable key in browser and ordinary data operations; secret key only in trusted server code for narrowly scoped elevated tasks. Authorize and validate each elevated operation explicitly because secret-key clients can bypass RLS. Never use legacy `anon` or `service_role` keys. Do not log environment values. |
| Stale public content after an edit | Invalidate dependent pages on changes. Use short caching for schedules and timed announcements; evaluate their active window on each request. |
| Forged or open redirect links | Validate external links at write and render time. Permit HTTPS only for external links; volunteer URLs must use `forms.gle` or `docs.google.com/forms`. |
| Browser-side content injection or framing | Apply a nonce-based Content Security Policy, deny framing, disable content sniffing, set a strict referrer policy, and restrict unused browser capabilities. Extend Supabase resource origins only from the validated configured Supabase URL. |

## Identity, roles, and MFA

- Supabase Auth identities are invite-only. Disable public signup at the Auth configuration level and do not implement a signup route.
- Every staff identity must enroll in TOTP MFA. Require an MFA-assured (`aal2`) session for all admin operations and staff data reads. Verify the supported assurance and session APIs against the installed Supabase version and its current documentation before implementation.
- Store application role and `is_active` in `profiles`; do not trust user-editable JWT metadata for authorization. Re-check the active profile and role on protected operations.
- Never allow a user to grant themselves a role, reactivate their own account, or disable the last active owner. Owner role management is performed through trusted server operations and audited.
- `/admin/donations`, `/admin/settings`, `/admin/users`, and `/admin/audit` independently verify the current user, `aal2`, active profile, and `owner` role in every server loader and form action. Mutations re-read the profile before execution; RLS and database triggers remain authoritative.
- Deactivating a profile makes future application and RLS requests fail immediately; the next protected admin request signs out that session. The last-owner guard serializes role and active-state changes with a transaction advisory lock so concurrent updates cannot remove the final active owner.
- The server-only Supabase admin client uses `SUPABASE_SECRET_KEY` only for staff invitations, rollback of a failed invitation, and TOTP factor resets. Profile role and active-state writes use the owner session client under RLS. TOTP reset is limited to another existing staff profile and deletes only its TOTP factors.
- Staff invitations use an invite callback that exchanges an Auth code or invite token hash on the server where available; the browser client handles Auth redirect fragments. The invited staff member sets a password and then enrolls TOTP before reaching protected admin routes.
- Editors publish directly. No approval workflow exists. Owners have all editor capabilities plus Users, Site settings, and Donation management.

## Role permission matrix

`Public read` means anonymous access to currently published, non-trashed rows or safe public fields only.

| Resource | Anonymous | Editor | Owner |
|---|---|---|---|
| Published public content | Read published rows only | Read and manage content | Read and manage content |
| Drafts and Trash | Deny | Read, edit, restore, and trash content they are allowed to manage | Read, edit, restore, and trash all content |
| `posts`, Events, Programs, Gallery, Schedules, Announcements, About, FAQ, Quotes | Public read only where published | CRUD and direct publish; restore prior versions | CRUD, direct publish, restore prior versions |
| Gallery albums and items | Read published albums and items only | CRUD and direct publish; restore prior versions | CRUD, direct publish, restore prior versions |
| Donation methods | Read published methods only | Read published methods; no writes or restore | CRUD, publish, restore, and trash |
| Site settings | Read safe public settings | Read safe public settings; no writes | Read and update |
| Staff profiles and user administration | Deny | Read own profile only; no role or user management | Read staff list, invite, change role, deactivate, and reactivate subject to last-owner protection |
| `content_revisions` | Deny | Read and restore revisions for editor-manageable content | Read and restore all supported content revisions |
| `media` metadata | Read only metadata referenced by published content | Read and manage general media; published donation QR metadata only | Read and manage all media |
| `private-donations` Storage objects | Read only a published donation QR through a signed URL | Same limited published-QR read; no writes or management | Upload, read, and manage donation media |
| `public-images` Storage objects | Public read by URL | Public read; staff-only upload and deletion of unreferenced media | Public read; staff-only upload and deletion of unreferenced media |
| `redirects` | Read public path mappings | Read; mappings are trigger-maintained | Read; mappings are trigger-maintained |
| `audit_logs` | Deny | Deny | Read only |
| Auth identity and MFA factors | Deny | Manage own sign-in and TOTP factor through Auth | Manage own sign-in and TOTP factor through Auth; administer staff through trusted flows |

## Row-level security rules by table

Enable RLS on every application table and on relevant `storage.objects` rows. Define explicit policies for each operation; do not rely on default grants or a hidden admin interface.

| Table | Anonymous policy | Authenticated policy |
|---|---|---|
| `profiles` | No access | A staff member can read their own profile. Owners can read and manage staff profiles. Editors cannot list users or change roles/active state. |
| `site_settings` | Select the singleton public settings row only | Staff can read it. Only owners can insert/update; prevent delete of the singleton. |
| `about_page` | Select only when published | Editors and owners can read and update; prevent delete of the singleton. |
| `posts` | Select only `status = 'published'` and `deleted_at IS NULL` | Editors and owners can read, insert, update, publish, and soft-delete. |
| `events` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `programs` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `gallery_albums` | Select only published and non-trashed albums | Editors and owners can read, insert, update, publish, and soft-delete. |
| `gallery_items` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `media` | Select metadata only when the image is referenced by published, non-trashed public content or a published donation QR | Active staff can read general media. Only owners can read unpublished donation media or change donation records. Editors can manage general media. |
| `schedules` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `announcements` | Select only published, non-trashed rows within `[starts_at, ends_at)` | Editors and owners can read, insert, update, publish, and soft-delete. |
| `faqs` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `dhamma_quotes` | Select only published and non-trashed rows matching the displayed date | Editors and owners can read, insert, update, publish, and soft-delete. |
| `donation_methods` | Select only published and non-trashed rows | Only owners can read all rows and perform writes, publish, restore, or soft-delete. |
| `content_revisions` | No access | Staff can read revisions only for records they may manage. Editors cannot read or restore `site_settings` or `donation_methods`. Restores use the same permission as editing the target. |
| `redirects` | Select public redirect paths | Staff can read. Inserts and destination updates are performed only by slug-change triggers; no direct application writes. |
| `audit_logs` | No access | Owners may select rows. No application role may insert, update, or delete; database triggers are the sole writers. |

`audit_logs` is append-only. Triggers on `profiles`, `donation_methods`, and `site_settings` write the actor, operation, target, and allowlisted before/after fields in the same transaction. The trigger function must use a fixed safe search path, reject missing actor identity for tracked staff changes, and be the only function granted insert access. No application path may update or delete an audit record.

The public settings allowlist includes the WhatsApp number and optional Google Maps embed URL. Validate `map_embed_url` as an HTTPS `www.google.com/maps/embed` URL in the database, server action, and public-data renderer, and restrict `frame-src` to that map origin/path. Do not accept custom embed HTML or arbitrary iframe sources.

Policy helpers, if used, must be narrowly scoped, avoid recursive profile-policy evaluation, use a fixed safe search path when security-definer behavior is necessary, and have execution grants revoked from public roles. The helper must derive role from the protected profile and verify active status and MFA assurance. Review all grants and policies together; an RLS policy does not itself revoke an overly broad table grant.

## Upload rules

Phase 6 uses a public `public-images` bucket for general content and gallery uploads. It is readable by anyone with an object URL before publication, so staff must explicitly confirm public exposure during upload and must not put confidential images there. The owner-only `private-donations` bucket stores donation images. Visitors may read only a published donation QR through a short-lived signed URL; editors cannot upload or manage donation images. Existing `site-media-private` and `site-media-public` buckets remain supported for previously stored assets.

- Existing `site-media-private` objects remain private and require staff authorization for previews.
- Existing `site-media-public` objects remain public for compatibility. Public objects are accessible by URL independently of database RLS; never put confidential images in a public bucket.
- Enforce Storage RLS on all buckets. Active, MFA-assured editors and owners may upload general images; only owners may write donation assets. Anonymous clients cannot upload, replace, or delete. A public image object may only be deleted after its metadata row has no references and is removed.
- Allow only `image/jpeg`, `image/png`, and `image/webp`. Reject AVIF, SVG, HTML, scripts, archives, documents, and ambiguous or active formats.
- Enforce the 10 MiB compressed size limit and 1600px longest edge. The browser decodes and resizes, attempts WebP encoding, and falls back to an allowed JPEG or PNG encoding when needed. The server independently verifies file signature against the claimed MIME type and checks encoded dimensions; never trust the extension or client MIME claim alone.
- Generate opaque object names; never use the submitted filename as a storage path. Store the exact bucket/path, verified MIME, byte size, width, height, non-empty `alt_text`, optional caption, and `uploaded_by` in `media`.
- Enforce non-empty, meaningful `alt_text` centrally in the `media` record and reference that record from About, posts, events, programs, gallery albums and items, the site logo, and QRIS donation methods.
- Media deletion checks references across content before removing the metadata row, with database foreign keys as a final guard. Delete the Storage object only after the row is safely removed; report storage cleanup errors explicitly.

## Rich text and link rendering

- Store editor output as Tiptap JSON. JSON is untrusted input even when it came from the admin UI.
- The admin editor submits HTML from its contenteditable surface. On every form submission, tokenize and convert it server-side using the same node, mark, attribute, and URL allowlist before writing JSON; discard script/style/embed elements and unsafe attributes. Never write submitted HTML to the database.
- Validate the document against an explicit schema and size limit before saving and again before rendering. Allow only text, paragraphs, headings, lists, list items, blockquotes, emphasis, hard breaks, and links needed by content. Do not permit raw HTML, scripts, styles, iframes, arbitrary attributes, custom code, or embedded SVG.
- Render supported JSON nodes as framework components or escaped text. Never use raw HTML injection as a shortcut.
- Link URLs allow only approved `https:` and `mailto:` schemes. Reject `javascript:`, `data:`, protocol-relative URLs, control characters, and unsafe redirects. External links must be clearly identified and opened safely.
- Uploaded images are referenced through validated `media` records and their controlled public object URLs; do not accept arbitrary image URLs inside rich text.
- Limit document depth and serialized size to prevent abusive payloads. Invalid documents fail explicitly and are not rendered as success-shaped empty content.

## Operational requirements

- Keep secrets out of browser bundles, logs, screenshots, public responses, and source control.
- Validate and authorize input on server boundaries; use parameterized database operations.
- Keep operational logs free of passwords, MFA secrets, full tokens, and unnecessary personal data. Use `audit_logs` triggers for database changes to roles, donation information, and site settings.
- Public read-only responses use a short cache lifetime; every `/admin` response is `no-store`. The dynamic sitemap contains only known public routes and explicitly filtered published records, and `robots.txt` disallows admin routes.
- Review RLS and Storage policies for anonymous, editor, and owner access in tests. Never disable RLS, weaken a policy, or skip a failing test to get a green result. Stop and ask for guidance instead.
- Before using a security-sensitive library API, inspect the installed version and read its current documentation. Ask before adding a dependency.
