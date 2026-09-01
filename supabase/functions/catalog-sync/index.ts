import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

/** Normalised product shape every connector maps into. */
interface NormalisedProduct {
  external_id: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  product_url?: string | null;
  category?: string | null;
  price?: number | null;
  currency?: string;
  available?: boolean;
  raw?: Record<string, unknown>;
}

const money = (v: unknown) => {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

const cleanDomain = (raw: string) =>
  raw.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");

/** ---- Connectors ------------------------------------------------------- */

async function shopifyStorefront(domain: string, token: string): Promise<NormalisedProduct[]> {
  const query = `{
    products(first: 100) {
      edges { node {
        id handle title description onlineStoreUrl availableForSale productType
        featuredImage { url }
        priceRange { minVariantPrice { amount currencyCode } }
      } }
    }
  }`;
  const res = await fetch(`https://${domain}/api/2024-10/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`Shopify Storefront error ${res.status}: ${await res.text()}`);
  const body = await res.json();
  if (body.errors) throw new Error(`Shopify Storefront error: ${JSON.stringify(body.errors)}`);
  return (body.data?.products?.edges ?? []).map((e: Record<string, any>) => {
    const n = e.node;
    return {
      external_id: String(n.id),
      title: n.title,
      description: n.description,
      image_url: n.featuredImage?.url ?? null,
      product_url: n.onlineStoreUrl ?? `https://${domain}/products/${n.handle}`,
      category: n.productType || null,
      price: money(n.priceRange?.minVariantPrice?.amount),
      currency: n.priceRange?.minVariantPrice?.currencyCode ?? "USD",
      available: !!n.availableForSale,
      raw: n,
    } as NormalisedProduct;
  });
}

/** Public JSON endpoint every Shopify storefront exposes — zero-credential option. */
async function shopifyPublic(domain: string): Promise<NormalisedProduct[]> {
  const res = await fetch(`https://${domain}/products.json?limit=250`);
  if (!res.ok) throw new Error(`Shopify products.json error ${res.status}`);
  const body = await res.json();
  return (body.products ?? []).map((p: Record<string, any>) => ({
    external_id: String(p.id),
    title: p.title,
    description: (p.body_html ?? "").replace(/<[^>]*>/g, "").slice(0, 500),
    image_url: p.images?.[0]?.src ?? null,
    product_url: `https://${domain}/products/${p.handle}`,
    category: p.product_type || null,
    price: money(p.variants?.[0]?.price),
    currency: "USD",
    available: p.variants?.some((v: Record<string, any>) => v.available !== false) ?? true,
    raw: { handle: p.handle, tags: p.tags },
  }));
}

async function woocommerce(baseUrl: string, key: string, secret: string): Promise<NormalisedProduct[]> {
  const url = new URL(`${baseUrl.replace(/\/+$/, "")}/wp-json/wc/v3/products`);
  url.searchParams.set("per_page", "100");
  const res = await fetch(url, {
    headers: { Authorization: `Basic ${btoa(`${key}:${secret}`)}` },
  });
  if (!res.ok) throw new Error(`WooCommerce error ${res.status}: ${await res.text()}`);
  const items = await res.json();
  return (items ?? []).map((p: Record<string, any>) => ({
    external_id: String(p.id),
    title: p.name,
    description: (p.short_description ?? "").replace(/<[^>]*>/g, "").slice(0, 500),
    image_url: p.images?.[0]?.src ?? null,
    product_url: p.permalink,
    category: p.categories?.[0]?.name ?? null,
    price: money(p.price),
    currency: "USD",
    available: p.stock_status !== "outofstock",
    raw: { sku: p.sku },
  }));
}

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.some((v) => v.trim() !== ""));
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim().toLowerCase(), (r[i] ?? "").trim()])));
}

const fromGeneric = (p: Record<string, any>, index: number): NormalisedProduct => ({
  external_id: String(p.id ?? p.sku ?? p.external_id ?? p.handle ?? index),
  title: p.title ?? p.name ?? "Untitled product",
  description: p.description ?? null,
  image_url: p.image ?? p.image_url ?? p.imageUrl ?? null,
  product_url: p.url ?? p.link ?? p.product_url ?? null,
  category: p.category ?? p.type ?? null,
  price: money(p.price),
  currency: p.currency ?? "USD",
  available: p.available === undefined ? true : `${p.available}` !== "false",
  raw: {},
});

async function feed(url: string): Promise<NormalisedProduct[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Feed error ${res.status}`);
  const text = await res.text();
  const looksJson = text.trim().startsWith("[") || text.trim().startsWith("{");
  if (looksJson) {
    const body = JSON.parse(text);
    const list = Array.isArray(body) ? body : body.products ?? body.items ?? body.data ?? [];
    return list.map(fromGeneric);
  }
  return parseCsv(text).map(fromGeneric);
}

/** ---- Handler ---------------------------------------------------------- */

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("authorization");
    if (!auth) return json({ error: "Not signed in" }, 401);
    const { data: userData } = await admin.auth.getUser(auth.replace("Bearer ", ""));
    const user = userData.user;
    if (!user) return json({ error: "Not signed in" }, 401);

    const { source_id } = await req.json().catch(() => ({}));
    if (!source_id) return json({ error: "source_id is required" }, 400);

    const { data: source } = await admin
      .from("catalog_sources")
      .select("*, merchants!inner(owner_id)")
      .eq("id", source_id)
      .maybeSingle();
    if (!source || (source as Record<string, any>).merchants?.owner_id !== user.id) {
      return json({ error: "Source not found" }, 404);
    }

    const cfg = (source.config ?? {}) as Record<string, string>;
    let products: NormalisedProduct[] = [];

    if (source.type === "shopify") {
      const domain = cleanDomain(cfg.domain ?? "");
      if (!domain) throw new Error("Shopify domain is missing");
      products = cfg.storefront_token
        ? await shopifyStorefront(domain, cfg.storefront_token)
        : await shopifyPublic(domain);
    } else if (source.type === "woocommerce") {
      if (!cfg.base_url || !cfg.consumer_key || !cfg.consumer_secret) {
        throw new Error("WooCommerce URL and API credentials are required");
      }
      products = await woocommerce(cfg.base_url, cfg.consumer_key, cfg.consumer_secret);
    } else if (source.type === "feed") {
      if (!cfg.url) throw new Error("Feed URL is missing");
      products = await feed(cfg.url);
    } else {
      return json({ error: "Manual catalogs are edited by hand and do not sync" }, 400);
    }

    products = products.filter((p) => p.title && p.image_url);
    if (products.length === 0) throw new Error("No products with images were found in this catalog");

    const rows = products.slice(0, 500).map((p) => ({
      merchant_id: source.merchant_id,
      store_id: source.store_id,
      source_id: source.id,
      external_id: p.external_id,
      title: p.title,
      description: p.description ?? null,
      image_url: p.image_url ?? null,
      product_url: p.product_url ?? null,
      category: p.category ?? null,
      price: p.price ?? null,
      currency: p.currency ?? "USD",
      available: p.available ?? true,
      raw: p.raw ?? {},
      updated_at: new Date().toISOString(),
    }));

    const { error: upsertError } = await admin
      .from("products")
      .upsert(rows, { onConflict: "source_id,external_id" });
    if (upsertError) throw new Error(upsertError.message);

    await admin
      .from("catalog_sources")
      .update({
        status: "connected",
        last_error: null,
        last_synced_at: new Date().toISOString(),
        product_count: rows.length,
      })
      .eq("id", source.id);

    return json({ synced: rows.length });
  } catch (e) {
    const message = e instanceof Error ? e.message : "sync_failed";
    console.error("catalog-sync error:", message);
    const body = await req.clone().json().catch(() => ({}));
    if (body?.source_id) {
      await admin
        .from("catalog_sources")
        .update({ status: "error", last_error: message })
        .eq("id", body.source_id);
    }
    return json({ error: message }, 400);
  }
});
