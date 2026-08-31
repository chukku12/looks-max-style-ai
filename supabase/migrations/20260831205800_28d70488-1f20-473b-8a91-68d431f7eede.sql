
CREATE POLICY "Shoppers read own tryon photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'tryon-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shoppers upload own tryon photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'tryon-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shoppers update own tryon photos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'tryon-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shoppers delete own tryon photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'tryon-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
