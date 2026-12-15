ALTER TABLE public.posts
  ADD COLUMN seo_title text NOT NULL DEFAULT '',
  ADD COLUMN seo_description text NOT NULL DEFAULT '';

ALTER TABLE public.events
  ADD COLUMN seo_title text NOT NULL DEFAULT '',
  ADD COLUMN seo_description text NOT NULL DEFAULT '';

ALTER TABLE public.programs
  ADD COLUMN seo_title text NOT NULL DEFAULT '',
  ADD COLUMN seo_description text NOT NULL DEFAULT '';

ALTER TABLE public.announcements
  ADD COLUMN severity text NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'warning', 'urgent'));

ALTER TABLE public.schedules
  ADD COLUMN category text NOT NULL DEFAULT 'Lainnya';
