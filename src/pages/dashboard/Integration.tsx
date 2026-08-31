import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy } from "lucide-react";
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
  const { activeStoreId, storeFeatures } = useMerchant();
  const [publicKey, setPublicKey] = useState<string>("pk_live_xxxxxxxx");
  const origin = window.location.origin;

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

  const enabled = storeFeatures.filter((f) => f.enabled).map((f) => f.feature_id);

  const snippet = `<!-- Fashion AI Platform widget -->
<script
  src="${origin}/widget.js"
  data-public-key="${publicKey}"
  data-features="${enabled.join(",") || "virtual_try_on"}"
  defer
></script>

<!-- Place this where the button should appear on a product page -->
<div
  data-fashion-ai="try-on"
  data-product-image="https://your-store.com/products/dress.jpg"
  data-product-name="Silk Slip Dress"
></div>`;

  const battleSnippet = `<div
  data-fashion-ai="battle"
  data-product-a-image="https://your-store.com/products/a.jpg"
  data-product-a-name="Look A"
  data-product-b-image="https://your-store.com/products/b.jpg"
  data-product-b-name="Look B"
></div>`;

  const manual = `FashionAI.openTryOn({
  productImage: "https://your-store.com/products/dress.jpg",
  productName: "Silk Slip Dress"
});

FashionAI.openBattle({
  productA: { image: "...", name: "Look A" },
  productB: { image: "...", name: "Look B" },
  occasion: "Date"
});`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Product Integration</h1>
        <p className="text-sm text-muted-foreground">
          Drop one script on your product pages. The widget handles the shopper's Try-On Profile for you — your store
          never stores the body photo.
        </p>
      </div>

      {!activeStoreId && (
        <Card className="border-primary/30 bg-primary/5 p-4 text-sm">
          <Link className="text-primary underline" to="/dashboard/stores">
            Connect a store
          </Link>{" "}
          to get your publishable key.
        </Card>
      )}

      <Tabs defaultValue="embed">
        <TabsList>
          <TabsTrigger value="embed">Embed code</TabsTrigger>
          <TabsTrigger value="battle">Outfit Battle</TabsTrigger>
          <TabsTrigger value="js">JavaScript API</TabsTrigger>
        </TabsList>
        <TabsContent value="embed" className="pt-4">
          <Card className="space-y-4 p-6">
            <CodeBlock code={snippet} />
            <p className="text-xs text-muted-foreground">
              Publishable key <code className="text-primary">{publicKey}</code> is safe to expose in your storefront
              HTML.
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
        <h2 className="font-display text-lg">How it works on your product page</h2>
        <ol className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-5">
          {["✨ Try It On", "Widget opens", "Shopper signs in", "AI generates look", "Try another / Battle / Buy"].map(
            (step, i) => (
              <li key={step} className="rounded-lg border border-border/50 p-3">
                <span className="text-primary">{i + 1}.</span> {step}
              </li>
            )
          )}
        </ol>
      </Card>
    </div>
  );
};

export default Integration;
