-- 1. Expand Modules Table
ALTER TABLE public.modules
ADD COLUMN IF NOT EXISTS objectives JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS level TEXT DEFAULT 'basic',
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS cover_url TEXT,
ADD COLUMN IF NOT EXISTS intro_text TEXT,
ADD COLUMN IF NOT EXISTS additional_info TEXT,
ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]';

-- 2. Expand Lessons Table
ALTER TABLE public.lessons
ADD COLUMN IF NOT EXISTS objective TEXT,
ADD COLUMN IF NOT EXISTS cover_url TEXT,
ADD COLUMN IF NOT EXISTS is_required BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS availability TEXT DEFAULT 'immediate';

-- 3. Create Lesson Sections Table (for dynamic sections)
CREATE TABLE IF NOT EXISTS public.lesson_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL, -- video, content, situations, pdf, gallery, etc.
    title TEXT,
    description TEXT,
    order_index INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    is_required BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_sections TO authenticated;
GRANT ALL ON public.lesson_sections TO service_role;
ALTER TABLE public.lesson_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to lesson_sections"
ON public.lesson_sections FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Students can view active lesson_sections"
ON public.lesson_sections FOR SELECT
TO authenticated
USING (is_active = true);

-- 4. Create Lesson Subtopics Table (for rich text content)
CREATE TABLE IF NOT EXISTS public.lesson_subtopics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES public.lesson_sections(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    content_md TEXT,
    image_url TEXT,
    order_index INTEGER DEFAULT 0,
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_subtopics TO authenticated;
GRANT ALL ON public.lesson_subtopics TO service_role;
ALTER TABLE public.lesson_subtopics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to lesson_subtopics"
ON public.lesson_subtopics FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Students can view published lesson_subtopics"
ON public.lesson_subtopics FOR SELECT
TO authenticated
USING (status = 'published');

-- 5. Helper function for duplication (module)
CREATE OR REPLACE FUNCTION public.duplicate_module(_module_id UUID, _new_title TEXT, _user_id UUID)
RETURNS UUID AS $$
DECLARE
    new_module_id UUID;
BEGIN
    -- Insert new module
    INSERT INTO public.modules (title, slug, summary, description, icon, order_index, status, estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites)
    SELECT _new_title, slug || '-copy-' || floor(random()*1000), summary, description, icon, order_index, 'draft', estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites
    FROM public.modules WHERE id = _module_id
    RETURNING id INTO new_module_id;

    -- Duplicate lessons
    INSERT INTO public.lessons (module_id, title, slug, description, kind, content_md, video_url, video_duration_seconds, pdf_url, cover_url, materials, order_index, status, objective, is_required, availability)
    SELECT new_module_id, title, slug || '-copy-' || floor(random()*1000), description, kind, content_md, video_url, video_duration_seconds, pdf_url, cover_url, materials, order_index, 'draft', objective, is_required, availability
    FROM public.lessons WHERE module_id = _module_id;

    RETURN new_module_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.duplicate_module(UUID, TEXT, UUID) TO authenticated;
