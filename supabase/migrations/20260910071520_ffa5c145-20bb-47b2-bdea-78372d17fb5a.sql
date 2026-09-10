ALTER TABLE public.tryon_generations
  ADD COLUMN IF NOT EXISTS saved boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS product_id text,
  ADD COLUMN IF NOT EXISTS product_url text;

CREATE INDEX IF NOT EXISTS tryon_generations_user_created_idx
  ON public.tryon_generations (user_id, created_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tryon_generations'
      AND policyname = 'Shoppers can update their own try-ons'
  ) THEN
    CREATE POLICY "Shoppers can update their own try-ons"
      ON public.tryon_generations FOR UPDATE TO authenticated
      USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;