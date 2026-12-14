SET session_replication_role = replica;

INSERT INTO public.site_settings (
  id,
  site_name,
  tagline,
  address,
  phone,
  contact_email,
  social_links,
  theme_preset,
  timezone,
  locale,
  seo_title,
  seo_description
) VALUES (
  true,
  'Vihara Manggala Utama',
  'Ruang belajar, berlatih, dan bertumbuh bersama',
  'Jl. Kenanga No. 8, Sukamaju, Bandung',
  '+62 22 5550 0188',
  'sahabat@manggala-utama.example',
  '[]'::jsonb,
  'manggala',
  'Asia/Jakarta',
  'id-ID',
  'Vihara Manggala Utama | Bandung',
  'Informasi kegiatan, jadwal puja bakti, dan program Vihara Manggala Utama.'
)
ON CONFLICT (id) DO UPDATE SET
  site_name = EXCLUDED.site_name,
  tagline = EXCLUDED.tagline,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  contact_email = EXCLUDED.contact_email,
  social_links = EXCLUDED.social_links,
  theme_preset = EXCLUDED.theme_preset,
  timezone = EXCLUDED.timezone,
  locale = EXCLUDED.locale,
  seo_title = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description;

INSERT INTO public.about_page (
  id,
  title,
  lead,
  body,
  is_published
) VALUES (
  true,
  'Tentang Vihara',
  'Tempat berlatih ketenangan dan kepedulian di tengah kehidupan sehari-hari.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Vihara Manggala Utama adalah komunitas belajar dan praktik Dhamma yang terbuka bagi masyarakat. Kegiatan kami mencakup puja bakti, meditasi, dan pendidikan untuk keluarga."}]}]}'::jsonb,
  true
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  lead = EXCLUDED.lead,
  body = EXCLUDED.body,
  is_published = EXCLUDED.is_published;

INSERT INTO public.schedules (
  id,
  label,
  details,
  day_of_week,
  start_time,
  end_time,
  location,
  is_published,
  sort_order,
  created_by,
  updated_by
) VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'Puja bakti mingguan',
    'Puja bakti dan pembacaan paritta dalam Bahasa Indonesia.',
    7,
    '09:00',
    '10:30',
    'Aula utama',
    true,
    1,
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Meditasi bersama',
    'Latihan meditasi duduk untuk pemula dan peserta berpengalaman.',
    3,
    '19:00',
    '20:00',
    'Ruang Dhamma',
    true,
    2,
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  )
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  details = EXCLUDED.details,
  day_of_week = EXCLUDED.day_of_week,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  location = EXCLUDED.location,
  is_published = EXCLUDED.is_published,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.faqs (
  id,
  question,
  answer,
  sort_order,
  is_published,
  created_by,
  updated_by
) VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    'Apakah kegiatan terbuka untuk pengunjung baru?',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Ya. Pengunjung baru dipersilakan hadir dan dapat bertanya kepada petugas sebelum kegiatan dimulai."}]}]}'::jsonb,
    1,
    true,
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Apa yang sebaiknya dikenakan saat berkunjung?',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Kenakan pakaian yang sopan dan nyaman. Alas kaki dapat dilepas sebelum memasuki ruang puja."}]}]}'::jsonb,
    2,
    true,
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  )
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answer = EXCLUDED.answer,
  sort_order = EXCLUDED.sort_order,
  is_published = EXCLUDED.is_published;

INSERT INTO public.dhamma_quotes (
  id,
  quote_text,
  source_reference,
  display_date,
  is_published,
  created_by,
  updated_by
) VALUES (
  '30000000-0000-4000-8000-000000000001',
  'Hatred is never appeased by hatred in this world. By non-hatred alone is hatred appeased. This is a law eternal.',
  'Dhammapada 1.5',
  current_date,
  true,
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (id) DO UPDATE SET
  quote_text = EXCLUDED.quote_text,
  source_reference = EXCLUDED.source_reference,
  display_date = EXCLUDED.display_date,
  is_published = EXCLUDED.is_published;

INSERT INTO public.posts (
  id,
  type,
  title,
  slug,
  excerpt,
  body,
  author_display_name,
  status,
  published_at,
  created_by,
  updated_by
) VALUES
  (
    '40000000-0000-4000-8000-000000000001',
    'news',
    'Kelas Dhamma keluarga dimulai bulan ini',
    'kelas-dhamma-keluarga',
    'Kegiatan bulanan untuk belajar nilai kepedulian dan kebijaksanaan bersama keluarga.',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Kelas Dhamma keluarga mengajak anak dan orang tua belajar melalui cerita, diskusi, dan kegiatan sederhana. Pertemuan pertama berlangsung di aula utama."}]}]}'::jsonb,
    'Tim Pendidikan',
    'published',
    now(),
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    'article',
    'Menumbuhkan perhatian dalam kegiatan sehari-hari',
    'perhatian-dalam-keseharian',
    'Latihan perhatian dapat dimulai dari kegiatan kecil yang dilakukan dengan tenang.',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Saat menyapu, berjalan, atau menyiapkan makanan, kita dapat berhenti sejenak untuk mengenali apa yang sedang dilakukan. Latihan sederhana ini membantu membawa perhatian ke saat ini."}]}]}'::jsonb,
    'Redaksi Vihara',
    'published',
    now(),
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  )
ON CONFLICT (id) DO UPDATE SET
  type = EXCLUDED.type,
  title = EXCLUDED.title,
  slug = EXCLUDED.slug,
  excerpt = EXCLUDED.excerpt,
  body = EXCLUDED.body,
  author_display_name = EXCLUDED.author_display_name,
  status = EXCLUDED.status,
  published_at = EXCLUDED.published_at;

INSERT INTO public.events (
  id,
  title,
  slug,
  summary,
  body,
  starts_at,
  ends_at,
  venue,
  address,
  status,
  published_at,
  created_by,
  updated_by
) VALUES (
  '50000000-0000-4000-8000-000000000001',
  'Puja bakti Waisak bersama',
  'puja-bakti-waisak-bersama',
  'Puja bakti dan sesi berbagi untuk keluarga dan warga sekitar.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Mari berkumpul untuk puja bakti, meditasi singkat, dan kegiatan kebersamaan. Pengunjung baru dipersilakan hadir."}]}]}'::jsonb,
  (current_date + time '09:00') AT TIME ZONE 'Asia/Jakarta',
  (current_date + time '11:30') AT TIME ZONE 'Asia/Jakarta',
  'Aula utama Vihara Manggala Utama',
  'Jl. Kenanga No. 8, Sukamaju, Bandung',
  'published',
  now(),
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  slug = EXCLUDED.slug,
  summary = EXCLUDED.summary,
  body = EXCLUDED.body,
  starts_at = EXCLUDED.starts_at,
  ends_at = EXCLUDED.ends_at,
  venue = EXCLUDED.venue,
  address = EXCLUDED.address,
  status = EXCLUDED.status,
  published_at = EXCLUDED.published_at;

INSERT INTO public.programs (
  id,
  title,
  slug,
  summary,
  body,
  schedule_label,
  location,
  sort_order,
  status,
  published_at,
  created_by,
  updated_by
) VALUES (
  '60000000-0000-4000-8000-000000000001',
  'Meditasi untuk pemula',
  'meditasi-untuk-pemula',
  'Pengenalan meditasi duduk dan latihan perhatian dengan panduan.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Program ini memperkenalkan postur duduk, perhatian pada napas, dan cara berlatih dengan nyaman. Tidak diperlukan pengalaman sebelumnya."}]}]}'::jsonb,
  'Rabu, pukul 19.00',
  'Ruang Dhamma',
  1,
  'published',
  now(),
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  slug = EXCLUDED.slug,
  summary = EXCLUDED.summary,
  body = EXCLUDED.body,
  schedule_label = EXCLUDED.schedule_label,
  location = EXCLUDED.location,
  sort_order = EXCLUDED.sort_order,
  status = EXCLUDED.status,
  published_at = EXCLUDED.published_at;

SET session_replication_role = origin;
