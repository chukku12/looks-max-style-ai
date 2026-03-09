
-- Create storage bucket for wardrobe item photos
INSERT INTO storage.buckets (id, name, public) VALUES ('wardrobe-photos', 'wardrobe-photos', true);

-- Allow authenticated users to upload to wardrobe-photos
CREATE POLICY "Users can upload wardrobe photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'wardrobe-photos');

-- Allow public read access
CREATE POLICY "Public read wardrobe photos"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'wardrobe-photos');

-- Allow users to delete their own wardrobe photos
CREATE POLICY "Users can delete own wardrobe photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'wardrobe-photos');
