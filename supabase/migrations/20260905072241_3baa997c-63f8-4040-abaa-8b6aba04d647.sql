-- Merge duplicate merchant accounts per owner and prevent future duplicates
CREATE TEMP TABLE _map AS
SELECT m.id AS dup_id, k.keep_id
FROM public.merchants m
JOIN (
  SELECT owner_id, (array_agg(id ORDER BY created_at))[1] AS keep_id
  FROM public.merchants GROUP BY owner_id
) k ON k.owner_id = m.owner_id
WHERE m.id <> k.keep_id;

UPDATE public.stores s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.api_keys s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.merchant_features s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.catalog_sources s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.products s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.usage_events s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.webhooks s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;
UPDATE public.credit_transactions s SET merchant_id = _map.keep_id FROM _map WHERE s.merchant_id = _map.dup_id;

-- Fold duplicate wallets into the surviving wallet
UPDATE public.credit_wallets w
SET balance = w.balance + COALESCE((
  SELECT SUM(d.balance) FROM public.credit_wallets d JOIN _map ON d.merchant_id = _map.dup_id
  WHERE _map.keep_id = w.merchant_id), 0)
WHERE w.merchant_id IN (SELECT keep_id FROM _map);

DELETE FROM public.credit_wallets w USING _map WHERE w.merchant_id = _map.dup_id;
DELETE FROM public.merchants m USING _map WHERE m.id = _map.dup_id;

CREATE UNIQUE INDEX IF NOT EXISTS merchants_owner_id_key ON public.merchants(owner_id);