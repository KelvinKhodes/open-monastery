ALTER TABLE public.site_settings
  ADD COLUMN contact_whatsapp text NULL,
  ADD COLUMN map_embed_url text NULL,
  ADD CONSTRAINT site_settings_whatsapp_format
    CHECK (
      contact_whatsapp IS NULL
      OR (
        length(contact_whatsapp) <= 40
        AND contact_whatsapp ~ '^[+0-9(). -]+$'
      )
    ),
  ADD CONSTRAINT site_settings_map_embed_url
    CHECK (
      map_embed_url IS NULL
      OR map_embed_url ~* '^https://www\.google\.com/maps/embed\?[^[:space:]]+$'
    );

CREATE OR REPLACE FUNCTION private.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, auth
AS $$
DECLARE
  active_owner_count bigint;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      PERFORM pg_advisory_xact_lock(hashtextextended('open-monastery:active-owner-count', 0));
    END IF;

    IF OLD.id = auth.uid()
      AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active)
    THEN
      RAISE EXCEPTION 'A profile owner cannot change their own role or active state'
        USING ERRCODE = '42501';
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('open-monastery:active-owner-count', 0));
  END IF;

  IF TG_OP = 'DELETE' AND OLD.role = 'owner' AND OLD.is_active THEN
    SELECT count(*) INTO active_owner_count
    FROM public.profiles
    WHERE role = 'owner' AND is_active;

    IF active_owner_count <= 1 THEN
      RAISE EXCEPTION 'The last active owner cannot be removed or demoted'
        USING ERRCODE = '23514';
    END IF;
  ELSIF TG_OP = 'UPDATE'
    AND OLD.role = 'owner'
    AND OLD.is_active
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
        'sort_order', OLD.sort_order,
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
        'sort_order', NEW.sort_order,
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
        'contact_whatsapp', OLD.contact_whatsapp,
        'contact_email', OLD.contact_email,
        'public_map_url', OLD.public_map_url,
        'map_embed_url', OLD.map_embed_url,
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
        'contact_whatsapp', NEW.contact_whatsapp,
        'contact_email', NEW.contact_email,
        'public_map_url', NEW.public_map_url,
        'map_embed_url', NEW.map_embed_url,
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
