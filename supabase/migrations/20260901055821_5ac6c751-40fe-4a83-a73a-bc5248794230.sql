CREATE TABLE public.catalog_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'feed',
  name text NOT NULL DEFAULT 'Catalog',
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'idle',
  last_error text,
  last_synced_at timestamptz,
  product_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.catalog_sources TO authenticated;
GRANT ALL ON public.catalog_sources TO service_role;
ALTER TABLE public.catalog_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages catalog sources" ON public.catalog_sources FOR ALL TO authenticated
USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  source_id uuid REFERENCES public.catalog_sources(id) ON DELETE CASCADE,
  external_id text,
  title text NOT NULL,
  description text,
  image_url text,
  product_url text,
  category text,
  price numeric,
  currency text NOT NULL DEFAULT 'USD',
  available boolean NOT NULL DEFAULT true,
  raw jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX products_source_external_idx ON public.products (source_id, external_id) WHERE source_id IS NOT NULL AND external_id IS NOT NULL;
CREATE INDEX products_store_idx ON public.products (store_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages products" ON public.products FOR ALL TO authenticated
USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));