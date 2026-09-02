import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const CodeBlock = ({ code }: { code: string }) => (
  <div className="relative">
    <pre className="overflow-x-auto rounded-lg border border-border/60 bg-secondary/50 p-4 text-xs leading-relaxed">
      <code>{code}</code>
    </pre>
    <Button
      size="icon"
      variant="ghost"
      className="absolute right-2 top-2"
      onClick={() => {
        navigator.clipboard.writeText(code);
        toast.success("Copied");
      }}
    >
      <Copy className="h-4 w-4" />
    </Button>
  </div>
);

const Integration = () => {
  const { activeStore, activeStoreId, storeFeatures } = useMerchant();
  const [publicKey, setPublicKey] = useState<string>("pk_live_xxxxxxxx");
  const [widgetHost, setWidgetHost] = useState<string>(window.location.origin);

  useEffect(() => {
    if (!activeStoreId) return;
    supabase
      .from("api_keys")
      .select("public_key")
      .eq("store_id", activeStoreId)
      .eq("revoked", false)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => data?.public_key && setPublicKey(data.public_key));
  }, [activeStoreId]);

  const storeId = activeStoreId ?? "YOUR_STORE_ID";
  const enabled = storeFeatures.filter((f) => f.enabled).map((f) => f.feature_id);
  const host = widgetHost.replace(/\/$/, "");

  const snippet = `<!-- 1. Load the Fashion AI widget once (site-wide, e.g. theme.liquid or <head>) -->
<script
  src="${host}/widget.js"
  data-store-id="${storeId}"
  data-public-key="${publicKey}"
  defer
></script>

<!-- 2. Drop this where the button should appear on a product page -->
<div
  data-fashion-ai="try-on"
  data-product-id="SKU-1234"
  data-product-name="Silk Slip Dress"
  data-product-image="https://your-store.com/products/dress.jpg"
></div>`;

  const shopify = `<!-- Shopify: product template (product.liquid / main-product.liquid) -->
<div
  data-fashion-ai="try-on"
  data-product-id="{{ product.id }}"
  data-product-name="{{ product.title | escape }}"
  data-product-image="https:{{ product.featured_image | img_url: '800x' }}"
></div>`;

  const battleSnippet = `<div
  data-fashion-ai="battle"
  data-product-a-id="SKU-A"
  data-product-a-image="https://your-store.com/products/a.jpg"
  data-product-a-name="Look A"
  data-product-b-id="SKU-B"
  data-product-b-image="https://your-store.com/products/b.jpg"
  data-product-b-name="Look B"
  data-occasion="Date"
></div>`;

  const manual = `// The widget exposes a global API for custom storefronts / SPAs.
FashionAI.configure({ storeId: "${storeId}", publicKey: "${publicKey}" });

FashionAI.openTryOn({
  productId: "SKU-1234",
  productName: "Silk Slip Dress",
  productImage: "https://your-store.com/products/dress.jpg"
});

FashionAI.openBattle({
  productA: { id: "SKU-A", image: "...", name: "Look A" },
  productB: { id: "SKU-B", image: "...", name: "Look B" },
  occasion: "Date"
});

FashionAI.signOut(); // clears the shopper's Try-On session on this device`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Widget Integration</h1>
        <p className="text-sm text-muted-foreground">
          One script tag, any platform. The widget renders the Try-On experience directly on your product page — no
          iframe of our app, and your store never stores the shopper's body photo.
        </p>
      </div>

      {!activeStoreId && (
        <Card className="border-primary/30 bg-primary/5 p-4 text-sm">
          <Link className="text-primary underline" to="/dashboard/stores">
            Connect a store
          </Link>{" "}
          to generate your installation code.
        </Card>
      )}

      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <div>
          <Label>Store ID (widget authentication)</Label>
          <Input readOnly value={storeId} className="mt-1 font-mono text-xs" />
        </div>
        <div>
          <Label>Widget host (where widget.js is served)</Label>
          <Input value={widgetHost} onChange={(e) => setWidgetHost(e.target.value)} className="mt-1 font-mono text-xs" />
          <p className="mt-1 text-xs text-muted-foreground">
            Use your published platform domain so the script loads on external stores.
          </p>
        </div>
        <p className="col-span-full flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Enabled features for this store: {enabled.length ? enabled.join(", ") : "none yet"}
        </p>
      </Card>

      <Tabs defaultValue="embed">
        <TabsList>
          <TabsTrigger value="embed">Install code</TabsTrigger>
          <TabsTrigger value="shopify">Shopify</TabsTrigger>
          <TabsTrigger value="battle">Outfit Battle</TabsTrigger>
          <TabsTrigger value="js">JavaScript API</TabsTrigger>
        </TabsList>
        <TabsContent value="embed" className="pt-4">
          <Card className="space-y-4 p-6">
            <CodeBlock code={snippet} />
            <p className="text-xs text-muted-foreground">
              Store ID <code className="text-primary">{storeId}</code> and publishable key{" "}
              <code className="text-primary">{publicKey}</code> are safe to expose in storefront HTML. Secret keys stay
              server-side.
            </p>
          </Card>
        </TabsContent>
        <TabsContent value="shopify" className="pt-4">
          <Card className="space-y-4 p-6">
            <CodeBlock code={shopify} />
            <p className="text-xs text-muted-foreground">
              Add the loader script from the "Install code" tab to <code>theme.liquid</code> first.
            </p>
          </Card>
        </TabsContent>
        <TabsContent value="battle" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={battleSnippet} />
          </Card>
        </TabsContent>
        <TabsContent value="js" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={manual} />
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="space-y-3 p-6">
        <h2 className="font-display text-lg">What the shopper sees</h2>
        <ol className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-5">
          {[
            "✨ Try It On button",
            "Widget opens on your page",
            "Shopper signs into Try-On Profile",
            "Saved photo + your product",
            "Result → Battle / Buy",
          ].map((step, i) => (
            <li key={step} className="rounded-lg border border-border/50 p-3">
              <span className="text-primary">{i + 1}.</span> {step}
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
};

export default Integration;
