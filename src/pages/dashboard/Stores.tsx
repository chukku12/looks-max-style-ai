import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createKeyMaterial } from "@/lib/platform";
import { Store as StoreIcon, Trash2 } from "lucide-react";

const platforms = ["custom", "shopify", "woocommerce", "magento", "mobile-app"];

const Stores = () => {
  const { merchant, stores, reload, setActiveStoreId } = useMerchant();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [platform, setPlatform] = useState("custom");
  const [saving, setSaving] = useState(false);

  const createStore = async () => {
    if (!name.trim()) return;
    if (!merchant) {
      toast.error("Your account is still loading — please refresh and try again");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("stores")
      .insert({ merchant_id: merchant.id, name: name.trim(), domain: domain.trim() || null, platform })
      .select("id")
      .single();
    if (error || !data) {
      toast.error(error?.message ?? "Could not create store");
      setSaving(false);
      return;
    }
    // Every store gets an initial key pair so integration can start immediately.
    const material = await createKeyMaterial();
    await supabase.from("api_keys").insert({
      merchant_id: merchant.id,
      store_id: data.id,
      name: "Default key",
      key_prefix: material.prefix,
      key_hash: material.key_hash,
      public_key: material.publicKey,
    });
    setName("");
    setDomain("");
    setActiveStoreId(data.id);
    await reload();
    setSaving(false);
    toast.success("Store connected — secret key available under API & SDK");
  };

  const removeStore = async (id: string) => {
    await supabase.from("stores").delete().eq("id", id);
    await reload();
    toast.success("Store removed");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Store Management</h1>
        <p className="text-sm text-muted-foreground">Connect the storefronts and apps that will use AI features.</p>
      </div>

      <Card className="grid gap-4 p-6 sm:grid-cols-4">
        <div className="space-y-2">
          <Label>Store name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aurora Label" />
        </div>
        <div className="space-y-2">
          <Label>Domain</Label>
          <Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="shop.aurora.com" />
        </div>
        <div className="space-y-2">
          <Label>Platform</Label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {platforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <Button className="w-full" onClick={createStore} disabled={saving || !name.trim()}>
            Connect store
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {stores.map((s) => (
          <Card key={s.id} className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
              <StoreIcon className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{s.name}</div>
              <div className="truncate text-xs text-muted-foreground">
                {s.domain || "No domain"} · {s.platform}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => removeStore(s.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </Card>
        ))}
        {stores.length === 0 && <p className="text-sm text-muted-foreground">No stores connected yet.</p>}
      </div>
    </div>
  );
};

export default Stores;
