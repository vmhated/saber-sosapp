-- 1. Módulos
ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'basico',
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS cover_url text;

-- 2. Aulas
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS required_steps jsonb NOT NULL DEFAULT '["video","situations","content","pdf"]'::jsonb,
  ADD COLUMN IF NOT EXISTS pdf_pages integer;

-- 3. Questões
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS context text,
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'medio',
  ADD COLUMN IF NOT EXISTS reference text;

-- 4. Situações ilustradas
CREATE TABLE IF NOT EXISTS public.lesson_situations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  scenario text NOT NULL,
  image_url text,
  elements jsonb NOT NULL DEFAULT '[]'::jsonb,
  explanation text,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_situations TO authenticated;
GRANT SELECT ON public.lesson_situations TO anon;
GRANT ALL ON public.lesson_situations TO service_role;
ALTER TABLE public.lesson_situations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "situations readable" ON public.lesson_situations FOR SELECT USING (true);
CREATE POLICY "situations staff insert" ON public.lesson_situations FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "situations staff update" ON public.lesson_situations FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "situations publisher delete" ON public.lesson_situations FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER set_lesson_situations_updated_at BEFORE UPDATE ON public.lesson_situations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Atividades de aplicação
CREATE TABLE IF NOT EXISTS public.lesson_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  context text,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL DEFAULT 0,
  explanation text,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_activities TO authenticated;
GRANT SELECT ON public.lesson_activities TO anon;
GRANT ALL ON public.lesson_activities TO service_role;
ALTER TABLE public.lesson_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activities readable" ON public.lesson_activities FOR SELECT USING (true);
CREATE POLICY "activities staff insert" ON public.lesson_activities FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "activities staff update" ON public.lesson_activities FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "activities publisher delete" ON public.lesson_activities FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER set_lesson_activities_updated_at BEFORE UPDATE ON public.lesson_activities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Revisão do módulo
CREATE TABLE IF NOT EXISTS public.module_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL UNIQUE REFERENCES public.modules(id) ON DELETE CASCADE,
  summary text,
  key_concepts jsonb NOT NULL DEFAULT '[]'::jsonb,
  key_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  common_mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
  algorithm jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.module_reviews TO authenticated;
GRANT SELECT ON public.module_reviews TO anon;
GRANT ALL ON public.module_reviews TO service_role;
ALTER TABLE public.module_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "module reviews readable" ON public.module_reviews FOR SELECT USING (true);
CREATE POLICY "module reviews staff insert" ON public.module_reviews FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "module reviews staff update" ON public.module_reviews FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "module reviews publisher delete" ON public.module_reviews FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER set_module_reviews_updated_at BEFORE UPDATE ON public.module_reviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Referências científicas
CREATE TABLE IF NOT EXISTS public.content_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  entity_id uuid NOT NULL,
  source text,
  title text NOT NULL,
  organization text,
  year integer,
  url text,
  last_reviewed_at date,
  reviewed_by text,
  status content_status NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_references_entity_idx ON public.content_references (entity, entity_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_references TO authenticated;
GRANT SELECT ON public.content_references TO anon;
GRANT ALL ON public.content_references TO service_role;
ALTER TABLE public.content_references ENABLE ROW LEVEL SECURITY;
CREATE POLICY "references readable" ON public.content_references FOR SELECT USING (true);
CREATE POLICY "references staff insert" ON public.content_references FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
CREATE POLICY "references staff update" ON public.content_references FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
CREATE POLICY "references publisher delete" ON public.content_references FOR DELETE TO authenticated USING (public.is_publisher());
CREATE TRIGGER set_content_references_updated_at BEFORE UPDATE ON public.content_references FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Progresso por etapa da aula
CREATE TABLE IF NOT EXISTS public.lesson_step_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  step text NOT NULL,
  seconds_spent integer NOT NULL DEFAULT 0,
  pages_read integer NOT NULL DEFAULT 0,
  total_pages integer,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id, step)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_step_progress TO authenticated;
GRANT ALL ON public.lesson_step_progress TO service_role;
ALTER TABLE public.lesson_step_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own step progress" ON public.lesson_step_progress FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "staff read step progress" ON public.lesson_step_progress FOR SELECT TO authenticated USING (public.is_content_staff());
CREATE TRIGGER set_lesson_step_progress_updated_at BEFORE UPDATE ON public.lesson_step_progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();