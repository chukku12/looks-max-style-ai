import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createKeyMaterial } from "@/lib/platform";

export interface WidgetCredentials {
  storeId: string;
  publicKey: string;
  keyName: string | null;
}

/** Unique, per-store widget URL. The loader reads store/key from its own script src. */
export const widgetSrc = (host: string, storeId: string, publicKey: string) => {
  const base = host.replace(/\/$/, "");
  const params = new URLSearchParams({ store: storeId });
  if (publicKey) params.set("key", publicKey);
  return `${base}/widget.js?${params.toString()}`;
};

/**
 * Loads the active (non-revoked) widget key for a store and can mint a new
 * store-scoped pair: a publishable key for the browser + a secret shown once.
 */
export const useWidgetCredentials = (merchantId?: string | null, storeId?: string | null) => {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [keyName, setKeyName] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    if (!storeId) {
      setPublicKey(null);
      setKeyName(null);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("api_keys")
      .select("name, public_key")
      .eq("store_id", storeId)
      .eq("revoked", false)
      .not("public_key", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setPublicKey(data?.public_key ?? null);
    setKeyName(data?.name ?? null);
    setLoading(false);
  }, [storeId]);

  useEffect(() => {
    setSecret(null);
    load();
  }, [load]);

  const generate = useCallback(
    async (name = "Widget key") => {
      if (!merchantId || !storeId) throw new Error("Connect a store first");
      setGenerating(true);
      try {
        const material = await createKeyMaterial();
        const { error } = await supabase.from("api_keys").insert({
          merchant_id: merchantId,
          store_id: storeId,
          name,
          key_prefix: material.prefix,
          key_hash: material.key_hash,
          public_key: material.publicKey,
        });
        if (error) throw error;
        setSecret(material.secret);
        setPublicKey(material.publicKey);
        setKeyName(name);
      } finally {
        setGenerating(false);
      }
    },
    [merchantId, storeId],
  );

  return { publicKey, keyName, secret, loading, generating, generate, reload: load, clearSecret: () => setSecret(null) };
};

interface SnippetArgs {
  host: string;
  storeId: string;
  publicKey: string;
}

export const buildSnippets = ({ host, storeId, publicKey }: SnippetArgs) => {
  const src = widgetSrc(host, storeId, publicKey);
  const origin = host.replace(/\/$/, "");

  return {
    src,
    embed: `<!-- Fashion AI — unique install URL for this store -->
<script src="${src}" defer></script>

<!-- Place where the button should appear on a product page -->
<div
  data-fashion-ai="try-on"
  data-product-id="SKU-1234"
  data-product-name="Silk Slip Dress"
  data-product-image="https://your-store.com/products/dress.jpg"
></div>`,
    shopify: `<!-- 1. layout/theme.liquid — just before </body> -->
<script src="${src}" defer></script>

<!-- 2. sections/main-product.liquid — where the button should appear -->
<div
  data-fashion-ai="try-on"
  data-product-id="{{ product.id }}"
  data-product-name="{{ product.title | escape }}"
  data-product-image="{{ product.featured_image | image_url: width: 1200 }}"
></div>`,
    woo: `add_action('wp_footer', function () { ?>
  <script src="${src}" defer></script>
<?php });

add_action('woocommerce_single_product_summary', function () {
  global $product;
  $img = wp_get_attachment_image_url($product->get_image_id(), 'large');
  echo '<div data-fashion-ai="try-on" data-product-image="' . esc_attr($img) .
       '" data-product-name="' . esc_attr($product->get_name()) . '"></div>';
}, 35);`,
    battle: `<script src="${src}" defer></script>

<div
  data-fashion-ai="battle"
  data-product-a-id="SKU-A"
  data-product-a-image="https://your-store.com/products/a.jpg"
  data-product-a-name="Look A"
  data-product-b-id="SKU-B"
  data-product-b-image="https://your-store.com/products/b.jpg"
  data-product-b-name="Look B"
  data-occasion="Date"
></div>`,
    js: `// The unique URL already carries this store's identity, but you can
// re-configure it explicitly for multi-store storefronts:
FashionAI.configure({ storeId: "${storeId}", publicKey: "${publicKey}" });

FashionAI.openTryOn({
  productId: "SKU-1234",
  productName: "Silk Slip Dress",
  productImage: "https://your-store.com/products/dress.jpg",
});

FashionAI.openBattle({
  productA: { id: "SKU-A", image: "...", name: "Look A" },
  productB: { id: "SKU-B", image: "...", name: "Look B" },
  occasion: "Date",
});

FashionAI.signOut(); // clears the shopper's Try-On session on this device`,
    react: `useEffect(() => {
  const s = document.createElement("script");
  s.src = "${src}";
  s.defer = true;
  document.body.appendChild(s);
}, []);

<button onClick={() => window.FashionAI.openTryOn({
  productImage: product.image,
  productName: product.title,
})}>✨ Try It On</button>`,
    mobile: `// Mobile apps: load the same unique widget URL inside a WebView page,
// or call the REST API directly with your secret key.
const url = "${origin}/widget?store=${storeId}&key=${publicKey}&mode=tryon"
  + "&productImage=" + encodeURIComponent(product.image)
  + "&productName=" + encodeURIComponent(product.title);`,
  };
};

/** The public, always-reachable home of widget.js. */
export const PUBLISHED_WIDGET_HOST = "https://looks-max-style-ai.lovable.app";

/**
 * Preview/editor addresses are workspace-only, so a storefront script tag
 * pointing at them returns "Forbidden". Always hand merchants the live domain.
 */
export const defaultWidgetHost = () => {
  if (typeof window === "undefined") return PUBLISHED_WIDGET_HOST;
  const host = window.location.hostname;
  const isPreview =
    host.includes("id-preview") ||
    host.includes("lovableproject.com") ||
    host.includes("lovable.dev") ||
    host === "localhost" ||
    host === "127.0.0.1";
  return isPreview ? PUBLISHED_WIDGET_HOST : window.location.origin;
};
