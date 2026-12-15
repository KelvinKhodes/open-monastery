ALTER TABLE public.media
  DROP CONSTRAINT media_storage_bucket_check,
  ADD CONSTRAINT media_storage_bucket_check CHECK (
    storage_bucket IN (
      'site-media-private',
      'site-media-public',
      'public-images',
      'private-donations'
    )
  ),
  ADD COLUMN caption text NOT NULL DEFAULT '';

ALTER TABLE public.gallery_albums
  ADD COLUMN cover_media_id uuid NULL REFERENCES public.media(id) ON DELETE RESTRICT;

CREATE INDEX gallery_albums_cover_media_idx
  ON public.gallery_albums (cover_media_id)
  WHERE cover_media_id IS NOT NULL;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) VALUES
  (
    'public-images',
    'public-images',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'private-donations',
    'private-donations',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION private.is_published_donation_media(target_media_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.donation_methods AS method
    WHERE method.qr_media_id = target_media_id
      AND method.is_published
      AND method.deleted_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION private.is_published_donation_media(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_published_donation_media(uuid) TO authenticated;

DROP POLICY media_public_read ON public.media;
CREATE POLICY media_public_read
  ON public.media FOR SELECT TO anon
  USING (
    (
      storage_bucket IN ('site-media-public', 'public-images')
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
          SELECT 1 FROM public.gallery_albums AS album
          WHERE album.cover_media_id = media.id
            AND album.is_published
            AND album.published_at <= now()
            AND album.deleted_at IS NULL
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
      )
    )
    OR (
      storage_bucket = 'private-donations'
      AND EXISTS (
        SELECT 1 FROM public.donation_methods AS method
        WHERE method.qr_media_id = media.id
          AND method.is_published
          AND method.deleted_at IS NULL
      )
    )
  );

DROP POLICY media_staff_read ON public.media;
CREATE POLICY media_staff_read
  ON public.media FOR SELECT TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND (
        storage_bucket <> 'private-donations'
        OR private.is_published_donation_media(id)
      )
    )
  );

DROP POLICY media_staff_insert ON public.media;
CREATE POLICY media_staff_insert
  ON public.media FOR INSERT TO authenticated
  WITH CHECK (
    private.is_active_staff_aal2()
    AND uploaded_by = auth.uid()
    AND (storage_bucket <> 'private-donations' OR private.is_owner_aal2())
  );

DROP POLICY media_staff_update ON public.media;
CREATE POLICY media_staff_update
  ON public.media FOR UPDATE TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND storage_bucket <> 'private-donations'
    )
  )
  WITH CHECK (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND storage_bucket <> 'private-donations'
    )
  );

DROP POLICY media_staff_delete ON public.media;
CREATE POLICY media_staff_delete
  ON public.media FOR DELETE TO authenticated
  USING (
    private.is_owner_aal2()
    OR (
      private.is_active_staff_aal2()
      AND storage_bucket <> 'private-donations'
    )
  );

CREATE POLICY phase6_public_images_read
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'public-images');

CREATE POLICY phase6_public_images_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'public-images'
    AND private.is_active_staff_aal2()
    AND owner_id = auth.uid()::text
    AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp')
    AND COALESCE(metadata ->> 'size', '') ~ '^[0-9]+$'
    AND (metadata ->> 'size')::bigint BETWEEN 1 AND 10485760
  );

CREATE POLICY phase6_public_images_delete_unreferenced
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'public-images'
    AND private.is_active_staff_aal2()
    AND NOT EXISTS (
      SELECT 1 FROM public.media
      WHERE id::text = split_part(name, '/', 1)
    )
  );

CREATE POLICY phase6_donations_published_read
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'private-donations'
    AND EXISTS (
      SELECT 1
      FROM public.media AS asset
      JOIN public.donation_methods AS method ON method.qr_media_id = asset.id
      WHERE asset.storage_bucket = 'private-donations'
        AND asset.storage_path = storage.objects.name
        AND method.is_published
        AND method.deleted_at IS NULL
    )
  );

CREATE POLICY phase6_donations_owner_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'private-donations'
    AND private.is_owner_aal2()
    AND owner_id = auth.uid()::text
    AND name ~ '^donations/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp')
    AND COALESCE(metadata ->> 'size', '') ~ '^[0-9]+$'
    AND (metadata ->> 'size')::bigint BETWEEN 1 AND 10485760
  );

CREATE POLICY phase6_donations_owner_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'private-donations'
    AND private.is_owner_aal2()
    AND NOT EXISTS (
      SELECT 1 FROM public.media
      WHERE id::text = split_part(name, '/', 3)
    )
  );
