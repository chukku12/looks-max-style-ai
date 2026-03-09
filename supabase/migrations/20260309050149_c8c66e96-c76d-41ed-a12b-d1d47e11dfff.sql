CREATE TABLE public.style_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  report_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

ALTER TABLE public.style_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own reports" ON public.style_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reports" ON public.style_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);