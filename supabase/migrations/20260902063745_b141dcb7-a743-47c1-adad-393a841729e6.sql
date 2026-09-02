
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
ALTER FUNCTION public.owns_merchant(uuid) SET SCHEMA private;
ALTER FUNCTION public.owns_store(uuid) SET SCHEMA private;
REVOKE ALL ON FUNCTION private.owns_merchant(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.owns_store(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.owns_merchant(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.owns_store(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can read features" ON public.ai_features;
CREATE POLICY "Signed-in users can read features"
  ON public.ai_features FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.ai_features FROM anon;

DROP POLICY IF EXISTS "Authenticated users can upload outfit images" ON storage.objects;
CREATE POLICY "Users can upload own outfit images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'outfit-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Public read wardrobe photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload wardrobe photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own wardrobe photos" ON storage.objects;
CREATE POLICY "Users read own wardrobe photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'wardrobe-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users upload own wardrobe photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'wardrobe-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users update own wardrobe photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'wardrobe-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own wardrobe photos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'wardrobe-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
