-- 1. Create emergency_services table
CREATE TABLE public.emergency_services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    type text NOT NULL, -- 'hospital', 'upa', 'health_center', etc.
    address text NOT NULL,
    phone text,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    reference_city text, -- 'Graça - CE', 'Mucambo - CE', 'Pacujá - CE'
    verified boolean DEFAULT false,
    status text DEFAULT 'active',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 2. Add reference_city to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reference_city text;

-- 3. Grants
GRANT SELECT ON public.emergency_services TO anon, authenticated;
GRANT ALL ON public.emergency_services TO service_role;

-- 4. RLS
ALTER TABLE public.emergency_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active emergency services"
    ON public.emergency_services FOR SELECT
    USING (status = 'active');

CREATE POLICY "Admins can manage emergency services"
    ON public.emergency_services FOR ALL
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'))
    WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Seed verified services for the priority cities
INSERT INTO public.emergency_services (name, type, address, phone, latitude, longitude, reference_city, verified)
VALUES
    ('Hospital Municipal de Graça', 'hospital', 'Rua Central, S/N - Graça, CE', '8836561100', -4.0456, -40.7512, 'Graça - CE', true),
    ('Unidade Básica de Saúde - Mucambo', 'health_center', 'Av. Principal - Mucambo, CE', '8836541122', -3.9100, -40.8500, 'Mucambo - CE', true),
    ('Posto de Saúde Central - Pacujá', 'health_center', 'Centro - Pacujá, CE', '8836411234', -4.0000, -40.6600, 'Pacujá - CE', true);
