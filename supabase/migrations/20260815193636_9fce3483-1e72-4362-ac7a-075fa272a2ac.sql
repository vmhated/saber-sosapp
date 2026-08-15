CREATE TABLE IF NOT EXISTS public.lesson_illustrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_illustrations TO authenticated;
GRANT ALL ON public.lesson_illustrations TO service_role;
GRANT SELECT ON public.lesson_illustrations TO anon;

ALTER TABLE public.lesson_illustrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read lesson illustrations"
ON public.lesson_illustrations FOR SELECT
USING (true);

CREATE POLICY "Only admins can manage lesson illustrations"
ON public.lesson_illustrations FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_lesson_illustrations_updated_at') THEN
        CREATE TRIGGER update_lesson_illustrations_updated_at
            BEFORE UPDATE ON public.lesson_illustrations
            FOR EACH ROW
            EXECUTE PROCEDURE update_updated_at_column();
    END IF;
END $$;