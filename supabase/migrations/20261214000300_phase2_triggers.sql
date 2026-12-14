CREATE OR REPLACE FUNCTION private.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, auth
AS $$
DECLARE
  active_owner_count bigint;
BEGIN
  IF TG_OP = 'INSERT' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.id = auth.uid()
    AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active)
  THEN
    RAISE EXCEPTION 'A profile owner cannot change their own role or active state'
      USING ERRCODE = '42501';
  END IF;

  IF OLD.role = 'owner' AND OLD.is_active AND TG_OP = 'DELETE' THEN
    SELECT count(*) INTO active_owner_count
    FROM public.profiles
    WHERE role = 'owner' AND is_active;

    IF active_owner_count <= 1 THEN
      RAISE EXCEPTION 'The last active owner cannot be removed or demoted'
        USING ERRCODE = '23514';
    END IF;
  ELSIF OLD.role = 'owner' AND OLD.is_active
    AND (NEW.role <> 'owner' OR NOT NEW.is_active)
  THEN
    SELECT count(*) INTO active_owner_count
    FROM public.profiles
    WHERE role = 'owner' AND is_active;

    IF active_owner_count <= 1 THEN
      RAISE EXCEPTION 'The last active owner cannot be removed or demoted'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_guard_changes
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.guard_profile_changes();

CREATE OR REPLACE FUNCTION private.validate_site_settings()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  social_link jsonb;
BEGIN
  IF jsonb_typeof(NEW.social_links) <> 'array' THEN
    RAISE EXCEPTION 'social_links must be an array'
      USING ERRCODE = '23514';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_timezone_names AS zone
    WHERE zone.name = NEW.timezone
  ) THEN
    RAISE EXCEPTION 'timezone must be a valid IANA timezone'
      USING ERRCODE = '23514';
  END IF;

  FOR social_link IN SELECT value FROM jsonb_array_elements(NEW.social_links)
  LOOP
    IF jsonb_typeof(social_link) <> 'object'
      OR length(btrim(COALESCE(social_link ->> 'label', ''))) = 0
      OR COALESCE(social_link ->> 'url', '') !~* '^https://[^[:space:]]+$'
    THEN
      RAISE EXCEPTION 'social_links must contain labelled HTTPS URLs'
        USING ERRCODE = '23514';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER site_settings_validate
  BEFORE INSERT OR UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION private.validate_site_settings();

CREATE OR REPLACE FUNCTION private.stamp_content_actor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, auth
AS $$
DECLARE
  actor_id uuid := auth.uid();
  actor_values jsonb;
BEGIN
  IF actor_id IS NULL OR NOT private.is_active_staff_aal2() THEN
    IF TG_ARGV[0] = 'singleton'
      AND actor_id IS NULL
      AND session_user IN ('postgres', 'supabase_admin')
      AND current_setting('open_monastery.seed_mode', true) = 'true'
    THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Content changes require active MFA-assured staff'
      USING ERRCODE = '42501';
  END IF;

  IF TG_ARGV[0] = 'media' THEN
    IF TG_OP = 'INSERT' THEN
      actor_values := jsonb_build_object('uploaded_by', actor_id);
    ELSE
      RETURN NEW;
    END IF;
  ELSIF TG_ARGV[0] = 'singleton' THEN
    actor_values := jsonb_build_object('updated_by', actor_id);
  ELSIF TG_OP = 'INSERT' THEN
    actor_values := jsonb_build_object(
      'created_by', actor_id,
      'updated_by', actor_id
    );
  ELSE
    actor_values := jsonb_build_object('updated_by', actor_id);
  END IF;

  NEW := jsonb_populate_record(NEW, actor_values);
  RETURN NEW;
END;
$$;

CREATE TRIGGER site_settings_stamp_actor
  BEFORE INSERT OR UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('singleton');
CREATE TRIGGER about_page_stamp_actor
  BEFORE INSERT OR UPDATE ON public.about_page
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('singleton');
CREATE TRIGGER posts_stamp_actor
  BEFORE INSERT OR UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER events_stamp_actor
  BEFORE INSERT OR UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER programs_stamp_actor
  BEFORE INSERT OR UPDATE ON public.programs
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER gallery_albums_stamp_actor
  BEFORE INSERT OR UPDATE ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER gallery_items_stamp_actor
  BEFORE INSERT OR UPDATE ON public.gallery_items
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER schedules_stamp_actor
  BEFORE INSERT OR UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER announcements_stamp_actor
  BEFORE INSERT OR UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER faqs_stamp_actor
  BEFORE INSERT OR UPDATE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER dhamma_quotes_stamp_actor
  BEFORE INSERT OR UPDATE ON public.dhamma_quotes
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER donation_methods_stamp_actor
  BEFORE INSERT OR UPDATE ON public.donation_methods
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('content');
CREATE TRIGGER media_stamp_actor
  BEFORE INSERT OR UPDATE ON public.media
  FOR EACH ROW EXECUTE FUNCTION private.stamp_content_actor('media');

CREATE OR REPLACE FUNCTION private.record_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
DECLARE
  target_id text;
  revision_number integer;
  prior_row jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_active_staff_aal2() THEN
    RAISE EXCEPTION 'Content revisions require an active MFA-assured staff actor'
      USING ERRCODE = '42501';
  END IF;

  target_id := (to_jsonb(OLD) ->> 'id');
  IF target_id IS NULL THEN
    target_id := 'true';
  END IF;
  prior_row := to_jsonb(OLD);

  PERFORM pg_advisory_xact_lock(
    hashtextextended(TG_TABLE_NAME || ':' || target_id, 0)
  );
  SELECT COALESCE(max(revision_no), 0) + 1
    INTO revision_number
    FROM public.content_revisions
    WHERE entity_table = TG_TABLE_NAME
      AND entity_id = target_id;

  INSERT INTO public.content_revisions (
    entity_table, entity_id, revision_no, snapshot, created_by
  ) VALUES (
    TG_TABLE_NAME, target_id, revision_number, prior_row, auth.uid()
  );

  RETURN OLD;
END;
$$;

CREATE TRIGGER posts_record_revision
  BEFORE UPDATE OR DELETE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER events_record_revision
  BEFORE UPDATE OR DELETE ON public.events
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER programs_record_revision
  BEFORE UPDATE OR DELETE ON public.programs
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER gallery_albums_record_revision
  BEFORE UPDATE OR DELETE ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER gallery_items_record_revision
  BEFORE UPDATE OR DELETE ON public.gallery_items
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER schedules_record_revision
  BEFORE UPDATE OR DELETE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER announcements_record_revision
  BEFORE UPDATE OR DELETE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER about_page_record_revision
  BEFORE UPDATE OR DELETE ON public.about_page
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER faqs_record_revision
  BEFORE UPDATE OR DELETE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER dhamma_quotes_record_revision
  BEFORE UPDATE OR DELETE ON public.dhamma_quotes
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER donation_methods_record_revision
  BEFORE UPDATE OR DELETE ON public.donation_methods
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();
CREATE TRIGGER site_settings_record_revision
  BEFORE UPDATE OR DELETE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION private.record_content_revision();

CREATE OR REPLACE FUNCTION private.audit_sensitive_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
DECLARE
  actor_id uuid := auth.uid();
  before_values jsonb;
  after_values jsonb;
  record_id text;
  is_bootstrap_owner boolean := false;
BEGIN
  IF actor_id IS NULL OR NOT private.is_owner_aal2() THEN
    IF TG_TABLE_NAME = 'profiles'
      AND TG_OP = 'INSERT'
      AND actor_id IS NULL
      AND session_user IN ('postgres', 'supabase_admin')
      AND NEW.role = 'owner'
    THEN
      SELECT count(*) = 1 INTO is_bootstrap_owner
      FROM public.profiles
      WHERE role = 'owner' AND is_active;
    END IF;

    IF TG_TABLE_NAME = 'site_settings'
      AND TG_OP = 'INSERT'
      AND actor_id IS NULL
      AND session_user IN ('postgres', 'supabase_admin')
      AND current_setting('open_monastery.seed_mode', true) = 'true'
    THEN
      is_bootstrap_owner := true;
    END IF;

    IF NOT is_bootstrap_owner THEN
      RAISE EXCEPTION 'Sensitive changes require an owner actor with AAL2'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'profiles' THEN
    record_id := COALESCE(NEW.id, OLD.id)::text;
    IF TG_OP <> 'INSERT' THEN
      before_values := jsonb_build_object(
        'role', OLD.role,
        'is_active', OLD.is_active
      );
    END IF;
    IF TG_OP <> 'DELETE' THEN
      after_values := jsonb_build_object(
        'role', NEW.role,
        'is_active', NEW.is_active
      );
    END IF;
  ELSIF TG_TABLE_NAME = 'donation_methods' THEN
    record_id := COALESCE(NEW.id, OLD.id)::text;
    IF TG_OP <> 'INSERT' THEN
      before_values := jsonb_build_object(
        'method_type', OLD.method_type,
        'label', OLD.label,
        'bank_name', OLD.bank_name,
        'account_name', OLD.account_name,
        'account_number', OLD.account_number,
        'instructions', OLD.instructions,
        'qr_media_id', OLD.qr_media_id,
        'is_published', OLD.is_published,
        'deleted_at', OLD.deleted_at
      );
    END IF;
    IF TG_OP <> 'DELETE' THEN
      after_values := jsonb_build_object(
        'method_type', NEW.method_type,
        'label', NEW.label,
        'bank_name', NEW.bank_name,
        'account_name', NEW.account_name,
        'account_number', NEW.account_number,
        'instructions', NEW.instructions,
        'qr_media_id', NEW.qr_media_id,
        'is_published', NEW.is_published,
        'deleted_at', NEW.deleted_at
      );
    END IF;
  ELSE
    record_id := COALESCE(NEW.id, OLD.id)::text;
    IF TG_OP <> 'INSERT' THEN
      before_values := jsonb_build_object(
        'site_name', OLD.site_name,
        'tagline', OLD.tagline,
        'logo_media_id', OLD.logo_media_id,
        'address', OLD.address,
        'phone', OLD.phone,
        'contact_email', OLD.contact_email,
        'public_map_url', OLD.public_map_url,
        'social_links', OLD.social_links,
        'theme_preset', OLD.theme_preset,
        'timezone', OLD.timezone,
        'locale', OLD.locale,
        'seo_title', OLD.seo_title,
        'seo_description', OLD.seo_description
      );
    END IF;
    IF TG_OP <> 'DELETE' THEN
      after_values := jsonb_build_object(
        'site_name', NEW.site_name,
        'tagline', NEW.tagline,
        'logo_media_id', NEW.logo_media_id,
        'address', NEW.address,
        'phone', NEW.phone,
        'contact_email', NEW.contact_email,
        'public_map_url', NEW.public_map_url,
        'social_links', NEW.social_links,
        'theme_preset', NEW.theme_preset,
        'timezone', NEW.timezone,
        'locale', NEW.locale,
        'seo_title', NEW.seo_title,
        'seo_description', NEW.seo_description
      );
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    actor_profile_id, action, entity_table, entity_id, before_data, after_data
  ) VALUES (
    actor_id,
    lower(TG_OP),
    TG_TABLE_NAME,
    record_id,
    before_values,
    after_values
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_audit_sensitive_change
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_change();
CREATE TRIGGER site_settings_audit_sensitive_change
  AFTER INSERT OR UPDATE OR DELETE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_change();
CREATE TRIGGER donation_methods_audit_sensitive_change
  AFTER INSERT OR UPDATE OR DELETE ON public.donation_methods
  FOR EACH ROW EXECUTE FUNCTION private.audit_sensitive_change();

CREATE OR REPLACE FUNCTION private.public_content_path(
  target_table text,
  target_slug text,
  post_type text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $$
BEGIN
  CASE target_table
    WHEN 'posts' THEN
      IF post_type = 'news' THEN
        RETURN '/berita/' || target_slug;
      ELSIF post_type = 'article' THEN
        RETURN '/artikel/' || target_slug;
      END IF;
    WHEN 'events' THEN RETURN '/acara/' || target_slug;
    WHEN 'programs' THEN RETURN '/program/' || target_slug;
    WHEN 'gallery_albums' THEN RETURN '/galeri/' || target_slug;
    ELSE
      RAISE EXCEPTION 'Unsupported redirect source table'
        USING ERRCODE = '22023';
  END CASE;
  RAISE EXCEPTION 'Unsupported post type for redirect path'
    USING ERRCODE = '22023';
END;
$$;

CREATE OR REPLACE FUNCTION private.prevent_redirect_source_reuse()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  new_path text;
BEGIN
  IF TG_TABLE_NAME = 'posts' THEN
    new_path := private.public_content_path(TG_TABLE_NAME, NEW.slug, NEW.type);
  ELSE
    new_path := private.public_content_path(TG_TABLE_NAME, NEW.slug);
  END IF;

  IF EXISTS (SELECT 1 FROM public.redirects WHERE old_path = new_path) THEN
    RAISE EXCEPTION 'A reserved redirect source path cannot be reused'
      USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.record_published_slug_redirect()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  old_path text;
  replacement_path text;
  was_published boolean;
BEGIN
  IF TG_TABLE_NAME = 'posts' THEN
    old_path := private.public_content_path(TG_TABLE_NAME, OLD.slug, OLD.type);
    replacement_path := private.public_content_path(TG_TABLE_NAME, NEW.slug, NEW.type);
    was_published := OLD.status = 'published'
      AND OLD.published_at <= now()
      AND OLD.deleted_at IS NULL;
  ELSIF TG_TABLE_NAME IN ('events', 'programs') THEN
    old_path := private.public_content_path(TG_TABLE_NAME, OLD.slug);
    replacement_path := private.public_content_path(TG_TABLE_NAME, NEW.slug);
    was_published := OLD.status = 'published'
      AND OLD.published_at <= now()
      AND OLD.deleted_at IS NULL;
  ELSE
    old_path := private.public_content_path(TG_TABLE_NAME, OLD.slug);
    replacement_path := private.public_content_path(TG_TABLE_NAME, NEW.slug);
    was_published := OLD.is_published
      AND OLD.published_at <= now()
      AND OLD.deleted_at IS NULL;
  END IF;

  IF was_published AND old_path <> replacement_path THEN
    UPDATE public.redirects
      SET new_path = replacement_path
      WHERE redirects.new_path = old_path;

    INSERT INTO public.redirects (old_path, new_path)
      VALUES (old_path, replacement_path);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER posts_prevent_redirect_source_reuse
  BEFORE INSERT OR UPDATE OF slug, type ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.prevent_redirect_source_reuse();
CREATE TRIGGER events_prevent_redirect_source_reuse
  BEFORE INSERT OR UPDATE OF slug ON public.events
  FOR EACH ROW EXECUTE FUNCTION private.prevent_redirect_source_reuse();
CREATE TRIGGER programs_prevent_redirect_source_reuse
  BEFORE INSERT OR UPDATE OF slug ON public.programs
  FOR EACH ROW EXECUTE FUNCTION private.prevent_redirect_source_reuse();
CREATE TRIGGER gallery_albums_prevent_redirect_source_reuse
  BEFORE INSERT OR UPDATE OF slug ON public.gallery_albums
  FOR EACH ROW EXECUTE FUNCTION private.prevent_redirect_source_reuse();

CREATE TRIGGER posts_published_slug_redirect
  AFTER UPDATE OF slug, type ON public.posts
  FOR EACH ROW WHEN (OLD.slug IS DISTINCT FROM NEW.slug OR OLD.type IS DISTINCT FROM NEW.type)
  EXECUTE FUNCTION private.record_published_slug_redirect();
CREATE TRIGGER events_published_slug_redirect
  AFTER UPDATE OF slug ON public.events
  FOR EACH ROW WHEN (OLD.slug IS DISTINCT FROM NEW.slug)
  EXECUTE FUNCTION private.record_published_slug_redirect();
CREATE TRIGGER programs_published_slug_redirect
  AFTER UPDATE OF slug ON public.programs
  FOR EACH ROW WHEN (OLD.slug IS DISTINCT FROM NEW.slug)
  EXECUTE FUNCTION private.record_published_slug_redirect();
CREATE TRIGGER gallery_albums_published_slug_redirect
  AFTER UPDATE OF slug ON public.gallery_albums
  FOR EACH ROW WHEN (OLD.slug IS DISTINCT FROM NEW.slug)
  EXECUTE FUNCTION private.record_published_slug_redirect();

REVOKE ALL ON FUNCTION private.guard_profile_changes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.validate_site_settings() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.stamp_content_actor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.record_content_revision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.audit_sensitive_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.public_content_path(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.prevent_redirect_source_reuse() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.record_published_slug_redirect() FROM PUBLIC, anon, authenticated;
