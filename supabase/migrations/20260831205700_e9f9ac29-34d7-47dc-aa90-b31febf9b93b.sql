
-- MERCHANTS
CREATE TABLE public.merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  contact_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchants TO authenticated;
GRANT ALL ON public.merchants TO service_role;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read own merchant" ON public.merchants FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Owners insert own merchant" ON public.merchants FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners update own merchant" ON public.merchants FOR UPDATE TO authenticated USING (owner_id = auth.uid());

CREATE OR REPLACE FUNCTION public.owns_merchant(_merchant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = _merchant_id AND m.owner_id = auth.uid())
$$;

-- STORES
CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  domain text,
  platform text NOT NULL DEFAULT 'custom',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stores TO authenticated;
GRANT ALL ON public.stores TO service_role;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages stores" ON public.stores FOR ALL TO authenticated
  USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));

CREATE OR REPLACE FUNCTION public.owns_store(_store_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.stores s JOIN public.merchants m ON m.id = s.merchant_id
    WHERE s.id = _store_id AND m.owner_id = auth.uid())
$$;

-- FEATURE CATALOG
CREATE TABLE public.ai_features (
  feature_id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  icon text,
  status text NOT NULL DEFAULT 'coming_soon',
  credit_cost integer NOT NULL DEFAULT 1,
  api_endpoint text,
  widget_component text,
  default_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_features TO anon, authenticated;
GRANT ALL ON public.ai_features TO service_role;
ALTER TABLE public.ai_features ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read features" ON public.ai_features FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.ai_features (feature_id, name, description, icon, status, credit_cost, api_endpoint, widget_component, default_config, sort_order) VALUES
('virtual_try_on','Virtual Try-On','Let shoppers see any product on their own saved full-body photo.','sparkles','available',5,'/v1/try-on','TryOnWidget','{"button_label":"✨ Try It On","theme":"light"}',1),
('outfit_battle','Outfit Battle','Compare two products head-to-head on the shopper and pick a winner.','swords','available',8,'/v1/battle','BattleWidget','{"occasions":["Casual","Office","Date","Party","Wedding"]}',2),
('ai_stylist','AI Stylist','Personal AI stylist chat trained on your catalog.','bot','coming_soon',4,NULL,NULL,'{}',3),
('complete_the_look','Complete the Look','Auto-build full outfits around any product.','shirt','coming_soon',4,NULL,NULL,'{}',4),
('size_recommendation','Size Recommendation','Predict the best size from the shopper photo and size chart.','ruler','coming_soon',2,NULL,NULL,'{}',5),
('outfit_generator','AI Outfit Generator','Generate on-model outfit imagery from your catalog.','camera','coming_soon',6,NULL,NULL,'{}',6),
('fashion_chat','Fashion AI Chat','Conversational fashion assistant for your storefront.','message-circle','coming_soon',3,NULL,NULL,'{}',7);

-- ENABLED FEATURES
CREATE TABLE public.merchant_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  feature_id text NOT NULL REFERENCES public.ai_features(feature_id),
  enabled boolean NOT NULL DEFAULT true,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, feature_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_features TO authenticated;
GRANT ALL ON public.merchant_features TO service_role;
ALTER TABLE public.merchant_features ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages features" ON public.merchant_features FOR ALL TO authenticated
  USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));

-- API KEYS
CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Default key',
  key_prefix text NOT NULL,
  key_hash text NOT NULL,
  public_key text,
  revoked boolean NOT NULL DEFAULT false,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX api_keys_public_key_idx ON public.api_keys (public_key);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.api_keys TO authenticated;
GRANT ALL ON public.api_keys TO service_role;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages api keys" ON public.api_keys FOR ALL TO authenticated
  USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));

-- CREDITS
CREATE TABLE public.credit_wallets (
  merchant_id uuid PRIMARY KEY REFERENCES public.merchants(id) ON DELETE CASCADE,
  balance integer NOT NULL DEFAULT 250,
  low_balance_threshold integer NOT NULL DEFAULT 50,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.credit_wallets TO authenticated;
GRANT ALL ON public.credit_wallets TO service_role;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant reads wallet" ON public.credit_wallets FOR SELECT TO authenticated USING (public.owns_merchant(merchant_id));
CREATE POLICY "Merchant inserts wallet" ON public.credit_wallets FOR INSERT TO authenticated WITH CHECK (public.owns_merchant(merchant_id));
CREATE POLICY "Merchant updates wallet" ON public.credit_wallets FOR UPDATE TO authenticated USING (public.owns_merchant(merchant_id));

CREATE TABLE public.credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  type text NOT NULL,
  feature_id text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.credit_transactions TO authenticated;
GRANT ALL ON public.credit_transactions TO service_role;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant reads transactions" ON public.credit_transactions FOR SELECT TO authenticated USING (public.owns_merchant(merchant_id));
CREATE POLICY "Merchant inserts transactions" ON public.credit_transactions FOR INSERT TO authenticated WITH CHECK (public.owns_merchant(merchant_id));

-- USAGE EVENTS
CREATE TABLE public.usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  feature_id text NOT NULL,
  credits_used integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'success',
  latency_ms integer,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX usage_events_merchant_idx ON public.usage_events (merchant_id, created_at DESC);
GRANT SELECT, INSERT ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant reads usage" ON public.usage_events FOR SELECT TO authenticated USING (public.owns_merchant(merchant_id));
CREATE POLICY "Merchant inserts usage" ON public.usage_events FOR INSERT TO authenticated WITH CHECK (public.owns_merchant(merchant_id));

-- TRY-ON PROFILES (shopper owned, platform level)
CREATE TABLE public.tryon_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  display_name text,
  photo_path text,
  photo_updated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tryon_profiles TO authenticated;
GRANT ALL ON public.tryon_profiles TO service_role;
ALTER TABLE public.tryon_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shopper manages own tryon profile" ON public.tryon_profiles FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.tryon_profile_stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.tryon_profiles(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  consented_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, store_id)
);
GRANT SELECT, INSERT, DELETE ON public.tryon_profile_stores TO authenticated;
GRANT ALL ON public.tryon_profile_stores TO service_role;
ALTER TABLE public.tryon_profile_stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shopper manages own store links" ON public.tryon_profile_stores FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tryon_profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tryon_profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()));

-- GENERATIONS
CREATE TABLE public.tryon_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES public.tryon_profiles(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  product_name text,
  product_image_url text,
  result_image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.tryon_generations TO authenticated;
GRANT ALL ON public.tryon_generations TO service_role;
ALTER TABLE public.tryon_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shopper manages own generations" ON public.tryon_generations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Merchant reads store generations" ON public.tryon_generations FOR SELECT TO authenticated
  USING (store_id IS NOT NULL AND public.owns_store(store_id));

CREATE TABLE public.outfit_battles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  occasion text,
  image_a text,
  image_b text,
  winner text,
  score_a numeric,
  score_b numeric,
  reasoning text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.outfit_battles TO authenticated;
GRANT ALL ON public.outfit_battles TO service_role;
ALTER TABLE public.outfit_battles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shopper manages own battles" ON public.outfit_battles FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Merchant reads store battles" ON public.outfit_battles FOR SELECT TO authenticated
  USING (store_id IS NOT NULL AND public.owns_store(store_id));

-- WEBHOOKS
CREATE TABLE public.webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  url text NOT NULL,
  events text[] NOT NULL DEFAULT ARRAY['tryon.completed','battle.completed'],
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhooks TO authenticated;
GRANT ALL ON public.webhooks TO service_role;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Merchant manages webhooks" ON public.webhooks FOR ALL TO authenticated
  USING (public.owns_merchant(merchant_id)) WITH CHECK (public.owns_merchant(merchant_id));

-- credit spend helper
CREATE OR REPLACE FUNCTION public.spend_credits(_merchant_id uuid, _store_id uuid, _feature_id text, _metadata jsonb DEFAULT '{}'::jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _cost integer; _bal integer;
BEGIN
  SELECT credit_cost INTO _cost FROM public.ai_features WHERE feature_id = _feature_id;
  IF _cost IS NULL THEN RAISE EXCEPTION 'unknown_feature'; END IF;
  UPDATE public.credit_wallets SET balance = balance - _cost, updated_at = now()
    WHERE merchant_id = _merchant_id AND balance >= _cost RETURNING balance INTO _bal;
  IF _bal IS NULL THEN RAISE EXCEPTION 'insufficient_credits'; END IF;
  INSERT INTO public.credit_transactions (merchant_id, amount, type, feature_id, description)
    VALUES (_merchant_id, -_cost, 'usage', _feature_id, 'AI usage');
  INSERT INTO public.usage_events (merchant_id, store_id, feature_id, credits_used, metadata)
    VALUES (_merchant_id, _store_id, _feature_id, _cost, _metadata);
  RETURN _bal;
END; $$;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, uuid, text, jsonb) TO authenticated, service_role;
