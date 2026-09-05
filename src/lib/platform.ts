import { supabase } from "@/integrations/supabase/client";

/** ---------------------------------------------------------------
 *  Feature module contract.
 *  Every AI feature on the platform is described by this shape, so
 *  new features can be added by inserting a catalog row (+ optional
 *  widget component) without touching the core platform code.
 *  --------------------------------------------------------------- */
export interface AIFeature {
  feature_id: string;
  name: string;
  description: string;
  icon: string | null;
  status: "available" | "coming_soon" | string;
  credit_cost: number;
  api_endpoint: string | null;
  widget_component: string | null;
  default_config: Record<string, unknown>;
  sort_order: number;
}

export interface MerchantFeature {
  id: string;
  merchant_id: string;
  store_id: string;
  feature_id: string;
  enabled: boolean;
  config: Record<string, unknown>;
}

export const FUNCTIONS_BASE = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/platform-api`;

/** Generates a merchant API key pair. The secret is shown once and stored hashed. */
export async function createKeyMaterial() {
  const random = (bytes: number) =>
    Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  const secret = `sk_live_${random(24)}`;
  const publicKey = `pk_live_${random(12)}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  const key_hash = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return { secret, publicKey, key_hash, prefix: secret.slice(0, 12) };
}

/** Ensures the signed-in user has a merchant account + wallet, creating them on first visit. */
export async function ensureMerchant(userId: string, email?: string | null) {
  const findExisting = async () => {
    const { data } = await supabase
      .from("merchants")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at", { ascending: true })
      .limit(1);
    return data?.[0] ?? null;
  };

  const existing = await findExisting();
  if (existing) return existing;

  const { data: created, error } = await supabase
    .from("merchants")
    .insert({
      owner_id: userId,
      company_name: email?.split("@")[0] ?? "My Company",
      contact_email: email ?? null,
    })
    .select("*")
    .single();
  if (error || !created) {
    // A parallel tab may have created the account first.
    const retry = await findExisting();
    if (retry) return retry;
    throw error;
  }

  await supabase.from("credit_wallets").insert({ merchant_id: created.id });
  await supabase.from("credit_transactions").insert({
    merchant_id: created.id,
    amount: 250,
    type: "bonus",
    description: "Welcome credits",
  });
  return created;
}

export const creditLabel = (n: number) => `${n.toLocaleString()} credits`;
