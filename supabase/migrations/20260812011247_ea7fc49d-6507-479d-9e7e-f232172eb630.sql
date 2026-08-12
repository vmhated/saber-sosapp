
-- ENUMS
CREATE TYPE public.platform_role AS ENUM ('student','editor','moderator','super_admin');
CREATE TYPE public.content_status AS ENUM ('draft','in_review','approved','published','rejected');
CREATE TYPE public.emergency_level AS ENUM ('critical','emergency','attention','basic');
CREATE TYPE public.lesson_kind AS ENUM ('text','video','pdf');

-- ROLES
CREATE TABLE public.platform_user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.platform_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.platform_user_roles TO authenticated;
GRANT ALL ON public.platform_user_roles TO service_role;
ALTER TABLE public.platform_user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_platform_role(_user_id uuid, _roles public.platform_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_user_roles WHERE user_id = _user_id AND role = ANY(_roles));
$$;

CREATE POLICY "roles self or staff read" ON public.platform_user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_platform_role(auth.uid(), ARRAY['super_admin','moderator']::public.platform_role[]));
CREATE POLICY "roles super admin manage" ON public.platform_user_roles FOR ALL TO authenticated
  USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]))
  WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

-- give every new user the student role
CREATE OR REPLACE FUNCTION public.handle_new_platform_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.platform_user_roles (user_id, role) VALUES (new.id, 'student')
  ON CONFLICT DO NOTHING;
  RETURN new;
END;
$$;

-- helper predicates
CREATE OR REPLACE FUNCTION public.is_content_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_platform_role(auth.uid(), ARRAY['editor','moderator','super_admin']::public.platform_role[]);
$$;
CREATE OR REPLACE FUNCTION public.is_publisher()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_platform_role(auth.uid(), ARRAY['moderator','super_admin']::public.platform_role[]);
$$;

-- MODULES
CREATE TABLE public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text,
  description text,
  icon text DEFAULT 'BookOpen',
  order_index integer NOT NULL DEFAULT 0,
  status public.content_status NOT NULL DEFAULT 'draft',
  estimated_minutes integer NOT NULL DEFAULT 30,
  created_by uuid REFERENCES auth.users(id),
  reviewed_by uuid REFERENCES auth.users(id),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.modules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.modules TO authenticated;
GRANT ALL ON public.modules TO service_role;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "modules public read" ON public.modules FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "modules staff read" ON public.modules FOR SELECT TO authenticated USING (public.is_content_staff());
CREATE POLICY "modules staff write" ON public.modules FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "modules staff update" ON public.modules FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "modules admin delete" ON public.modules FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER modules_updated BEFORE UPDATE ON public.modules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LESSONS
CREATE TABLE public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  description text,
  objective text,
  kind public.lesson_kind NOT NULL DEFAULT 'text',
  content_md text,
  video_url text,
  video_duration_seconds integer,
  pdf_url text,
  cover_url text,
  materials jsonb NOT NULL DEFAULT '[]'::jsonb,
  order_index integer NOT NULL DEFAULT 0,
  status public.content_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_id, slug)
);
GRANT SELECT ON public.lessons TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lessons TO authenticated;
GRANT ALL ON public.lessons TO service_role;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lessons public read" ON public.lessons FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "lessons staff read" ON public.lessons FOR SELECT TO authenticated USING (public.is_content_staff());
CREATE POLICY "lessons staff write" ON public.lessons FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "lessons staff update" ON public.lessons FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "lessons admin delete" ON public.lessons FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER lessons_updated BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LESSON PROGRESS
CREATE TABLE public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  seconds_spent integer NOT NULL DEFAULT 0,
  video_position_seconds integer NOT NULL DEFAULT 0,
  reached_end boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_progress TO authenticated;
GRANT ALL ON public.lesson_progress TO service_role;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progress owner all" ON public.lesson_progress FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "progress staff read" ON public.lesson_progress FOR SELECT TO authenticated USING (public.is_publisher());
CREATE TRIGGER lesson_progress_updated BEFORE UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- QUESTIONS
CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL DEFAULT 0,
  explanation text,
  category text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "questions read" ON public.questions FOR SELECT TO authenticated USING (active OR public.is_content_staff());
CREATE POLICY "questions staff write" ON public.questions FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "questions staff update" ON public.questions FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "questions staff delete" ON public.questions FOR DELETE TO authenticated USING (public.is_content_staff());
CREATE TRIGGER questions_updated BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- QUIZ ATTEMPTS
CREATE TABLE public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL DEFAULT 1,
  score numeric NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  total_count integer NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "attempts owner read" ON public.quiz_attempts FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_publisher());
CREATE POLICY "attempts owner insert" ON public.quiz_attempts FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- QUICK REFERENCE
CREATE TABLE public.quick_reference (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  level public.emergency_level NOT NULL DEFAULT 'attention',
  summary text NOT NULL,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
  status public.content_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.quick_reference TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_reference TO authenticated;
GRANT ALL ON public.quick_reference TO service_role;
ALTER TABLE public.quick_reference ENABLE ROW LEVEL SECURITY;
CREATE POLICY "qr public read" ON public.quick_reference FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "qr staff read" ON public.quick_reference FOR SELECT TO authenticated USING (public.is_content_staff());
CREATE POLICY "qr staff write" ON public.quick_reference FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "qr staff update" ON public.quick_reference FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "qr admin delete" ON public.quick_reference FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER qr_updated BEFORE UPDATE ON public.quick_reference FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- TIPS
CREATE TABLE public.tips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  category text,
  tags text[] NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tips TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tips TO authenticated;
GRANT ALL ON public.tips TO service_role;
ALTER TABLE public.tips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tips public read" ON public.tips FOR SELECT TO anon, authenticated USING (active OR public.is_content_staff());
CREATE POLICY "tips staff write" ON public.tips FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "tips staff update" ON public.tips FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "tips staff delete" ON public.tips FOR DELETE TO authenticated USING (public.is_content_staff());
CREATE TRIGGER tips_updated BEFORE UPDATE ON public.tips FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- CERTIFICATES
CREATE TABLE public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id uuid REFERENCES public.modules(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'module',
  score numeric NOT NULL DEFAULT 0,
  hours numeric NOT NULL DEFAULT 0,
  issued_at timestamptz NOT NULL DEFAULT now(),
  code text NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  UNIQUE (user_id, module_id, kind)
);
GRANT SELECT, INSERT ON public.certificates TO authenticated;
GRANT ALL ON public.certificates TO service_role;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "certificates owner read" ON public.certificates FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_publisher());
CREATE POLICY "certificates owner insert" ON public.certificates FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- CONTENT REVIEWS
CREATE TABLE public.content_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  entity_id uuid NOT NULL,
  entity_title text,
  action text NOT NULL,
  notes text,
  actor uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.content_reviews TO authenticated;
GRANT ALL ON public.content_reviews TO service_role;
ALTER TABLE public.content_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews staff read" ON public.content_reviews FOR SELECT TO authenticated USING (public.is_content_staff());
CREATE POLICY "reviews staff insert" ON public.content_reviews FOR INSERT TO authenticated WITH CHECK (public.is_content_staff() AND actor = auth.uid());

-- CONTENT VIEWS (metrics)
CREATE TABLE public.content_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity text NOT NULL,
  entity_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.content_views TO authenticated;
GRANT ALL ON public.content_views TO service_role;
ALTER TABLE public.content_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "views insert self" ON public.content_views FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "views staff read" ON public.content_views FOR SELECT TO authenticated USING (public.is_publisher());

CREATE INDEX ON public.lessons (module_id, order_index);
CREATE INDEX ON public.lesson_progress (user_id, module_id);
CREATE INDEX ON public.questions (module_id) WHERE active;
CREATE INDEX ON public.content_views (entity, entity_id);
