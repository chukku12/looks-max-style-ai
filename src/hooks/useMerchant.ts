import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ensureMerchant, type AIFeature, type MerchantFeature } from "@/lib/platform";

export interface Merchant {
  id: string;
  company_name: string;
  contact_email: string | null;
}
export interface Store {
  id: string;
  merchant_id: string;
  name: string;
  domain: string | null;
  platform: string;
  status: string;
  created_at: string;
}
export interface Wallet {
  merchant_id: string;
  balance: number;
  low_balance_threshold: number;
}

export const useMerchant = () => {
  const { user, loading: authLoading } = useAuth();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [activeStoreId, setActiveStoreId] = useState<string | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [catalog, setCatalog] = useState<AIFeature[]>([]);
  const [features, setFeatures] = useState<MerchantFeature[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const m = (await ensureMerchant(user.id, user.email)) as unknown as Merchant;
    setMerchant(m);

    const [{ data: s }, { data: w }, { data: c }, { data: f }] = await Promise.all([
      supabase.from("stores").select("*").eq("merchant_id", m.id).order("created_at"),
      supabase.from("credit_wallets").select("*").eq("merchant_id", m.id).maybeSingle(),
      supabase.from("ai_features").select("*").order("sort_order"),
      supabase.from("merchant_features").select("*").eq("merchant_id", m.id),
    ]);

    setStores((s ?? []) as Store[]);
    setWallet((w ?? null) as Wallet | null);
    setCatalog((c ?? []) as unknown as AIFeature[]);
    setFeatures((f ?? []) as unknown as MerchantFeature[]);
    setActiveStoreId((prev) => prev ?? s?.[0]?.id ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    load().catch(() => setLoading(false));
  }, [user, authLoading, load]);

  const activeStore = stores.find((s) => s.id === activeStoreId) ?? null;
  const storeFeatures = features.filter((f) => f.store_id === activeStoreId);
  const isEnabled = (featureId: string) =>
    storeFeatures.some((f) => f.feature_id === featureId && f.enabled);

  return {
    user,
    merchant,
    stores,
    activeStore,
    activeStoreId,
    setActiveStoreId,
    wallet,
    catalog,
    features,
    storeFeatures,
    isEnabled,
    loading: loading || authLoading,
    reload: load,
  };
};
