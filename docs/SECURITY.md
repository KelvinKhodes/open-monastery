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
| Draft, Trash, revision, or media leakage | RLS excludes drafts and trashed rows from anonymous database reads. `content_revisions` and audit logs are staff-restricted. Unpublished media remains in private Storage; public-bucket objects are only approved processed images and are intentionally readable by anyone with the URL. |
| Stored XSS or malicious links | Treat Tiptap JSON as untrusted; allowlist nodes, attributes, and URL schemes; never render arbitrary HTML or executable embeds. |
| Malicious or oversized upload | Private staging bucket; staff-only Storage write policies; decode and verify content; strict JPEG/PNG/WebP MIME, 10 MiB size, and pixel limits; generated paths; reject SVG and active formats. |
| Unauthorized donation changes | Donation method reads are limited to published entries; only owners can create, edit, publish, restore, or delete donation data. |
| Secret key exposure or RLS bypass | Publishable key in browser and ordinary data operations; secret key only in trusted server code for narrowly scoped elevated tasks. Authorize and validate each elevated operation explicitly because secret-key clients can bypass RLS. Never use legacy `anon` or `service_role` keys. Do not log environment values. |
| Stale public content after an edit | Invalidate dependent pages on changes. Use short caching for schedules and timed announcements; evaluate their active window on each request. |
| Forged or open redirect links | Validate external links at write and render time. Permit HTTPS only for external links; volunteer URLs must use `forms.gle` or `docs.google.com/forms`. |

## Identity, roles, and MFA

- Supabase Auth identities are invite-only. Disable public signup at the Auth configuration level and do not implement a signup route.
- Every staff identity must enroll in TOTP MFA. Require an MFA-assured (`aal2`) session for all admin operations and staff data reads. Verify the supported assurance and session APIs against the installed Supabase version and its current documentation before implementation.
- Store application role and `is_active` in `profiles`; do not trust user-editable JWT metadata for authorization. Re-check the active profile and role on protected operations.
- Never allow a user to grant themselves a role, reactivate their own account, or disable the last active owner. Owner role management is performed through trusted server operations and audited.
- Deactivating a profile also revokes active sessions where supported. RLS must deny future requests immediately when `is_active` is false.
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
| `media` metadata | Read only metadata for public media referenced by published content | Read; upload and manage media for editor-manageable content | Read and manage all media |
| Private Storage objects | Deny | Upload/read/replace media for editor-manageable content | Upload/read/replace all site media |
| Public Storage objects | Public read by URL | Public read; staff-only write operations | Public read; staff-only write operations |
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
| `media` | Select metadata only when the image is in `site-media-public` and referenced by a published, non-trashed record | Active staff can read. Editors can manage media for editor-manageable content; owners can manage all media. Donation media writes require owner role. |
| `schedules` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `announcements` | Select only published, non-trashed rows within `[starts_at, ends_at)` | Editors and owners can read, insert, update, publish, and soft-delete. |
| `faqs` | Select only published and non-trashed rows | Editors and owners can read, insert, update, publish, and soft-delete. |
| `dhamma_quotes` | Select only published and non-trashed rows matching the displayed date | Editors and owners can read, insert, update, publish, and soft-delete. |
| `donation_methods` | Select only published and non-trashed rows | Only owners can read all rows and perform writes, publish, restore, or soft-delete. |
| `content_revisions` | No access | Staff can read revisions only for records they may manage. Editors cannot read or restore `site_settings` or `donation_methods`. Restores use the same permission as editing the target. |
| `redirects` | Select public redirect paths | Staff can read. Inserts and destination updates are performed only by slug-change triggers; no direct application writes. |
| `audit_logs` | No access | Owners may select rows. No application role may insert, update, or delete; database triggers are the sole writers. |

`audit_logs` is append-only. Triggers on `profiles`, `donation_methods`, and `site_settings` write the actor, operation, target, and allowlisted before/after fields in the same transaction. The trigger function must use a fixed safe search path, reject missing actor identity for tracked staff changes, and be the only function granted insert access. No application path may update or delete an audit record.

Policy helpers, if used, must be narrowly scoped, avoid recursive profile-policy evaluation, use a fixed safe search path when security-definer behavior is necessary, and have execution grants revoked from public roles. The helper must derive role from the protected profile and verify active status and MFA assurance. Review all grants and policies together; an RLS policy does not itself revoke an overly broad table grant.

## Upload rules

- Use a private `site-media-private` bucket for uploads attached to drafts or not yet approved for public use. Never grant anonymous reads or writes to this bucket. Staff previews require authenticated staff authorization.
- Use a public `site-media-public` Storage bucket for processed images approved for published public content. Public reads by object URL are intentional for zero-overhead CDN delivery; Storage RLS does not protect downloads from a public bucket. Never put confidential, draft-only, or unpublished-only assets in it.
- Enforce Storage RLS write policies on both buckets: only active, MFA-assured staff can upload or replace; delete operations require appropriate staff role; donation media operations are owner-only. Anonymous clients must not upload, replace, or delete objects.
- Allow only `image/jpeg`, `image/png`, and `image/webp`. Reject AVIF, SVG, HTML, scripts, archives, documents, and ambiguous or active formats.
- Maximum compressed image size is 10 MiB. Decode and inspect the actual file, not just its extension or client MIME claim. Limit decoded dimensions to a maximum of 40 million pixels. Re-encode processed public images to an allowed format and strip EXIF metadata when supported.
- Generate opaque object names; never use the submitted filename as a storage path. Store the exact bucket/path, verified MIME, byte size, width, height, non-empty `alt_text`, and `uploaded_by` in `media`.
- Enforce non-empty, meaningful `alt_text` centrally in the `media` record and reference that record from About, posts, events, programs, gallery items, the site logo, and QRIS donation methods.
- Only promote an image to the public bucket as part of publishing content that references it. A public object can remain reachable if content is later unpublished, so only promote images approved to remain public.
- On replacement or permanent Trash purge, clean up unreferenced objects through a trusted operation after checking content and revision references. Never delete an object still used by another record.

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
- Review RLS and Storage policies for anonymous, editor, and owner access in tests. Never disable RLS, weaken a policy, or skip a failing test to get a green result. Stop and ask for guidance instead.
- Before using a security-sensitive library API, inspect the installed version and read its current documentation. Ask before adding a dependency.
