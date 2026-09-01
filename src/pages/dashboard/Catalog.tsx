import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, RefreshCw, Trash2, PackageSearch, Plus } from "lucide-react";

type SourceType = "shopify" | "woocommerce" | "feed" | "manual";

interface CatalogSource {
  id: string;
  store_id: string;
  type: SourceType;
  name: string;
  config: Record<string, string>;
  status: string;
  last_error: string | null;
  last_synced_at: string | null;
  product_count: number;
}

interface Product {
  id: string;
  title: string;
  image_url: string | null;
  product_url: string | null;
  price: number | null;
  currency: string;
  category: string | null;
  source_id: string | null;
}

const typeLabels: Record<SourceType, string> = {
  shopify: "Shopify store",
  woocommerce: "WooCommerce store",
  feed: "Product feed (JSON / CSV)",
  manual: "Manual products",
};

const Catalog = () => {
  const { merchant, activeStore } = useMerchant();
  const [sources, setSources] = useState<CatalogSource[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);

  const [type, setType] = useState<SourceType>("shopify");
  const [name, setName] = useState("");
  const [config, setConfig] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Manual product form
  const [manualTitle, setManualTitle] = useState("");
  const [manualImage, setManualImage] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualPrice, setManualPrice] = useState("");

  const load = useCallback(async () => {
    if (!activeStore) {
      setSources([]);
      setProducts([]);
      setLoading(false);
      return;
    }
    const [{ data: s }, { data: p }] = await Promise.all([
      supabase.from("catalog_sources").select("*").eq("store_id", activeStore.id).order("created_at"),
      supabase
        .from("products")
        .select("id, title, image_url, product_url, price, currency, category, source_id")
        .eq("store_id", activeStore.id)
        .order("updated_at", { ascending: false })
        .limit(60),
    ]);
    setSources((s ?? []) as unknown as CatalogSource[]);
    setProducts((p ?? []) as Product[]);
    setLoading(false);
  }, [activeStore]);

  useEffect(() => {
    load();
  }, [load]);

  const field = (key: string, label: string, placeholder: string, secret = false) => (
    <div className="space-y-2" key={key}>
      <Label>{label}</Label>
      <Input
        type={secret ? "password" : "text"}
        value={config[key] ?? ""}
        placeholder={placeholder}
        onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
      />
    </div>
  );

  const createSource = async () => {
    if (!merchant || !activeStore) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("catalog_sources")
      .insert({
        merchant_id: merchant.id,
        store_id: activeStore.id,
        type,
        name: name.trim() || typeLabels[type],
        config,
      })
      .select("*")
      .single();
    setSaving(false);
    if (error || !data) {
      toast.error("Could not save the connection");
      return;
    }
    setName("");
    setConfig({});
    await load();
    if (type !== "manual") await sync(data.id as string);
    else toast.success("Manual catalog created — add products below");
  };

  const sync = async (id: string) => {
    setSyncing(id);
    const { data: sessionData } = await supabase.auth.getSession();
    const { data, error } = await supabase.functions.invoke("catalog-sync", {
      body: { source_id: id },
      headers: { Authorization: `Bearer ${sessionData.session?.access_token ?? ""}` },
    });
    setSyncing(null);
    if (error) {
      const details = "context" in error ? await (error as { context: Response }).context.text() : error.message;
      let message = details;
      try {
        message = JSON.parse(details).error ?? details;
      } catch {
        /* keep raw text */
      }
      toast.error(message || "Sync failed");
    } else {
      toast.success(`Imported ${data?.synced ?? 0} products`);
    }
    await load();
  };

  const removeSource = async (id: string) => {
    await supabase.from("catalog_sources").delete().eq("id", id);
    await load();
    toast.success("Connection removed");
  };

  const addManualProduct = async (sourceId: string) => {
    if (!merchant || !activeStore || !manualTitle.trim() || !manualImage.trim()) return;
    const { error } = await supabase.from("products").insert({
      merchant_id: merchant.id,
      store_id: activeStore.id,
      source_id: sourceId,
      external_id: crypto.randomUUID(),
      title: manualTitle.trim(),
      image_url: manualImage.trim(),
      product_url: manualUrl.trim() || null,
      price: manualPrice ? Number(manualPrice) : null,
    });
    if (error) {
      toast.error("Could not add product");
      return;
    }
    setManualTitle("");
    setManualImage("");
    setManualUrl("");
    setManualPrice("");
    await load();
    toast.success("Product added");
  };

  const removeProduct = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    await load();
  };

  const manualSource = sources.find((s) => s.type === "manual");

  if (!activeStore) {
    return (
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Product Catalog</h1>
        <p className="text-sm text-muted-foreground">Connect a store first under Store Management.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Product Catalog</h1>
        <p className="text-sm text-muted-foreground">
          Link {activeStore.name}'s products so shoppers can try them on directly inside the widget.
        </p>
      </div>

      <Card className="space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Catalog source</Label>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as SourceType);
                setConfig({});
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {(Object.keys(typeLabels) as SourceType[]).map((t) => (
                <option key={t} value={t}>
                  {typeLabels[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Label</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={typeLabels[type]} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {type === "shopify" && (
            <>
              {field("domain", "Store domain", "aurora-label.myshopify.com")}
              {field("storefront_token", "Storefront API token (optional)", "shpat_…", true)}
            </>
          )}
          {type === "woocommerce" && (
            <>
              {field("base_url", "Store URL", "https://shop.aurora.com")}
              {field("consumer_key", "Consumer key", "ck_…", true)}
              {field("consumer_secret", "Consumer secret", "cs_…", true)}
            </>
          )}
          {type === "feed" && field("url", "Feed URL", "https://shop.aurora.com/products.json")}
          {type === "manual" && (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Add products by hand — useful for testing or a small curated try-on collection.
            </p>
          )}
        </div>

        {type === "shopify" && (
          <p className="text-xs text-muted-foreground">
            Without a token we import from your storefront's public product list. Add a Storefront API token for
            private or unpublished catalogs.
          </p>
        )}

        <Button onClick={createSource} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          Connect catalog
        </Button>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {sources.map((s) => (
          <Card key={s.id} className="space-y-3 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                <PackageSearch className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {typeLabels[s.type]} · {s.product_count} products
                  {s.last_synced_at ? ` · synced ${new Date(s.last_synced_at).toLocaleString()}` : ""}
                </div>
              </div>
              <Badge variant={s.status === "error" ? "destructive" : s.status === "connected" ? "default" : "secondary"}>
                {s.status}
              </Badge>
            </div>
            {s.last_error && <p className="text-xs text-destructive">{s.last_error}</p>}
            <div className="flex gap-2">
              {s.type !== "manual" && (
                <Button size="sm" variant="secondary" onClick={() => sync(s.id)} disabled={syncing === s.id}>
                  {syncing === s.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-2 h-4 w-4" />
                  )}
                  Sync now
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => removeSource(s.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </Card>
        ))}
        {sources.length === 0 && !loading && (
          <p className="text-sm text-muted-foreground">No catalog connected yet.</p>
        )}
      </div>

      {manualSource && (
        <Card className="grid gap-4 p-6 sm:grid-cols-5">
          <div className="space-y-2 sm:col-span-2">
            <Label>Product name</Label>
            <Input value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="Linen blazer" />
          </div>
          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input value={manualImage} onChange={(e) => setManualImage(e.target.value)} placeholder="https://…jpg" />
          </div>
          <div className="space-y-2">
            <Label>Product URL</Label>
            <Input value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder="https://…" />
          </div>
          <div className="space-y-2">
            <Label>Price</Label>
            <div className="flex gap-2">
              <Input value={manualPrice} onChange={(e) => setManualPrice(e.target.value)} placeholder="129" />
              <Button onClick={() => addManualProduct(manualSource.id)} disabled={!manualTitle || !manualImage}>
                Add
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div>
        <h2 className="mb-3 font-display text-xl">Products in the widget</h2>
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : products.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No products imported yet — connect a catalog above and hit Sync now.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map((p) => (
              <Card key={p.id} className="overflow-hidden">
                {p.image_url && (
                  <img src={p.image_url} alt={p.title} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                )}
                <div className="space-y-1 p-3">
                  <div className="truncate text-sm font-medium">{p.title}</div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{p.price != null ? `${p.currency} ${p.price}` : p.category ?? "—"}</span>
                    <button onClick={() => removeProduct(p.id)} aria-label={`Remove ${p.title}`}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Catalog;
