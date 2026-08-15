-- content_history table
CREATE TABLE IF NOT EXISTS public.content_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type text NOT NULL,
    entity_id uuid NOT NULL,
    user_id uuid NOT NULL REFERENCES auth.users(id),
    change_type text NOT NULL,
    snapshot jsonb NOT NULL,
    summary text,
    created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.content_history TO authenticated;
GRANT ALL ON public.content_history TO service_role;
ALTER TABLE public.content_history ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'history staff read') THEN
        CREATE POLICY "history staff read" ON public.content_history FOR SELECT TO authenticated
          USING (public.is_content_staff());
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'history staff write') THEN
        CREATE POLICY "history staff write" ON public.content_history FOR INSERT TO authenticated
          WITH CHECK (public.is_content_staff());
    END IF;
END $$;

-- Update RLS for educational tables to allow super_admin full control
-- Modules
DO $$ BEGIN
    DROP POLICY IF EXISTS "modules staff write" ON public.modules;
    CREATE POLICY "modules staff write" ON public.modules FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
    
    DROP POLICY IF EXISTS "modules staff update" ON public.modules;
    CREATE POLICY "modules staff update" ON public.modules FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
    
    DROP POLICY IF EXISTS "modules staff delete" ON public.modules;
    DROP POLICY IF EXISTS "modules admin delete" ON public.modules;
    CREATE POLICY "modules staff delete" ON public.modules FOR DELETE TO authenticated USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));
END $$;

-- Lessons
DO $$ BEGIN
    DROP POLICY IF EXISTS "lessons staff write" ON public.lessons;
    CREATE POLICY "lessons staff write" ON public.lessons FOR INSERT TO authenticated WITH CHECK (public.is_content_staff());
    
    DROP POLICY IF EXISTS "lessons staff update" ON public.lessons;
    CREATE POLICY "lessons staff update" ON public.lessons FOR UPDATE TO authenticated USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
    
    DROP POLICY IF EXISTS "lessons staff delete" ON public.lessons;
    DROP POLICY IF EXISTS "lessons admin delete" ON public.lessons;
    CREATE POLICY "lessons staff delete" ON public.lessons FOR DELETE TO authenticated USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));
END $$;

-- Activities
DO $$ BEGIN
    DROP POLICY IF EXISTS "activities readable" ON public.lesson_activities;
    DROP POLICY IF EXISTS "activities staff read" ON public.lesson_activities;
    CREATE POLICY "activities staff read" ON public.lesson_activities FOR SELECT TO authenticated
    USING (public.is_content_staff());
    
    DROP POLICY IF EXISTS "activities staff manage" ON public.lesson_activities;
    CREATE POLICY "activities staff manage" ON public.lesson_activities FOR ALL TO authenticated 
      USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
END $$;

-- Situations
DO $$ BEGIN
    DROP POLICY IF EXISTS "situations readable" ON public.lesson_situations;
    DROP POLICY IF EXISTS "situations staff manage" ON public.lesson_situations;
    CREATE POLICY "situations staff manage" ON public.lesson_situations FOR ALL TO authenticated 
      USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
END $$;

-- Reviews
DO $$ BEGIN
    DROP POLICY IF EXISTS "module reviews readable" ON public.module_reviews;
    DROP POLICY IF EXISTS "module reviews staff manage" ON public.module_reviews;
    CREATE POLICY "module reviews staff manage" ON public.module_reviews FOR ALL TO authenticated 
      USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
END $$;

-- References
DO $$ BEGIN
    DROP POLICY IF EXISTS "references readable" ON public.content_references;
    DROP POLICY IF EXISTS "references staff manage" ON public.content_references;
    CREATE POLICY "references staff manage" ON public.content_references FOR ALL TO authenticated 
      USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
END $$;

-- Questions
DO $$ BEGIN
    DROP POLICY IF EXISTS "questions staff read" ON public.questions;
    DROP POLICY IF EXISTS "questions staff write" ON public.questions;
    DROP POLICY IF EXISTS "questions staff update" ON public.questions;
    DROP POLICY IF EXISTS "questions staff delete" ON public.questions;
    DROP POLICY IF EXISTS "questions staff manage" ON public.questions;
    CREATE POLICY "questions staff manage" ON public.questions FOR ALL TO authenticated 
      USING (public.is_content_staff()) WITH CHECK (public.is_content_staff());
END $$;
