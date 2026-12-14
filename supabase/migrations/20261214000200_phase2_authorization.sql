CREATE OR REPLACE FUNCTION private.is_active_staff_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
  SELECT auth.uid() IS NOT NULL
    AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2'
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS profile
      WHERE profile.id = auth.uid()
        AND profile.is_active
        AND profile.role IN ('owner', 'editor')
    );
$$;

CREATE OR REPLACE FUNCTION private.is_editor_or_owner_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
  SELECT private.is_active_staff_aal2();
$$;

CREATE OR REPLACE FUNCTION private.is_owner_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
  SELECT auth.uid() IS NOT NULL
    AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2'
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS profile
      WHERE profile.id = auth.uid()
        AND profile.is_active
        AND profile.role = 'owner'
    );
$$;

CREATE OR REPLACE FUNCTION private.is_donation_media(media_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.donation_methods AS method
    WHERE method.qr_media_id = media_id
  );
$$;

CREATE OR REPLACE FUNCTION private.can_manage_revision(target_table text, target_id text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, auth
AS $$
DECLARE
  target_exists boolean := false;
BEGIN
  IF NOT private.is_active_staff_aal2() THEN
    RETURN false;
  END IF;

  IF target_table IN ('site_settings', 'donation_methods') THEN
    RETURN private.is_owner_aal2();
  END IF;

  CASE target_table
    WHEN 'about_page' THEN
      SELECT EXISTS (
        SELECT 1 FROM public.about_page WHERE id::text = target_id
      ) INTO target_exists;
    WHEN 'posts' THEN
      SELECT EXISTS (SELECT 1 FROM public.posts WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'events' THEN
      SELECT EXISTS (SELECT 1 FROM public.events WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'programs' THEN
      SELECT EXISTS (SELECT 1 FROM public.programs WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'gallery_albums' THEN
      SELECT EXISTS (SELECT 1 FROM public.gallery_albums WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'gallery_items' THEN
      SELECT EXISTS (SELECT 1 FROM public.gallery_items WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'schedules' THEN
      SELECT EXISTS (SELECT 1 FROM public.schedules WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'announcements' THEN
      SELECT EXISTS (SELECT 1 FROM public.announcements WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'faqs' THEN
      SELECT EXISTS (SELECT 1 FROM public.faqs WHERE id::text = target_id)
        INTO target_exists;
    WHEN 'dhamma_quotes' THEN
      SELECT EXISTS (SELECT 1 FROM public.dhamma_quotes WHERE id::text = target_id)
        INTO target_exists;
    ELSE
      RETURN false;
  END CASE;

  RETURN target_exists;
END;
$$;

REVOKE ALL ON FUNCTION private.is_active_staff_aal2() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_editor_or_owner_aal2() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_owner_aal2() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_donation_media(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_manage_revision(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_donation_media(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_active_staff_aal2() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_editor_or_owner_aal2() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_owner_aal2() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_manage_revision(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_valid_tiptap_document(jsonb) TO authenticated;

REVOKE ALL ON
  public.profiles,
  public.site_settings,
  public.about_page,
  public.posts,
  public.events,
  public.programs,
  public.gallery_albums,
  public.gallery_items,
  public.media,
  public.schedules,
  public.announcements,
  public.faqs,
  public.dhamma_quotes,
  public.donation_methods,
  public.content_revisions,
  public.redirects,
  public.audit_logs
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON
  public.site_settings,
  public.about_page,
  public.posts,
  public.events,
  public.programs,
  public.gallery_albums,
  public.gallery_items,
  public.media,
  public.schedules,
  public.announcements,
  public.faqs,
  public.dhamma_quotes,
  public.donation_methods,
  public.redirects
TO anon;

GRANT SELECT, INSERT, UPDATE ON
  public.profiles,
  public.site_settings,
  public.about_page,
  public.posts,
  public.events,
  public.programs,
  public.gallery_albums,
  public.gallery_items,
  public.media,
  public.schedules,
  public.announcements,
  public.faqs,
  public.dhamma_quotes,
  public.donation_methods
TO authenticated;
GRANT SELECT ON
  public.content_revisions,
  public.redirects,
  public.audit_logs
TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.about_page ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dhamma_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_read_self_or_owner
  ON public.profiles FOR SELECT TO authenticated
  USING (
    (id = auth.uid() AND private.is_active_staff_aal2())
    OR private.is_owner_aal2()
  );
CREATE POLICY profiles_owner_insert
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (private.is_owner_aal2() AND id <> auth.uid());
CREATE POLICY profiles_owner_update
  ON public.profiles FOR UPDATE TO authenticated
  USING (private.is_owner_aal2())
  WITH CHECK (private.is_owner_aal2());

CREATE POLICY site_settings_public_read
  ON public.site_settings FOR SELECT TO anon
  USING (id IS TRUE);
CREATE POLICY site_settings_staff_read
  ON public.site_settings FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY site_settings_owner_insert
  ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK (private.is_owner_aal2());
CREATE POLICY site_settings_owner_update
  ON public.site_settings FOR UPDATE TO authenticated
  USING (private.is_owner_aal2())
  WITH CHECK (private.is_owner_aal2());

CREATE POLICY about_page_public_read
  ON public.about_page FOR SELECT TO anon
  USING (is_published);
CREATE POLICY about_page_staff_read
  ON public.about_page FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY about_page_staff_insert
  ON public.about_page FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY about_page_staff_update
  ON public.about_page FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY posts_public_read
  ON public.posts FOR SELECT TO anon
  USING (
    status = 'published'
    AND published_at <= now()
    AND deleted_at IS NULL
  );
CREATE POLICY posts_staff_read
  ON public.posts FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY posts_staff_insert
  ON public.posts FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY posts_staff_update
  ON public.posts FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY events_public_read
  ON public.events FOR SELECT TO anon
  USING (
    status = 'published'
    AND published_at <= now()
    AND deleted_at IS NULL
  );
CREATE POLICY events_staff_read
  ON public.events FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY events_staff_insert
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY events_staff_update
  ON public.events FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY programs_public_read
  ON public.programs FOR SELECT TO anon
  USING (
    status = 'published'
    AND published_at <= now()
    AND deleted_at IS NULL
  );
CREATE POLICY programs_staff_read
  ON public.programs FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY programs_staff_insert
  ON public.programs FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY programs_staff_update
  ON public.programs FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY gallery_albums_public_read
  ON public.gallery_albums FOR SELECT TO anon
  USING (
    is_published
    AND published_at <= now()
    AND deleted_at IS NULL
  );
CREATE POLICY gallery_albums_staff_read
  ON public.gallery_albums FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY gallery_albums_staff_insert
  ON public.gallery_albums FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY gallery_albums_staff_update
  ON public.gallery_albums FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY gallery_items_public_read
  ON public.gallery_items FOR SELECT TO anon
  USING (
    is_published
    AND published_at <= now()
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.gallery_albums AS album
      WHERE album.id = album_id
        AND album.is_published
        AND album.published_at <= now()
        AND album.deleted_at IS NULL
    )
  );
CREATE POLICY gallery_items_staff_read
  ON public.gallery_items FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY gallery_items_staff_insert
  ON public.gallery_items FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY gallery_items_staff_update
  ON public.gallery_items FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY media_public_read
  ON public.media FOR SELECT TO anon
  USING (
    storage_bucket = 'site-media-public'
    AND (
      EXISTS (
        SELECT 1 FROM public.site_settings AS settings
        WHERE settings.logo_media_id = media.id
      )
      OR EXISTS (
        SELECT 1 FROM public.about_page AS page
        WHERE page.hero_media_id = media.id AND page.is_published
      )
      OR EXISTS (
        SELECT 1 FROM public.posts AS post
        WHERE post.cover_media_id = media.id
          AND post.status = 'published'
          AND post.published_at <= now()
          AND post.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.events AS event
        WHERE event.cover_media_id = media.id
          AND event.status = 'published'
          AND event.published_at <= now()
          AND event.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.programs AS program
        WHERE program.cover_media_id = media.id
          AND program.status = 'published'
          AND program.published_at <= now()
          AND program.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.gallery_items AS item
        JOIN public.gallery_albums AS album ON album.id = item.album_id
        WHERE item.media_id = media.id
          AND item.is_published
          AND item.published_at <= now()
          AND item.deleted_at IS NULL
          AND album.is_published
          AND album.published_at <= now()
          AND album.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1 FROM public.donation_methods AS method
        WHERE method.qr_media_id = media.id
          AND method.is_published
          AND method.deleted_at IS NULL
      )
    )
  );
CREATE POLICY media_staff_read
  ON public.media FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY media_staff_insert
  ON public.media FOR INSERT TO authenticated
  WITH CHECK (
    private.is_active_staff_aal2()
    AND uploaded_by = auth.uid()
    AND (private.is_owner_aal2() OR NOT private.is_donation_media(id))
  );
CREATE POLICY media_staff_update
  ON public.media FOR UPDATE TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND NOT private.is_donation_media(id)
    )
  )
  WITH CHECK (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND NOT private.is_donation_media(id)
    )
  );
CREATE POLICY media_staff_delete
  ON public.media FOR DELETE TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND NOT private.is_donation_media(id)
    )
  );

CREATE POLICY schedules_public_read
  ON public.schedules FOR SELECT TO anon
  USING (is_published AND deleted_at IS NULL);
CREATE POLICY schedules_staff_read
  ON public.schedules FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY schedules_staff_insert
  ON public.schedules FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY schedules_staff_update
  ON public.schedules FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY announcements_public_read
  ON public.announcements FOR SELECT TO anon
  USING (
    is_published
    AND deleted_at IS NULL
    AND starts_at <= now()
    AND now() < ends_at
  );
CREATE POLICY announcements_staff_read
  ON public.announcements FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY announcements_staff_insert
  ON public.announcements FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY announcements_staff_update
  ON public.announcements FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY faqs_public_read
  ON public.faqs FOR SELECT TO anon
  USING (is_published AND deleted_at IS NULL);
CREATE POLICY faqs_staff_read
  ON public.faqs FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY faqs_staff_insert
  ON public.faqs FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY faqs_staff_update
  ON public.faqs FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY dhamma_quotes_public_read
  ON public.dhamma_quotes FOR SELECT TO anon
  USING (
    is_published
    AND deleted_at IS NULL
    AND display_date = (
      SELECT COALESCE(
        (now() AT TIME ZONE settings.timezone)::date,
        (now() AT TIME ZONE 'Asia/Jakarta')::date
      )
      FROM public.site_settings AS settings
      WHERE settings.id IS TRUE
    )
  );
CREATE POLICY dhamma_quotes_staff_read
  ON public.dhamma_quotes FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());
CREATE POLICY dhamma_quotes_staff_insert
  ON public.dhamma_quotes FOR INSERT TO authenticated
  WITH CHECK (private.is_editor_or_owner_aal2());
CREATE POLICY dhamma_quotes_staff_update
  ON public.dhamma_quotes FOR UPDATE TO authenticated
  USING (private.is_editor_or_owner_aal2())
  WITH CHECK (private.is_editor_or_owner_aal2());

CREATE POLICY donation_methods_public_read
  ON public.donation_methods FOR SELECT TO anon
  USING (is_published AND deleted_at IS NULL);
CREATE POLICY donation_methods_staff_read
  ON public.donation_methods FOR SELECT TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND is_published
      AND deleted_at IS NULL
    )
  );
CREATE POLICY donation_methods_owner_insert
  ON public.donation_methods FOR INSERT TO authenticated
  WITH CHECK (private.is_owner_aal2());
CREATE POLICY donation_methods_owner_update
  ON public.donation_methods FOR UPDATE TO authenticated
  USING (private.is_owner_aal2())
  WITH CHECK (private.is_owner_aal2());

CREATE POLICY content_revisions_staff_read
  ON public.content_revisions FOR SELECT TO authenticated
  USING (private.can_manage_revision(entity_table, entity_id));

CREATE POLICY redirects_public_read
  ON public.redirects FOR SELECT TO anon
  USING (true);
CREATE POLICY redirects_staff_read
  ON public.redirects FOR SELECT TO authenticated
  USING (private.is_active_staff_aal2());

CREATE POLICY audit_logs_owner_read
  ON public.audit_logs FOR SELECT TO authenticated
  USING (private.is_owner_aal2());

GRANT DELETE ON public.media TO authenticated;
