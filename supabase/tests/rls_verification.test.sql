BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT extensions.plan(14);

SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, display_name, is_active) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'editor', 'Editor Aktif Uji', true),
  ('a0000000-0000-4000-8000-000000000002', 'editor', 'Editor Nonaktif Uji', false),
  ('a0000000-0000-4000-8000-000000000003', 'owner', 'Pemilik Uji', true);
SET LOCAL session_replication_role = origin;

SELECT extensions.ok(
  (
    SELECT count(*) = 17
    FROM pg_catalog.pg_class AS relation
    JOIN pg_catalog.pg_namespace AS namespace
      ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'public'
      AND relation.relname = ANY (ARRAY[
      'profiles', 'site_settings', 'about_page', 'posts', 'events',
      'programs', 'gallery_albums', 'gallery_items', 'media', 'schedules',
      'announcements', 'faqs', 'dhamma_quotes', 'donation_methods',
      'content_revisions', 'redirects', 'audit_logs'
    ]::name[])
      AND relation.relrowsecurity
  ),
  'RLS is enabled on every application table'
);

SELECT extensions.is(
  (
    SELECT count(*)::integer
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND 'anon'::name = ANY (roles)
  ),
  14,
  'Anonymous policies exist only for the documented public-read tables'
);

SELECT extensions.ok(
  NOT EXISTS (
    SELECT 1
    FROM unnest(ARRAY[
      'profiles', 'site_settings', 'about_page', 'posts', 'events',
      'programs', 'gallery_albums', 'gallery_items', 'media', 'schedules',
      'announcements', 'faqs', 'dhamma_quotes', 'donation_methods',
      'content_revisions', 'redirects', 'audit_logs'
    ]) AS expected(table_name)
    WHERE has_table_privilege(
      'anon', format('public.%I', expected.table_name), 'INSERT'
    )
      OR has_table_privilege(
        'anon', format('public.%I', expected.table_name), 'UPDATE'
      )
      OR has_table_privilege(
        'anon', format('public.%I', expected.table_name), 'DELETE'
      )
  ),
  'Anonymous has no table write privileges'
);

SELECT extensions.ok(
  NOT has_table_privilege('anon', 'public.profiles', 'SELECT')
  AND NOT has_table_privilege('anon', 'public.content_revisions', 'SELECT')
  AND NOT has_table_privilege('anon', 'public.audit_logs', 'SELECT'),
  'Profiles, revisions, and audit history are not anonymously readable'
);

SELECT extensions.ok(
  NOT EXISTS (
    SELECT 1
    FROM unnest(ARRAY[
      'profiles', 'site_settings', 'about_page', 'posts', 'events',
      'programs', 'gallery_albums', 'gallery_items', 'media', 'schedules',
      'announcements', 'faqs', 'dhamma_quotes', 'donation_methods',
      'content_revisions', 'redirects', 'audit_logs'
    ]) AS expected(table_name)
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_policies AS policy
      WHERE policy.schemaname = 'public'
        AND policy.tablename = expected.table_name
        AND 'authenticated'::name = ANY (policy.roles)
    )
  ),
  'Every application table has an explicit authenticated policy'
);

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}',
  true
);
SELECT extensions.is(
  private.is_active_staff_aal2(),
  false,
  'An active editor with AAL1 is denied'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}',
  true
);
SELECT extensions.is(
  private.is_active_staff_aal2(),
  true,
  'An active editor with AAL2 is accepted'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}',
  true
);
SELECT extensions.is(
  private.is_active_staff_aal2(),
  false,
  'A disabled editor is denied even with AAL2'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}',
  true
);
SELECT extensions.is(
  private.is_owner_aal2(),
  false,
  'An owner with AAL1 is denied'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}',
  true
);
SELECT extensions.is(
  private.is_owner_aal2(),
  true,
  'An active owner with AAL2 is accepted'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}',
  true
);
SELECT extensions.is(
  private.is_active_staff_aal2(),
  false,
  'An authenticated user without a profile is denied'
);
RESET ROLE;

SELECT extensions.ok(
  (
    SELECT relrowsecurity
    FROM pg_catalog.pg_class AS relation
    JOIN pg_catalog.pg_namespace AS namespace
      ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'storage'
      AND relation.relname = 'objects'
  ),
  'Storage object access is protected by RLS'
);

SELECT extensions.ok(
  (
    SELECT count(*) = 2
      AND bool_and(file_size_limit = 10485760)
      AND bool_and(
        (id = 'site-media-private' AND NOT public)
        OR (id = 'site-media-public' AND public)
      )
      AND bool_and(
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
      )
    FROM storage.buckets
    WHERE id IN ('site-media-private', 'site-media-public')
  ),
  'Both image buckets use the 10 MiB JPEG/PNG/WebP restriction'
);

SELECT extensions.ok(
  (
    SELECT count(*) = 2
      AND bool_and(file_size_limit = 10485760)
      AND bool_and(
        (id = 'public-images' AND public)
        OR (id = 'private-donations' AND NOT public)
      )
      AND bool_and(
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
      )
    FROM storage.buckets
    WHERE id IN ('public-images', 'private-donations')
  ),
  'Phase 6 image buckets use the required visibility and upload restrictions'
);

SELECT * FROM extensions.finish();
ROLLBACK;
