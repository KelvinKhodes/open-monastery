INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) VALUES
  (
    'site-media-private',
    'site-media-private',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'site-media-public',
    'site-media-public',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON storage.objects FROM PUBLIC, anon, authenticated;
GRANT SELECT ON storage.objects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

CREATE POLICY site_media_public_read
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'site-media-public');

CREATE POLICY site_media_private_staff_read
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'site-media-private'
    AND private.is_active_staff_aal2()
    AND (
      private.is_owner_aal2()
      OR left(name, 10) <> 'donations/'
    )
  );

CREATE POLICY site_media_staff_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('site-media-private', 'site-media-public')
    AND private.is_active_staff_aal2()
    AND owner_id = auth.uid()::text
    AND name ~ '^(site|about|posts|events|programs|gallery|donations)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp')
    AND COALESCE(metadata ->> 'size', '') ~ '^[0-9]+$'
    AND (metadata ->> 'size')::bigint BETWEEN 1 AND 10485760
    AND (
      private.is_owner_aal2()
      OR left(name, 10) <> 'donations/'
    )
  );

CREATE POLICY site_media_staff_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('site-media-private', 'site-media-public')
    AND private.is_active_staff_aal2()
    AND (
      private.is_owner_aal2()
      OR (
        owner_id = auth.uid()::text
        AND left(name, 10) <> 'donations/'
      )
    )
  )
  WITH CHECK (
    bucket_id IN ('site-media-private', 'site-media-public')
    AND private.is_active_staff_aal2()
    AND owner_id = auth.uid()::text
    AND name ~ '^(site|about|posts|events|programs|gallery|donations)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp')
    AND COALESCE(metadata ->> 'size', '') ~ '^[0-9]+$'
    AND (metadata ->> 'size')::bigint BETWEEN 1 AND 10485760
    AND (
      private.is_owner_aal2()
      OR left(name, 10) <> 'donations/'
    )
  );

CREATE POLICY site_media_staff_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('site-media-private', 'site-media-public')
    AND private.is_active_staff_aal2()
    AND (
      private.is_owner_aal2()
      OR (
        owner_id = auth.uid()::text
        AND left(name, 10) <> 'donations/'
      )
    )
  );
