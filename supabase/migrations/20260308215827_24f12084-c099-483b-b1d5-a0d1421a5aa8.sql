
-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.email));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Favourite outfits table
CREATE TABLE public.outfit_favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  occasion TEXT,
  prompt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.outfit_favourites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own favourites" ON public.outfit_favourites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own favourites" ON public.outfit_favourites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own favourites" ON public.outfit_favourites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Storage bucket for outfit images
INSERT INTO storage.buckets (id, name, public) VALUES ('outfit-images', 'outfit-images', true);

CREATE POLICY "Anyone can read outfit images" ON storage.objects FOR SELECT USING (bucket_id = 'outfit-images');
CREATE POLICY "Authenticated users can upload outfit images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'outfit-images');
CREATE POLICY "Users can delete own outfit images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'outfit-images' AND (storage.foldername(name))[1] = auth.uid()::text);
