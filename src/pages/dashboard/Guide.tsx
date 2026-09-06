import { useMerchant } from "@/hooks/useMerchant";
import { FUNCTIONS_BASE } from "@/lib/platform";
import { buildSnippets, defaultWidgetHost, useWidgetCredentials } from "@/lib/widgetInstall";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Copy, CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const CodeBlock = ({ code, lang }: { code: string; lang?: string }) => (
  <div className="relative">
    {lang && (
      <span className="absolute left-3 top-2 text-[10px] uppercase tracking-widest text-muted-foreground">{lang}</span>
    )}
    <pre className="overflow-x-auto rounded-lg border border-border/60 bg-secondary/50 p-4 pt-7 text-xs leading-relaxed">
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

const Step = ({
  n,
  title,
  done,
  children,
}: {
  n: number;
  title: string;
  done?: boolean;
  children: React.ReactNode;
}) => (
  <Card className="p-6">
    <div className="flex items-start gap-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/40 text-sm text-primary">
        {n}
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl">{title}</h3>
          {done !== undefined &&
            (done ? (
              <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
                <CheckCircle2 className="h-3 w-3" /> Done
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <Circle className="h-3 w-3" /> Pending
              </Badge>
            ))}
        </div>
        <div className="space-y-3 text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  </Card>
);

const Guide = () => {
  const { merchant, stores, activeStore, activeStoreId, storeFeatures, wallet } = useMerchant();
  const { publicKey: activeKey, secret, generating, generate } = useWidgetCredentials(merchant?.id, activeStoreId);
  const origin = defaultWidgetHost();
  const publicKey = activeKey ?? "pk_live_xxxxxxxx";
  const storeId = activeStoreId ?? "YOUR_STORE_ID";
  const generated = buildSnippets({ host: origin, storeId, publicKey });
  const widgetUrl = generated.src;

  const enabled = storeFeatures.filter((f) => f.enabled).map((f) => f.feature_id);

  const embed = `<!-- 1. Load the platform once, before </body> -->
<script
  src="${widgetUrl}"
  defer
></script>

<!-- 2. Drop this where the button should appear on a product page -->
<div
  data-fashion-ai="try-on"
  data-label="✨ Try It On"
  data-product-image="https://your-store.com/products/dress.jpg"
  data-product-name="Silk Slip Dress"
></div>`;

  const battle = `<div
  data-fashion-ai="battle"
  data-label="⚔️ Outfit Battle"
  data-product-a-image="https://your-store.com/products/a.jpg"
  data-product-a-name="Look A"
  data-product-b-image="https://your-store.com/products/b.jpg"
  data-product-b-name="Look B"
  data-occasion="Date"
></div>`;

  const jsApi = `// Open Try-On from your own button / React component
FashionAI.openTryOn({
  productImage: product.image,
  productName: product.title,
});

// Open an Outfit Battle
FashionAI.openBattle({
  productA: { image: a.image, name: a.title },
  productB: { image: b.image, name: b.title },
  occasion: "Wedding", // Casual | Office | Date | Party | Wedding
});`;

  const shopify = `1. Shopify admin → Online Store → Themes → ... → Edit code
2. layout/theme.liquid → paste your unique <script src="…/widget.js?store=…"> tag just before </body>
3. sections/main-product.liquid → paste the try-on <div> where you want the button:

<div
  data-fashion-ai="try-on"
  data-product-image="{{ product.featured_image | image_url: width: 1200 }}"
  data-product-name="{{ product.title | escape }}"
></div>`;

  const woo = `1. WordPress admin → Appearance → Theme File Editor (or a code-snippets plugin)
2. Add the loader script to the site footer:

add_action('wp_footer', function () { ?>
  <script src="${widgetUrl}" defer></script>
<?php });

3. Add the button under the product summary:

add_action('woocommerce_single_product_summary', function () {
  global $product;
  $img = wp_get_attachment_image_url($product->get_image_id(), 'large');
  echo '<div data-fashion-ai="try-on" data-product-image="' . esc_attr($img) .
       '" data-product-name="' . esc_attr($product->get_name()) . '"></div>';
}, 35);`;

  const react = `// React / Next.js storefront
useEffect(() => {
  const s = document.createElement("script");
  s.src = "${widgetUrl}";
  s.defer = true;
  document.body.appendChild(s);
}, []);

<button onClick={() => window.FashionAI.openTryOn({
  productImage: product.image,
  productName: product.title,
})}>✨ Try It On</button>`;

  const mobile = `// Mobile apps: open the hosted widget in an in-app browser / WebView.
// Camera + photo upload work inside the WebView.
const url = "${origin}/widget?store=${storeId}&key=${publicKey}&mode=tryon"
  + "&productImage=" + encodeURIComponent(product.image)
  + "&productName=" + encodeURIComponent(product.title);

// React Native example
<WebView source={{ uri: url }} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} />`;

  const curlConfig = `curl -X POST ${FUNCTIONS_BASE}/config \\
  -H "x-api-key: sk_live_xxxxxxxxxxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{}'`;

  const curlProducts = `curl -X POST ${FUNCTIONS_BASE}/products \\
  -H "x-api-key: sk_live_xxxxxxxxxxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{ "search": "dress" }'`;

  const curlTryOn = `curl -X POST ${FUNCTIONS_BASE}/try-on \\
  -H "x-api-key: sk_live_xxxxxxxxxxxxxxxx" \\
  -H "Authorization: Bearer <SHOPPER_ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_image": "https://your-store.com/products/dress.jpg",
    "product_name": "Silk Slip Dress"
  }'

# 200 → { "id": "...", "image": "data:image/png;base64,..." }`;

  const curlBattle = `curl -X POST ${FUNCTIONS_BASE}/battle \\
  -H "x-api-key: sk_live_xxxxxxxxxxxxxxxx" \\
  -H "Authorization: Bearer <SHOPPER_ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_a": { "image": "https://.../a.jpg", "name": "Look A" },
    "product_b": { "image": "https://.../b.jpg", "name": "Look B" },
    "occasion": "Date"
  }'`;

  const sdk = `// Minimal server-side SDK wrapper (Node / Deno / Bun)
const BASE = "${FUNCTIONS_BASE}";

export function fashionAI(secretKey) {
  const call = async (path, body, shopperToken) => {
    const res = await fetch(\`\${BASE}/\${path}\`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": secretKey,
        ...(shopperToken ? { Authorization: \`Bearer \${shopperToken}\` } : {}),
      },
      body: JSON.stringify(body ?? {}),
    });
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
    return res.json();
  };
  return {
    config: () => call("config", {}),
    products: (search) => call("products", { search }),
    tryOn: (payload, shopperToken) => call("try-on", payload, shopperToken),
    battle: (payload, shopperToken) => call("battle", payload, shopperToken),
  };
}`;

  const errors = `401  Invalid or missing API key      → check the x-api-key header (secret key, not public key)
401  Shopper is not signed in        → send the shopper's Authorization: Bearer token
403  Feature is not enabled          → enable it in Feature Marketplace for THIS store
402  insufficient_credits            → top up in Credits & Usage
428  no_tryon_photo                  → shopper must upload a photo to their Try-On Profile
400  product_image is required       → include a public https image URL`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Complete Integration Guide</h1>
        <p className="text-sm text-muted-foreground">
          Everything a merchant needs: connect a store, enable features, embed the widget, call the REST API and go
          live.
        </p>
      </div>

      <Card className="grid gap-3 p-5 sm:grid-cols-4">
        {[
          { label: "Store connected", ok: stores.length > 0, to: "/dashboard/stores" },
          { label: "Feature enabled", ok: enabled.length > 0, to: "/dashboard/marketplace" },
          { label: "API key created", ok: publicKey !== "pk_live_xxxxxxxx", to: "/dashboard/api" },
          { label: "Credits available", ok: (wallet?.balance ?? 0) > 0, to: "/dashboard/billing" },
        ].map((s) => (
          <Link key={s.label} to={s.to} className="flex items-center gap-2 rounded-lg border border-border/50 p-3 text-sm">
            {s.ok ? (
              <CheckCircle2 className="h-4 w-4 text-primary" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground" />
            )}
            <span className={s.ok ? "" : "text-muted-foreground"}>{s.label}</span>
          </Link>
        ))}
      </Card>

      <div className="space-y-4">
        <Step n={1} title="Connect your store" done={stores.length > 0}>
          <p>
            Go to <Link className="text-primary underline" to="/dashboard/stores">Store Management</Link>, enter your
            store name, domain and platform (Shopify, WooCommerce, Magento, custom site or mobile app) and click
            <strong> Connect store</strong>. A publishable key and a secret key pair are created automatically.
          </p>
          <p>
            Have several storefronts? Create one store per domain — keys, features, usage and analytics are tracked
            separately. Switch the active store with the selector in the top bar.
            {activeStore && <> Current active store: <strong>{activeStore.name}</strong>.</>}
          </p>
        </Step>

        <Step n={2} title="Import your product catalog (optional but recommended)">
          <p>
            In <Link className="text-primary underline" to="/dashboard/catalog">Product Catalog</Link> add a source:
            Shopify, WooCommerce, a JSON/CSV feed URL, or add products manually. Click <strong>Sync</strong> to import.
          </p>
          <p>
            Why: if your product page does not pass an image to the widget, shoppers can search your synced catalog
            inside the widget instead. Products without an image are skipped.
          </p>
        </Step>

        <Step n={3} title="Enable the AI features you want" done={enabled.length > 0}>
          <p>
            Open the <Link className="text-primary underline" to="/dashboard/marketplace">Feature Marketplace</Link> and
            click <strong>Add Feature</strong> on ✨ Virtual Try-On and/or ⚔️ Outfit Battle. Manage or disable them under{" "}
            <Link className="text-primary underline" to="/dashboard/features">Enabled Features</Link>.
          </p>
          <p>
            Features are enabled per store and free to enable — you only pay credits when an AI generation actually
            runs. Requests for a feature that is not enabled return HTTP 403.
          </p>
        </Step>

        <Step n={4} title="Get your API keys" done={publicKey !== "pk_live_xxxxxxxx"}>
          <p>
            In <Link className="text-primary underline" to="/dashboard/api">API &amp; SDK</Link> you have two keys:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Publishable key</strong> (<code className="text-primary">{publicKey}</code>) — safe in
              storefront HTML, used by the JavaScript widget.
            </li>
            <li>
              <strong className="text-foreground">Secret key</strong> (<code>sk_live_…</code>) — shown once at creation.
              Server-side only. Never put it in browser code. Lost it? Create a new key and revoke the old one.
            </li>
          </ul>

          <div className="space-y-3 rounded-lg border border-border/60 bg-secondary/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-foreground">Your unique widget URL</strong>
              <Button size="sm" onClick={() => generate(activeKey ? "Widget key (rotated)" : "Widget key")} disabled={!activeStoreId || generating}>
                {activeKey ? "Regenerate keys" : "Generate install code"}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Input readOnly value={widgetUrl} className="font-mono text-xs" />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard.writeText(widgetUrl);
                  toast.success("Copied");
                }}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs">
              Store ID <code className="text-primary">{storeId}</code> — the URL carries it, so every snippet below is
              already personalised for {activeStore?.name ?? "your store"}.
            </p>
            {secret && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-foreground">Secret key (shown once):</p>
                <code className="block overflow-x-auto rounded bg-secondary px-3 py-2 text-xs">{secret}</code>
              </div>
            )}
            <p className="text-xs">
              Full generator with platform-specific snippets:{" "}
              <Link className="text-primary underline" to="/dashboard/integration">
                Widget Integration
              </Link>
              .
            </p>
          </div>
        </Step>


        <Step n={5} title="Add the widget to your storefront">
          <p>Copy the loader script and one placeholder div per product page.</p>
          <Tabs defaultValue="embed">
            <TabsList className="flex-wrap">
              <TabsTrigger value="embed">Embed code</TabsTrigger>
              <TabsTrigger value="battle">Outfit Battle</TabsTrigger>
              <TabsTrigger value="js">JS API</TabsTrigger>
              <TabsTrigger value="shopify">Shopify</TabsTrigger>
              <TabsTrigger value="woo">WooCommerce</TabsTrigger>
              <TabsTrigger value="react">React</TabsTrigger>
              <TabsTrigger value="mobile">Mobile app</TabsTrigger>
            </TabsList>
            <TabsContent value="embed" className="pt-4"><CodeBlock lang="html" code={embed} /></TabsContent>
            <TabsContent value="battle" className="pt-4"><CodeBlock lang="html" code={battle} /></TabsContent>
            <TabsContent value="js" className="pt-4"><CodeBlock lang="js" code={jsApi} /></TabsContent>
            <TabsContent value="shopify" className="pt-4"><CodeBlock lang="liquid" code={shopify} /></TabsContent>
            <TabsContent value="woo" className="pt-4"><CodeBlock lang="php" code={woo} /></TabsContent>
            <TabsContent value="react" className="pt-4"><CodeBlock lang="tsx" code={react} /></TabsContent>
            <TabsContent value="mobile" className="pt-4"><CodeBlock lang="tsx" code={mobile} /></TabsContent>
          </Tabs>
          <p>
            The loader auto-mounts a button inside every <code>[data-fashion-ai]</code> element, including elements added
            later by your theme's JavaScript.
          </p>
        </Step>

        <Step n={6} title="Understand the shopper flow">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Shopper clicks ✨ Try It On on your product page.</li>
            <li>Our widget opens in a secure iframe on our domain.</li>
            <li>Shopper signs in or creates a Try-On Profile and uploads one full-body photo.</li>
            <li>The saved photo is combined with your product image and the AI generates the look.</li>
            <li>Shopper can try another product, run an Outfit Battle, or return to your page and buy.</li>
          </ol>
          <p>
            The photo lives encrypted in our private storage and is never sent to your servers — so your store carries
            no body-image liability. Shoppers reuse the same profile for every product and every participating store,
            and can replace or delete the photo at any time.
          </p>
        </Step>

        <Step n={7} title="Call the REST API directly (web, backend or mobile)">
          <p>
            Base URL: <code className="text-primary break-all">{FUNCTIONS_BASE}</code> — all endpoints are{" "}
            <code>POST</code> with a JSON body.
          </p>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-foreground">POST /config — store info and enabled features</p>
              <CodeBlock lang="bash" code={curlConfig} />
            </div>
            <div>
              <p className="mb-2 text-foreground">POST /products — search your synced catalog</p>
              <CodeBlock lang="bash" code={curlProducts} />
            </div>
            <div>
              <p className="mb-2 text-foreground">POST /try-on — generate a virtual try-on</p>
              <CodeBlock lang="bash" code={curlTryOn} />
            </div>
            <div>
              <p className="mb-2 text-foreground">POST /battle — compare two looks and pick a winner</p>
              <CodeBlock lang="bash" code={curlBattle} />
            </div>
          </div>
          <p>
            <strong className="text-foreground">Authentication:</strong> every request needs your secret key in{" "}
            <code>x-api-key</code>. Generation endpoints also need the shopper's Try-On Profile session token in{" "}
            <code>Authorization: Bearer …</code>, so results are tied to the right saved photo.
          </p>
        </Step>

        <Step n={8} title="Use the SDK wrapper">
          <p>Drop this helper into your backend for typed, one-line calls.</p>
          <CodeBlock lang="ts" code={sdk} />
        </Step>

        <Step n={9} title="Credits, limits and billing" done={(wallet?.balance ?? 0) > 0}>
          <p>
            Each AI generation deducts credits from your wallet at the cost configured per feature (see{" "}
            <Link className="text-primary underline" to="/dashboard/marketplace">Marketplace</Link>). Enabling a feature
            costs nothing.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Balance, spend history and per-feature usage: <Link className="text-primary underline" to="/dashboard/credits">Credits &amp; Usage</Link></li>
            <li>Top up: <Link className="text-primary underline" to="/dashboard/billing">Billing</Link></li>
            <li>A low-balance banner appears before you run out; at zero, AI calls return <code>402 insufficient_credits</code>.</li>
          </ul>
          <p>Current balance: <strong className="text-foreground">{(wallet?.balance ?? 0).toLocaleString()} credits</strong>.</p>
        </Step>

        <Step n={10} title="Test, monitor and go live">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Open a product page and click the button — the widget should open with your product pre-filled.</li>
            <li>Complete one try-on end to end with a test shopper account.</li>
            <li>Check <Link className="text-primary underline" to="/dashboard/analytics">Analytics</Link> for the generation, latency and credit spend.</li>
            <li>Restrict keys to your production domain in <Link className="text-primary underline" to="/dashboard/settings">Settings</Link>, then roll the snippet out to all product pages.</li>
          </ol>
        </Step>
      </div>

      <Card className="p-6">
        <h2 className="mb-3 font-display text-xl">Troubleshooting &amp; FAQ</h2>
        <Accordion type="single" collapsible>
          <AccordionItem value="e1">
            <AccordionTrigger>Error codes returned by the API</AccordionTrigger>
            <AccordionContent><CodeBlock code={errors} /></AccordionContent>
          </AccordionItem>
          <AccordionItem value="e2">
            <AccordionTrigger>The button does not appear on my product page</AccordionTrigger>
            <AccordionContent className="space-y-2 text-sm text-muted-foreground">
              <p>Check the loader script is present before <code>&lt;/body&gt;</code> and that the browser console shows no blocked request for <code>widget.js</code>.</p>
              <p>Make sure the placeholder <code>&lt;div data-fashion-ai="try-on"&gt;</code> is rendered in the DOM, and that your CSP allows scripts and frames from <code>{origin}</code>.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="e3">
            <AccordionTrigger>Which image should I pass as the product image?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              A publicly reachable https URL of the garment on a plain background or a clean model shot, ideally 1000px+
              on the long edge. Avoid collages, watermarks and lifestyle scenes — the AI reproduces what it sees.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="e4">
            <AccordionTrigger>Do shoppers re-upload their photo on every store?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              No. The Try-On Profile belongs to the platform. The shopper uploads once and consents per store; your
              store never receives or stores the photo.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="e5">
            <AccordionTrigger>Can I use this in a native mobile app?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              Yes — either embed the hosted widget URL in a WebView (fastest), or call the REST API directly from your
              app backend and render the returned image natively.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="e6">
            <AccordionTrigger>How do I rotate or revoke a key?</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              Create a new key in API &amp; SDK, deploy it to your storefront, then revoke the old one. Revoked keys stop
              working immediately.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>
    </div>
  );
};

export default Guide;
