CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.is_valid_tiptap_document(document jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = pg_catalog
AS $$
  SELECT jsonb_typeof(document) = 'object'
    AND document ->> 'type' = 'doc'
    AND jsonb_typeof(document -> 'content') = 'array';
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'editor')),
  display_name text NOT NULL CHECK (length(btrim(display_name)) > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_bucket text NOT NULL
    CHECK (storage_bucket IN ('site-media-private', 'site-media-public')),
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL
    CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer NOT NULL CHECK (file_size_bytes BETWEEN 1 AND 10485760),
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  alt_text text NOT NULL CHECK (length(btrim(alt_text)) > 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (width::bigint * height::bigint <= 40000000)
);

CREATE TABLE public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  site_name text NOT NULL CHECK (length(btrim(site_name)) > 0),
  tagline text NOT NULL DEFAULT '',
  logo_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  address text NOT NULL DEFAULT '',
  phone text NULL,
  contact_email text NULL,
  public_map_url text NULL,
  social_links jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(social_links) = 'array'),
  theme_preset text NOT NULL DEFAULT 'manggala'
    CHECK (theme_preset IN ('manggala', 'teratai', 'bodhi', 'senja')),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  locale text NOT NULL DEFAULT 'id-ID',
  seo_title text NOT NULL CHECK (length(btrim(seo_title)) > 0),
  seo_description text NOT NULL CHECK (length(btrim(seo_description)) > 0),
  updated_by uuid NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (public_map_url IS NULL OR public_map_url ~* '^https://[^[:space:]]+$'),
  CHECK (contact_email IS NULL OR contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

CREATE TABLE public.about_page (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  title text NOT NULL,
  lead text NOT NULL DEFAULT '',
  body jsonb NOT NULL CHECK (private.is_valid_tiptap_document(body)),
  hero_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  is_published boolean NOT NULL DEFAULT false,
  updated_by uuid NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('news', 'article')),
  title text NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text NOT NULL,
  body jsonb NOT NULL CHECK (private.is_valid_tiptap_document(body)),
  cover_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  author_display_name text NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary text NOT NULL,
  body jsonb NOT NULL CHECK (private.is_valid_tiptap_document(body)),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
  venue text NOT NULL,
  address text NULL,
  cover_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  volunteer_url text NULL,
  volunteer_open_at timestamptz NULL,
  volunteer_close_at timestamptz NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (status <> 'published' OR published_at IS NOT NULL),
  CHECK (
    volunteer_url IS NULL
    OR (
      volunteer_url ~* '^https://(forms\.gle/[^[:space:]]+|docs\.google\.com/forms/[^[:space:]]+)$'
      AND volunteer_open_at IS NOT NULL
      AND volunteer_close_at IS NOT NULL
      AND volunteer_close_at > volunteer_open_at
    )
  )
);

CREATE TABLE public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary text NOT NULL,
  body jsonb NOT NULL CHECK (private.is_valid_tiptap_document(body)),
  schedule_label text NULL,
  location text NULL,
  cover_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE public.gallery_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (NOT is_published OR published_at IS NOT NULL)
);

CREATE TABLE public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.gallery_albums(id) ON DELETE RESTRICT,
  title text NOT NULL,
  caption text NULL,
  media_id uuid NOT NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  captured_on date NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (NOT is_published OR published_at IS NOT NULL)
);

CREATE TABLE public.schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  details text NULL,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time time NOT NULL,
  end_time time NOT NULL CHECK (end_time > start_time),
  location text NULL,
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL
);

CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  link_label text NULL,
  link_url text NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (link_url IS NULL OR link_url ~* '^https://[^[:space:]]+$')
);

CREATE TABLE public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  answer jsonb NOT NULL CHECK (private.is_valid_tiptap_document(answer)),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL
);

CREATE TABLE public.dhamma_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_text text NOT NULL,
  quote_language text NOT NULL DEFAULT 'en' CHECK (quote_language = 'en'),
  source_work text NOT NULL DEFAULT 'Dhammapada',
  source_reference text NOT NULL,
  translator text NOT NULL DEFAULT 'Bhikkhu Sujato',
  license_label text NOT NULL DEFAULT 'CC0',
  display_date date NOT NULL UNIQUE,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL
);

CREATE TABLE public.donation_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  method_type text NOT NULL CHECK (method_type IN ('bank_transfer', 'qris')),
  label text NOT NULL,
  bank_name text NULL,
  account_name text NULL,
  account_number text NULL,
  instructions text NULL,
  qr_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CHECK (
    (method_type = 'bank_transfer'
      AND bank_name IS NOT NULL
      AND account_name IS NOT NULL
      AND account_number IS NOT NULL
      AND qr_media_id IS NULL)
    OR
    (method_type = 'qris' AND qr_media_id IS NOT NULL)
  )
);

CREATE TABLE public.content_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_table text NOT NULL CHECK (
    entity_table IN (
      'posts', 'events', 'programs', 'gallery_albums', 'gallery_items',
      'schedules', 'announcements', 'about_page', 'faqs', 'dhamma_quotes',
      'donation_methods', 'site_settings'
    )
  ),
  entity_id text NOT NULL,
  revision_no integer NOT NULL CHECK (revision_no > 0),
  snapshot jsonb NOT NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_table, entity_id, revision_no)
);

CREATE TABLE public.redirects (
  old_path text PRIMARY KEY,
  new_path text NOT NULL,
  status_code smallint NOT NULL DEFAULT 301 CHECK (status_code = 301),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    left(old_path, 1) = '/'
    AND left(old_path, 2) <> '//'
    AND position('//' IN old_path) = 0
    AND position('?' IN old_path) = 0
    AND position('#' IN old_path) = 0
    AND position(chr(92) IN old_path) = 0
    AND left(new_path, 1) = '/'
    AND left(new_path, 2) <> '//'
    AND position('//' IN new_path) = 0
    AND position('?' IN new_path) = 0
    AND position('#' IN new_path) = 0
    AND position(chr(92) IN new_path) = 0
    AND old_path <> new_path
  )
);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
  entity_table text NOT NULL
    CHECK (entity_table IN ('profiles', 'donation_methods', 'site_settings')),
  entity_id text NOT NULL,
  before_data jsonb NULL,
  after_data jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX posts_publication_idx
  ON public.posts (published_at DESC) WHERE status = 'published' AND deleted_at IS NULL;
CREATE UNIQUE INDEX posts_active_slug_idx
  ON public.posts (type, slug) WHERE deleted_at IS NULL;
CREATE INDEX events_publication_idx
  ON public.events (starts_at) WHERE status = 'published' AND deleted_at IS NULL;
CREATE UNIQUE INDEX events_active_slug_idx
  ON public.events (slug) WHERE deleted_at IS NULL;
CREATE INDEX programs_publication_idx
  ON public.programs (sort_order, title) WHERE status = 'published' AND deleted_at IS NULL;
CREATE UNIQUE INDEX programs_active_slug_idx
  ON public.programs (slug) WHERE deleted_at IS NULL;
CREATE INDEX gallery_albums_publication_idx
  ON public.gallery_albums (sort_order) WHERE is_published AND deleted_at IS NULL;
CREATE UNIQUE INDEX gallery_albums_active_slug_idx
  ON public.gallery_albums (slug) WHERE deleted_at IS NULL;
CREATE INDEX gallery_items_album_order_idx
  ON public.gallery_items (album_id, sort_order);
CREATE INDEX gallery_items_publication_idx
  ON public.gallery_items (album_id, sort_order)
  WHERE is_published AND deleted_at IS NULL;
CREATE INDEX schedules_publication_idx
  ON public.schedules (day_of_week, start_time)
  WHERE is_published AND deleted_at IS NULL;
CREATE INDEX announcements_interval_idx
  ON public.announcements (starts_at, ends_at)
  WHERE is_published AND deleted_at IS NULL;
CREATE INDEX faqs_publication_idx
  ON public.faqs (sort_order) WHERE is_published AND deleted_at IS NULL;
CREATE INDEX dhamma_quotes_publication_idx
  ON public.dhamma_quotes (display_date) WHERE is_published AND deleted_at IS NULL;
CREATE INDEX donation_methods_publication_idx
  ON public.donation_methods (sort_order)
  WHERE is_published AND deleted_at IS NULL;
CREATE INDEX content_revisions_entity_idx
  ON public.content_revisions (entity_table, entity_id, created_at DESC);
CREATE INDEX redirects_new_path_idx ON public.redirects (new_path);
CREATE INDEX audit_logs_created_at_idx ON public.audit_logs (created_at DESC);
CREATE INDEX audit_logs_entity_idx
  ON public.audit_logs (entity_table, entity_id, created_at DESC);
CREATE INDEX posts_trash_idx ON public.posts (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX events_trash_idx ON public.events (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX programs_trash_idx ON public.programs (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX gallery_albums_trash_idx
  ON public.gallery_albums (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX gallery_items_trash_idx
  ON public.gallery_items (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX schedules_trash_idx
  ON public.schedules (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX announcements_trash_idx
  ON public.announcements (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX faqs_trash_idx ON public.faqs (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX dhamma_quotes_trash_idx
  ON public.dhamma_quotes (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX donation_methods_trash_idx
  ON public.donation_methods (deleted_at) WHERE deleted_at IS NOT NULL;

CREATE TRIGGER profiles_touch_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER media_touch_updated_at
  BEFORE UPDATE ON public.media
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER site_settings_touch_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER about_page_touch_updated_at
  BEFORE UPDATE ON public.about_page
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER posts_touch_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER events_touch_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER programs_touch_updated_at
  BEFORE UPDATE ON public.programs
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER gallery_albums_touch_updated_at
  BEFORE UPDATE ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER gallery_items_touch_updated_at
  BEFORE UPDATE ON public.gallery_items
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER schedules_touch_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER announcements_touch_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER faqs_touch_updated_at
  BEFORE UPDATE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER dhamma_quotes_touch_updated_at
  BEFORE UPDATE ON public.dhamma_quotes
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
CREATE TRIGGER donation_methods_touch_updated_at
  BEFORE UPDATE ON public.donation_methods
  FOR EACH ROW EXECUTE FUNCTION private.touch_updated_at();
