CREATE TABLE public.outfit_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  overall_score numeric NOT NULL,
  fit_score numeric NOT NULL,
  color_score numeric NOT NULL,
  style_score numeric NOT NULL,
  summary text,
  strengths jsonb,
  improvements jsonb,
  tips jsonb,
  image_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.outfit_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own ratings" ON public.outfit_ratings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own ratings" ON public.outfit_ratings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own ratings" ON public.outfit_ratings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);