
-- Add tags to modules and lessons if not exists
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='modules' AND column_name='tags') THEN
        ALTER TABLE public.modules ADD COLUMN tags text[] DEFAULT '{}';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='lessons' AND column_name='tags') THEN
        ALTER TABLE public.lessons ADD COLUMN tags text[] DEFAULT '{}';
    END IF;
END $$;

-- Update some initial data for better search results
UPDATE public.modules SET tags = ARRAY['primeiros socorros', 'introducao', 'conceitos'] WHERE slug = 'conceitos-iniciais';
UPDATE public.modules SET tags = ARRAY['rcp', 'parada', 'cardiaco', 'dea'] WHERE slug = 'suporte-basico-de-vida';
UPDATE public.modules SET tags = ARRAY['desmaio', 'convulsao', 'engasgo', 'emergencia'] WHERE slug = 'emergencias-clinicas';
UPDATE public.modules SET tags = ARRAY['queimadura', 'sangramento', 'hemorragia', 'fratura', 'corte'] WHERE slug = 'trauma-e-acidentes';

UPDATE public.lessons SET tags = ARRAY['queimadura', 'fogo', 'calor'] WHERE slug = 'queimaduras';
UPDATE public.lessons SET tags = ARRAY['sangramento', 'corte', 'ferimento'] WHERE slug = 'hemorragias';
UPDATE public.lessons SET tags = ARRAY['engasgo', 'asfixia', 'heimlich'] WHERE slug = 'engasgos';
UPDATE public.lessons SET tags = ARRAY['rcp', 'massagem', 'coracao'] WHERE slug = 'rcp-demonstracao-pratica';

-- Ensure grants for authenticated users (is_content_staff policy will handle actual write permissions)
GRANT SELECT ON public.modules TO authenticated;
GRANT SELECT ON public.lessons TO authenticated;
GRANT SELECT ON public.lesson_situations TO authenticated;
GRANT SELECT ON public.quick_reference TO authenticated;
