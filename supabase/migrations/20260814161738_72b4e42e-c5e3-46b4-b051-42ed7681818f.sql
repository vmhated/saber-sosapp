
DROP POLICY IF EXISTS "tips public read" ON public.tips;

CREATE POLICY "tips anon read active"
ON public.tips FOR SELECT TO anon
USING (active);

CREATE POLICY "tips auth read"
ON public.tips FOR SELECT TO authenticated
USING (active OR public.is_content_staff());

REVOKE EXECUTE ON FUNCTION public.is_content_staff() FROM PUBLIC, anon;
