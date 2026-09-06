import { useMemo, useState } from "react";
import { useMerchant } from "@/hooks/useMerchant";
import { buildSnippets, defaultWidgetHost, useWidgetCredentials } from "@/lib/widgetInstall";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const copy = (value: string) => {
  navigator.clipboard.writeText(value);
  toast.success("Copied");
};

const CodeBlock = ({ code }: { code: string }) => (
  <div className="relative">
    <pre className="overflow-x-auto rounded-lg border border-border/60 bg-secondary/50 p-4 text-xs leading-relaxed">
      <code>{code}</code>
    </pre>
    <Button size="icon" variant="ghost" className="absolute right-2 top-2" onClick={() => copy(code)}>
      <Copy className="h-4 w-4" />
    </Button>
  </div>
);

const CopyField = ({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) => (
  <div>
    <Label>{label}</Label>
    <div className="mt-1 flex items-center gap-2">
      <Input readOnly value={value} className={mono ? "font-mono text-xs" : "text-xs"} />
      <Button size="icon" variant="ghost" onClick={() => copy(value)}>
        <Copy className="h-4 w-4" />
      </Button>
    </div>
  </div>
);

const Integration = () => {
  const { merchant, activeStore, activeStoreId, storeFeatures } = useMerchant();
  const { publicKey, keyName, secret, generating, generate, clearSecret } = useWidgetCredentials(
    merchant?.id,
    activeStoreId,
  );
  const [widgetHost, setWidgetHost] = useState<string>(defaultWidgetHost());

  const storeId = activeStoreId ?? "YOUR_STORE_ID";
  const pk = publicKey ?? "";
  const enabled = storeFeatures.filter((f) => f.enabled).map((f) => f.feature_id);

  const snippets = useMemo(
    () => buildSnippets({ host: widgetHost, storeId, publicKey: pk || "YOUR_PUBLISHABLE_KEY" }),
    [widgetHost, storeId, pk],
  );

  const onGenerate = async () => {
    try {
      await generate(publicKey ? "Widget key (rotated)" : "Widget key");
      toast.success("Install code generated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not generate keys");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Widget Integration</h1>
        <p className="text-sm text-muted-foreground">
          Generate a unique widget URL for {activeStore?.name ?? "your store"}. One script tag, any platform — the
          widget renders directly on your product page and your store never stores the shopper's body photo.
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

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg">Install code generator</h2>
            <p className="text-xs text-muted-foreground">
              {publicKey
                ? `Active key: ${keyName ?? "Widget key"}. Regenerating creates a new key — the old one keeps working until you revoke it.`
                : "Create this store's publishable widget key and a secret key for server-side API calls."}
            </p>
          </div>
          <Button onClick={onGenerate} disabled={!activeStoreId || generating}>
            {publicKey ? <RefreshCw className="mr-2 h-4 w-4" /> : <KeyRound className="mr-2 h-4 w-4" />}
            {publicKey ? "Regenerate" : "Generate install code"}
          </Button>
        </div>

        {secret && (
          <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-4">
            <p className="text-sm font-medium">Copy your secret key now — it will not be shown again.</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded bg-secondary px-3 py-2 text-xs">{secret}</code>
              <Button size="icon" variant="ghost" onClick={() => copy(secret)}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSecret}>
                Hide
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Server-side only (REST API, mobile backends). Never place it in storefront HTML.
            </p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <CopyField label="Store ID" value={storeId} />
          <CopyField label="Publishable widget key" value={pk || "— generate to create —"} />
          <div>
            <Label>Widget host (where widget.js is served)</Label>
            <Input
              value={widgetHost}
              onChange={(e) => setWidgetHost(e.target.value)}
              className="mt-1 font-mono text-xs"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Use your published domain so the script loads on external stores.
            </p>
          </div>
          <CopyField label="Your unique widget URL" value={snippets.src} />
        </div>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Enabled features for this store: {enabled.length ? enabled.join(", ") : "none yet"}
        </p>
      </Card>

      <Tabs defaultValue="embed">
        <TabsList className="flex-wrap">
          <TabsTrigger value="embed">Install code</TabsTrigger>
          <TabsTrigger value="shopify">Shopify</TabsTrigger>
          <TabsTrigger value="woo">WooCommerce</TabsTrigger>
          <TabsTrigger value="battle">Outfit Battle</TabsTrigger>
          <TabsTrigger value="react">React</TabsTrigger>
          <TabsTrigger value="js">JavaScript API</TabsTrigger>
        </TabsList>
        <TabsContent value="embed" className="pt-4">
          <Card className="space-y-4 p-6">
            <CodeBlock code={snippets.embed} />
            <p className="text-xs text-muted-foreground">
              The URL carries this store's ID and publishable key, so no extra configuration is needed. Both are safe in
              storefront HTML; secret keys stay server-side.
            </p>
          </Card>
        </TabsContent>
        <TabsContent value="shopify" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={snippets.shopify} />
          </Card>
        </TabsContent>
        <TabsContent value="woo" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={snippets.woo} />
          </Card>
        </TabsContent>
        <TabsContent value="battle" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={snippets.battle} />
          </Card>
        </TabsContent>
        <TabsContent value="react" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={snippets.react} />
          </Card>
        </TabsContent>
        <TabsContent value="js" className="pt-4">
          <Card className="p-6">
            <CodeBlock code={snippets.js} />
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
        <p className="text-xs text-muted-foreground">
          Step-by-step walkthrough:{" "}
          <Link className="text-primary underline" to="/dashboard/guide">
            Integration Guide
          </Link>
          .
        </p>
      </Card>
    </div>
  );
};

export default Integration;
