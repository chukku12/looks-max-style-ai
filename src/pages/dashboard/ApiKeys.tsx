import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { createKeyMaterial, FUNCTIONS_BASE } from "@/lib/platform";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Copy, KeyRound, Trash2 } from "lucide-react";

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  public_key: string | null;
  revoked: boolean;
  last_used_at: string | null;
  created_at: string;
}

const ApiKeys = () => {
  const { merchant, activeStoreId } = useMerchant();
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [name, setName] = useState("Production key");
  const [revealed, setRevealed] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");

  const load = useCallback(async () => {
    if (!activeStoreId) return;
    const { data } = await supabase
      .from("api_keys")
      .select("id, name, key_prefix, public_key, revoked, last_used_at, created_at")
      .eq("store_id", activeStoreId)
      .order("created_at", { ascending: false });
    setKeys((data ?? []) as ApiKeyRow[]);
  }, [activeStoreId]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    if (!merchant || !activeStoreId) return toast.error("Connect a store first");
    const material = await createKeyMaterial();
    await supabase.from("api_keys").insert({
      merchant_id: merchant.id,
      store_id: activeStoreId,
      name,
      key_prefix: material.prefix,
      key_hash: material.key_hash,
      public_key: material.publicKey,
    });
    setRevealed(material.secret);
    await load();
  };

  const revoke = async (id: string) => {
    await supabase.from("api_keys").update({ revoked: true }).eq("id", id);
    await load();
    toast.success("Key revoked");
  };

  const saveWebhook = async () => {
    if (!merchant || !activeStoreId || !webhookUrl) return;
    await supabase.from("webhooks").insert({
      merchant_id: merchant.id,
      store_id: activeStoreId,
      url: webhookUrl,
    });
    setWebhookUrl("");
    toast.success("Webhook saved");
  };

  const curl = `curl -X POST ${FUNCTIONS_BASE}/try-on \\
  -H "x-api-key: sk_live_..." \\
  -H "Authorization: Bearer <shopper_platform_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"product_image":"https://.../dress.jpg","product_name":"Silk Slip Dress"}'`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">API &amp; SDK</h1>
        <p className="text-sm text-muted-foreground">
          Server-to-server and mobile-app access. Secret keys are shown once and stored hashed.
        </p>
      </div>

      <Card className="grid gap-4 p-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2">
          <Label>Key name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Button onClick={create} disabled={!activeStoreId}>
          <KeyRound className="mr-2 h-4 w-4" /> Generate key
        </Button>
      </Card>

      {revealed && (
        <Card className="space-y-2 border-primary/40 bg-primary/5 p-5">
          <p className="text-sm font-medium">Copy your secret key now — it won't be shown again.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded bg-secondary px-3 py-2 text-xs">{revealed}</code>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                navigator.clipboard.writeText(revealed);
                toast.success("Copied");
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      <Card className="divide-y divide-border/50 p-0">
        {keys.map((k) => (
          <div key={k.id} className="flex items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{k.name}</div>
              <div className="truncate text-xs text-muted-foreground">
                {k.key_prefix}••• · public {k.public_key} ·{" "}
                {k.last_used_at ? `used ${new Date(k.last_used_at).toLocaleDateString()}` : "never used"}
              </div>
            </div>
            {k.revoked ? (
              <span className="text-xs text-destructive">Revoked</span>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => revoke(k.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            )}
          </div>
        ))}
        {keys.length === 0 && <p className="p-4 text-sm text-muted-foreground">No API keys yet.</p>}
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="font-display text-lg">REST example</h2>
        <pre className="overflow-x-auto rounded-lg border border-border/60 bg-secondary/50 p-4 text-xs">
          <code>{curl}</code>
        </pre>
        <p className="text-xs text-muted-foreground">
          Endpoints: <code className="text-primary">/try-on</code>, <code className="text-primary">/battle</code>,{" "}
          <code className="text-primary">/config</code>. The same endpoints back the mobile SDK.
        </p>
      </Card>

      <Card className="grid gap-4 p-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2">
          <Label>Webhook URL</Label>
          <Input
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://your-store.com/hooks/fashion-ai"
          />
          <p className="text-[11px] text-muted-foreground">Receives tryon.completed and battle.completed events.</p>
        </div>
        <Button variant="secondary" onClick={saveWebhook}>
          Save webhook
        </Button>
      </Card>
    </div>
  );
};

export default ApiKeys;
