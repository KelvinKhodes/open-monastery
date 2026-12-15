# Architecture

## System overview

Each fork is one monastery deployment with its own Supabase project and site data. The pilot deployment is Manggala Utama. The application uses SvelteKit 3, Svelte 5 runes, strict TypeScript, Tailwind CSS v4, Supabase Postgres/Auth/Storage, and Tiptap JSON. Vercel is the launch host. Keep runtime-specific code behind a narrow hosting adapter so Cloudflare remains a viable alternative.

The browser receives only public content and the Supabase publishable key. Normal public and authenticated data operations use the publishable key, with the authenticated user's session attached where available, so database RLS is applied. Use the Supabase secret key only for narrowly scoped trusted operations that require elevated access, from a trusted environment. Secret-key operations must perform explicit server authorization and validation because elevated credentials can bypass RLS. Use neither legacy `anon` nor `service_role` keys. Environment values are declared and validated centrally in `src/env.ts`.

The route loaders and server actions are the application boundary: they validate input, call database operations, apply authorization, and return shaped data. Database RLS remains authoritative even when a server action also checks permissions.

## Route map

### Public

| Route | Responsibility |
|---|---|
| `/` | Hero, schedule/address strip, upcoming events, programs, daily Dhamma quote, About, Articles, Gallery, volunteer CTA, in the specified order. |
| `/tentang` | Published About page. |
| `/program` and `/program/[slug]` | Published Programs and details. |
| `/kegiatan` and `/kegiatan/[slug]` | Published Events and details, with the volunteer link shown only during its configured window. The legacy `/acara` paths redirect to `/kegiatan`. |
| `/berita` and `/berita/[slug]` | News from `posts` where `type = 'news'`. |
| `/artikel` and `/artikel/[slug]` | Articles from `posts` where `type = 'article'`. |
| `/galeri` and `/galeri/[album-slug]` | Published gallery albums and their published items. |
| `/donasi` | Published donation methods. |
| `/faq` | Published FAQ entries. |
| `/kontak` | Address and contact channels, plus the published schedule. No form submission. |
| `/dhamma` | Current daily Dhamma quote, also rendered on Home. |

### Admin and authentication

| Route | Responsibility |
|---|---|
| `/admin/login` | Staff sign-in and TOTP MFA challenge. No public registration. |
| `/admin` | Staff dashboard. |
| `/admin/posts` | News and Articles over the shared `posts` table, with type and status filters. |
| `/admin/events`, `/admin/programs` | Event and Program CRUD with publishing and SEO metadata. |
| `/admin/media` | Staff media library, upload processing, metadata editing, usage checks, and safe deletion. Donation media uploads are owner-only. |
| `/admin/gallery` | Gallery album listing, creation, publication, Trash, and restore. |
| `/admin/gallery/[id]` | Album editing and multi-photo management, including captions, order, publication, Trash, and restore. |
| `/admin/about` | Singleton About page editor. |
| `/admin/schedules`, `/admin/announcements`, `/admin/faqs`, `/admin/quotes` | Schedule, timed announcement, FAQ, and Dhamma quote CRUD. |
| `/admin/{posts,events,programs,schedules,announcements,faqs,quotes}/new` | Create content; records are edited at the matching route with their ID. |
| `/admin/donations` | Owner-only donation-method CRUD, publication, Trash, restore, and private QRIS media selection. |
| `/admin/settings` | Owner-only singleton site settings editor. |
| `/admin/users` | Owner-only staff invitation, role and active-state management, and TOTP reset. |
| `/admin/audit` | Owner-only read-only audit log filters and payload inspection. |

Admin route layouts must authorize every request server-side. Owner-only loaders and actions also re-fetch the active profile and `aal2` assurance before reads or mutations; the UI can hide unavailable actions for clarity, but that is not an authorization control. Trusted Auth administration uses a server-only client with `SUPABASE_SECRET_KEY` only for staff invitations, invitation rollback, and TOTP factor resets. Database mutations use the owner's session client and RLS.

Before resolving a public content route that no longer exists, look up its normalized path in `redirects` and return the recorded 301 to its new path.

## Data conventions

- The application-owned tables and all their columns are listed below. `auth.users` and `storage.objects` are Supabase-managed tables: OpenMonastery references Auth identity IDs and configures Storage policies, but does not define or extend those managed table schemas.
- Database timestamps use `timestamptz` in UTC. Display event and schedule times in the IANA timezone from `site_settings.timezone`.
- Generated record IDs are UUIDs unless a table is a singleton with a boolean key.
- Content is UTF-8. Rich text fields store a validated Tiptap JSON document in `jsonb`; plain labels and short messages use `text`.
- `created_at` and `updated_at` are server-maintained. `created_by` and `updated_by` reference staff profiles.
- Publishable public records require `is_published = true` or `status = 'published'` and `deleted_at IS NULL`. Drafts and trash are not publicly readable.
- Soft-deletable content uses `deleted_at`; keep it in Trash for 30 days, allow restore, then permanently purge. Prior content versions are recorded in `content_revisions` for restore.
- Image metadata lives in `media`; content records reference media by UUID instead of duplicating paths, dimensions, or alternative text. Unpublished uploads remain in private Storage; only approved processed images move to the public bucket.
- A database trigger records redirects when a published slug changes and writes append-only audit entries for sensitive mutations.
- This inventory describes the intended v1.0 schema. Every listed column is part of the contract; implementation migrations must preserve its constraints and the policies in `docs/SECURITY.md`.

## Database schema

`NOT NULL` is the default unless a column is marked nullable. Types and defaults are explicit below.

### `profiles`

Staff profile and application role, linked to the Supabase Auth identity.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, foreign key to `auth.users.id` with delete cascade |
| `role` | `text NOT NULL`, check `owner` or `editor` |
| `display_name` | `text NOT NULL` |
| `is_active` | `boolean NOT NULL DEFAULT true` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |

No public profile listing. Auth user creation is invite-only; role and active status are controlled by an owner.

### `site_settings`

Exactly one row, enforced by `id = true`; all values are intended for public display or metadata.

| Column | Type and constraint |
|---|---|
| `id` | `boolean` primary key `DEFAULT true`, check `id = true` |
| `site_name` | `text NOT NULL` |
| `tagline` | `text NOT NULL DEFAULT ''` |
| `logo_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `address` | `text NOT NULL DEFAULT ''` |
| `phone` | `text NULL` |
| `contact_whatsapp` | `text NULL`, phone characters only |
| `contact_email` | `text NULL` |
| `public_map_url` | `text NULL` |
| `map_embed_url` | `text NULL`, HTTPS `www.google.com/maps/embed` URL only |
| `social_links` | `jsonb NOT NULL DEFAULT '[]'`, validated array of labelled public URLs |
| `theme_preset` | `text NOT NULL DEFAULT 'manggala'`, check `manggala`, `teratai`, `bodhi`, or `senja` |
| `timezone` | `text NOT NULL DEFAULT 'Asia/Jakarta'`, validated IANA timezone |
| `locale` | `text NOT NULL DEFAULT 'id-ID'` |
| `seo_title` | `text NOT NULL` |
| `seo_description` | `text NOT NULL` |
| `updated_by` | `uuid NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |

The table must contain no secret or private operational values because anonymous users may read public settings. A map embed is rendered only from the constrained Google Maps embed URL, never from arbitrary HTML or an arbitrary iframe source.

### `about_page`

Exactly one editable About page, enforced by `id = true`.

| Column | Type and constraint |
|---|---|
| `id` | `boolean` primary key `DEFAULT true`, check `id = true` |
| `title` | `text NOT NULL` |
| `lead` | `text NOT NULL DEFAULT ''` |
| `body` | `jsonb NOT NULL`, validated Tiptap document |
| `hero_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `updated_by` | `uuid NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |

### `posts`

Shared News and Articles collection. `type = 'news'` is News; `type = 'article'` is Article.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `type` | `text NOT NULL`, check `news` or `article` |
| `title` | `text NOT NULL` |
| `slug` | `text NOT NULL` |
| `excerpt` | `text NOT NULL` |
| `body` | `jsonb NOT NULL`, validated Tiptap document |
| `cover_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `author_display_name` | `text NULL` |
| `seo_title` | `text NOT NULL DEFAULT ''` |
| `seo_description` | `text NOT NULL DEFAULT ''` |
| `status` | `text NOT NULL DEFAULT 'draft'`, check `draft` or `published` |
| `published_at` | `timestamptz NULL` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

Unique active slugs are scoped by `(type, slug)`; use a partial unique index for rows with `deleted_at IS NULL`.

### `events`

Stable UUID identity is intentional: a future v1.1 `volunteers` table can reference `events.id` using `volunteers.event_id REFERENCES events(id)`. v1.0 stores no volunteer roster or applicant data.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `title` | `text NOT NULL` |
| `slug` | `text NOT NULL UNIQUE` among non-trashed rows |
| `summary` | `text NOT NULL` |
| `body` | `jsonb NOT NULL`, validated Tiptap document |
| `starts_at` | `timestamptz NOT NULL` |
| `ends_at` | `timestamptz NOT NULL`, check later than `starts_at` |
| `venue` | `text NOT NULL` |
| `address` | `text NULL` |
| `cover_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `volunteer_url` | `text NULL`, HTTPS URL on `forms.gle` or `docs.google.com/forms` only |
| `volunteer_open_at` | `timestamptz NULL` |
| `volunteer_close_at` | `timestamptz NULL` |
| `seo_title` | `text NOT NULL DEFAULT ''` |
| `seo_description` | `text NOT NULL DEFAULT ''` |
| `status` | `text NOT NULL DEFAULT 'draft'`, check `draft` or `published` |
| `published_at` | `timestamptz NULL` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

When a volunteer URL is set, both volunteer dates are required and close must be later than open. The public CTA is shown only during that interval. Soft deletion rather than hard deletion preserves the future foreign-key path.

### `programs`

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `title` | `text NOT NULL` |
| `slug` | `text NOT NULL UNIQUE` among non-trashed rows |
| `summary` | `text NOT NULL` |
| `body` | `jsonb NOT NULL`, validated Tiptap document |
| `schedule_label` | `text NULL` |
| `location` | `text NULL` |
| `seo_title` | `text NOT NULL DEFAULT ''` |
| `seo_description` | `text NOT NULL DEFAULT ''` |
| `cover_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `status` | `text NOT NULL DEFAULT 'draft'`, check `draft` or `published` |
| `published_at` | `timestamptz NULL` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `gallery_albums`

Parent collection for gallery items. Public visibility requires both the album and its items to be published and not trashed.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `title` | `text NOT NULL` |
| `slug` | `text NOT NULL UNIQUE` among non-trashed rows |
| `description` | `text NULL` |
| `cover_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `published_at` | `timestamptz NULL` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `gallery_items`

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `album_id` | `uuid NOT NULL`, foreign key to `gallery_albums.id` with delete restrict |
| `title` | `text NOT NULL` |
| `caption` | `text NULL` |
| `media_id` | `uuid NOT NULL`, foreign key to `media.id` with delete restrict |
| `captured_on` | `date NULL` |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `published_at` | `timestamptz NULL` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `media`

Central image record referenced by About, posts, events, programs, gallery items, the site logo, and QRIS donation methods. Dimensions, MIME type, size, and non-empty alternative text are recorded once here and validated before the media can be attached to content.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `storage_bucket` | `text NOT NULL`, check `site-media-private`, `site-media-public`, `public-images`, or `private-donations` |
| `storage_path` | `text NOT NULL UNIQUE`, generated opaque object path |
| `mime_type` | `text NOT NULL`, check `image/jpeg`, `image/png`, or `image/webp` |
| `file_size_bytes` | `integer NOT NULL`, check between 1 and 10,485,760 |
| `width` | `integer NOT NULL`, positive decoded image width |
| `height` | `integer NOT NULL`, positive decoded image height |
| `alt_text` | `text NOT NULL`, check trimmed value is non-empty |
| `caption` | `text NOT NULL DEFAULT ''` |
| `uploaded_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |

The browser processes accepted images to a maximum 1600px longest edge and attempts WebP encoding, falling back to a supported JPEG or PNG encoding. The server independently checks magic bytes, declared MIME type, file size, and image dimensions before inserting this record. General content and gallery uploads are immediately readable by URL from `public-images`, only after an explicit staff confirmation. Donation images use `private-donations`; only owners can upload and manage them. A published QR image is exposed to visitors through a short-lived signed URL. Never store original user-supplied filenames as paths.

### `schedules`

Weekly schedule used on Home and Contact. `day_of_week` follows ISO-8601: Monday `1` through Sunday `7`. Times use the site's configured timezone.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `label` | `text NOT NULL` |
| `category` | `text NOT NULL DEFAULT 'Lainnya'` |
| `details` | `text NULL` |
| `day_of_week` | `smallint NOT NULL`, check 1 through 7 |
| `start_time` | `time NOT NULL` |
| `end_time` | `time NOT NULL`, check later than `start_time` |
| `location` | `text NULL` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `announcements`

Timed public banners. The active interval is start-inclusive and end-exclusive.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `title` | `text NOT NULL` |
| `message` | `text NOT NULL` |
| `severity` | `text NOT NULL DEFAULT 'info'`, check `info`, `warning`, or `urgent` |
| `link_label` | `text NULL` |
| `link_url` | `text NULL`, validated HTTPS URL |
| `starts_at` | `timestamptz NOT NULL` |
| `ends_at` | `timestamptz NOT NULL`, check later than `starts_at` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `faqs`

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `question` | `text NOT NULL` |
| `answer` | `jsonb NOT NULL`, validated Tiptap document |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `dhamma_quotes`

One published quote is assigned to a calendar date. `quote_language` is `en` in v1.0.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `quote_text` | `text NOT NULL` |
| `quote_language` | `text NOT NULL DEFAULT 'en'`, check `en` in v1.0 |
| `source_work` | `text NOT NULL DEFAULT 'Dhammapada'` |
| `source_reference` | `text NOT NULL`, for example chapter and verse |
| `translator` | `text NOT NULL DEFAULT 'Bhikkhu Sujato'` |
| `license_label` | `text NOT NULL DEFAULT 'CC0'` |
| `display_date` | `date NOT NULL UNIQUE` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

The UI remains Indonesian; quote text is English until an Indonesian translation has been reviewed and the language constraint is intentionally migrated.

### `donation_methods`

Published bank transfer or QRIS details only. No payment processing or transaction state is stored.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `method_type` | `text NOT NULL`, check `bank_transfer` or `qris` |
| `label` | `text NOT NULL` |
| `bank_name` | `text NULL`, required for `bank_transfer` |
| `account_name` | `text NULL`, required for `bank_transfer` |
| `account_number` | `text NULL`, required for `bank_transfer` |
| `instructions` | `text NULL` |
| `qr_media_id` | `uuid NULL`, foreign key to `media.id` with delete restrict, required for `qris` |
| `sort_order` | `integer NOT NULL DEFAULT 0` |
| `is_published` | `boolean NOT NULL DEFAULT false` |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `updated_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` |
| `deleted_at` | `timestamptz NULL` |

### `content_revisions`

Prior record snapshots for restore. `entity_id` is text because this revision ledger covers several tables, including boolean-keyed singleton rows; it stores the target record's canonical ID string. A database trigger or equivalent trusted server transaction records the pre-change snapshot. The polymorphic target intentionally has no direct foreign key.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `entity_table` | `text NOT NULL`, allowlist of `posts`, `events`, `programs`, `gallery_albums`, `gallery_items`, `schedules`, `announcements`, `about_page`, `faqs`, `dhamma_quotes`, `donation_methods`, `site_settings` |
| `entity_id` | `text NOT NULL`, canonical identifier of the target row |
| `revision_no` | `integer NOT NULL`, positive and monotonic per entity |
| `snapshot` | `jsonb NOT NULL`, validated prior record fields |
| `created_by` | `uuid NOT NULL`, foreign key to `profiles.id` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |

Add a unique constraint on `(entity_table, entity_id, revision_no)` and an index on `(entity_table, entity_id, created_at DESC)`. Restrict reads and restore operations to authenticated staff. Retain revision snapshots for at least 30 days. A restore creates a new revision rather than deleting history.

### `redirects`

Trigger-maintained map of previous published paths to their replacement. Redirects are permanent (`301`) and use same-site relative paths only.

| Column | Type and constraint |
|---|---|
| `old_path` | `text` primary key, normalized same-site path beginning with one `/`, not `//` |
| `new_path` | `text NOT NULL`, normalized same-site path beginning with one `/`, not `//`, different from `old_path` |
| `status_code` | `smallint NOT NULL DEFAULT 301`, check exactly `301` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |

A database trigger on published slug changes in `posts`, `events`, `programs`, and `gallery_albums` constructs the old and new public paths and inserts the redirect in the same transaction. For `posts`, the path prefix follows `type` (`/berita` or `/artikel`). Update existing redirect destinations when necessary so previous URLs resolve directly to the latest path rather than forming chains. Reserve redirect source paths so a later slug cannot take over an old URL. Anonymous reads are allowed because redirects contain public paths; only the trigger can insert or change mappings.

### `audit_logs`

Append-only record of sensitive database mutations, written by triggers and readable only by owners.

| Column | Type and constraint |
|---|---|
| `id` | `uuid` primary key, generated |
| `actor_profile_id` | `uuid NULL`, foreign key to `profiles.id` with delete set null |
| `action` | `text NOT NULL`, check `insert`, `update`, or `delete` |
| `entity_table` | `text NOT NULL`, check `profiles`, `donation_methods`, or `site_settings` |
| `entity_id` | `text NOT NULL`, canonical identifier of the changed row |
| `before_data` | `jsonb NULL`, allowlisted prior values for update/delete |
| `after_data` | `jsonb NULL`, allowlisted new values for insert/update |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` |

Triggers on `profiles`, `donation_methods`, and `site_settings` insert audit rows in the same transaction as the change. Capture role/active-state changes and donation/settings values needed to establish what changed, but never passwords, MFA secrets, tokens, or unrelated personal data. Revoke direct `INSERT`, `UPDATE`, and `DELETE` from application roles; the trigger function is the sole writer. Do not cascade-delete audit history when a profile is removed. Owners can filter at most the 200 newest entries by table, action, actor, and inclusive date range.

## Indexes and constraints

In addition to primary, unique, and foreign-key indexes described above:

- Index active published content by status or publication flag and its public ordering date.
- Index `events.starts_at` for upcoming-event queries.
- Index `schedules(day_of_week, start_time)` for schedule display.
- Index `announcements(starts_at, ends_at)` for currently active banners.
- Index `gallery_items(album_id, sort_order)` and `gallery_albums(sort_order)` for album display.
- Index `redirects(new_path)` for redirect-chain compaction when a published slug changes.
- Index `audit_logs(created_at DESC)` and `(entity_table, entity_id, created_at DESC)` for owner audit review.
- Index Trash by `deleted_at` for the 30-day purge and restore interface.
- Check all interval pairs (`starts_at < ends_at`, volunteer close after open, and schedule end after start).
- Validate URLs and image paths at the application boundary as well as with database constraints where suitable.
- Do not add a volunteer table in v1.0. Preserve the stable `events.id`; in v1.1 a dedicated table can define `volunteers.event_id` as a foreign key with a deliberate retention and privacy policy.

## Storage

The Phase 6 upload flow uses `public-images` for general content/gallery images and `private-donations` for owner-managed donation images. Existing `site-media-private` and `site-media-public` buckets remain supported for previously stored media. `public-images` objects are available to anyone with the URL immediately after the staff member explicitly confirms the public exposure. The private donation bucket permits visitor access only to a published QR image through a short-lived signed URL; other private donation media remains owner-only.

Storage RLS allows active, MFA-assured editors and owners to upload general media. Only owners can upload or manage donation media. Anonymous clients cannot upload, replace, or delete objects. Public-bucket reads are intentionally public for CDN delivery; the private donation bucket only permits reading a currently published QR asset. Do not upload SVG, AVIF, or executable/active content.

Object names are generated, never trusted from the original filename, and namespaced by media and uploader UUIDs. Validate file signatures against the declared `media` MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), enforce the 10 MiB compressed size limit and 1600px longest edge, and verify dimensions before inserting the `media` row. Require non-empty `alt_text`. Browser processing re-encodes images and strips EXIF metadata. Staff previews of private images require authorization.

Public image uploads are immediately public, so the admin interface warns and requires explicit confirmation. Content selection accepts only public general-media records, never private donation assets. Media deletion checks content references and relies on foreign-key restrictions as a final guard; storage cleanup is attempted only after the metadata row is safely removed. Use immutable object paths and CDN caching for public images. Public object URLs may remain reachable after content is unpublished.

## Caching and revalidation

- Admin pages, staff data, previews, drafts, and trash are private and must use `no-store` or equivalent private caching.
- Public read-only responses use `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Preserve stricter private/no-store responses when a response sets cookies or otherwise contains private data. Invalidate affected paths after publish, unpublish, restore, or edit; an update to a shared setting invalidates all dependent routes.
- Revalidate schedules and announcements no later than 30 seconds, and ensure the next start/end boundary is accounted for. The application evaluates timed visibility at request time so an active banner does not outlive its interval due to a stale cache.
- Evaluate volunteer CTA availability at request time and revalidate the event page at its next volunteer opening or closing boundary; do not let the general content TTL keep a closed link visible.
- Use a short public-content TTL (up to five minutes) for articles and evergreen content, with explicit invalidation after edits.
- Cache public image assets as immutable only when the object path is content-addressed or otherwise never overwritten.
- Keep cache policy behind a small application-level interface. Route code must not depend directly on Vercel-only cache APIs. The Vercel adapter implements the interface at launch; the Cloudflare adapter can implement the same contract.
- Generate `/sitemap.xml` from known public routes and currently published, non-trashed content. Generate `/robots.txt` dynamically and disallow `/admin`; if Supabase is unavailable, retain the static public sitemap entries.

## Hosting adapter boundary

Keep application/domain logic and Supabase access independent of hosting-provider request, cache, and storage-binding APIs. Access validated environment through `src/env.ts`. Put provider-specific deployment configuration and cache invalidation behavior in a narrow adapter/configuration layer. Use the Vercel adapter for launch; preserve an equivalent Cloudflare adapter path without changing route behavior or database policy. Supabase remains the data and media service across either host.

## Version and documentation discipline

Before using any library API, check the installed package version and read its current documentation. Do not assume framework or SDK behavior from memory. Ask before adding a dependency. Keep the schema, public route inventory, and RLS descriptions aligned with `docs/PRD.md` and `docs/SECURITY.md`.
