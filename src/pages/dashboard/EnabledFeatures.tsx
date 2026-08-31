import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";
import { Link } from "react-router-dom";

const EnabledFeatures = () => {
  const { catalog, storeFeatures, reload } = useMerchant();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const toggle = async (id: string, enabled: boolean) => {
    await supabase.from("merchant_features").update({ enabled }).eq("id", id);
    await reload();
  };

  const saveConfig = async (id: string, current: Record<string, unknown>) => {
    const label = drafts[id] ?? (current.button_label as string) ?? "";
    await supabase
      .from("merchant_features")
      .update({ config: { ...current, button_label: label } as never })
      .eq("id", id);
    await reload();
    toast.success("Configuration saved");
  };

  if (storeFeatures.length === 0) {
    return (
      <div className="space-y-3">
        <h1 className="font-display text-3xl">Enabled Features</h1>
        <p className="text-sm text-muted-foreground">
          Nothing enabled yet — browse the{" "}
          <Link className="text-primary underline" to="/dashboard/marketplace">
            marketplace
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Enabled Features</h1>
        <p className="text-sm text-muted-foreground">Turn features on or off per store and tune their configuration.</p>
      </div>

      <div className="space-y-4">
        {storeFeatures.map((f) => {
          const meta = catalog.find((c) => c.feature_id === f.feature_id);
          const config = (f.config ?? {}) as Record<string, unknown>;
          return (
            <Card key={f.id} className="space-y-4 p-6">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <h2 className="font-display text-lg">{meta?.name ?? f.feature_id}</h2>
                  <p className="text-sm text-muted-foreground">{meta?.description}</p>
                </div>
                <span className="text-xs text-muted-foreground">{meta?.credit_cost} credits / use</span>
                <Switch checked={f.enabled} onCheckedChange={(v) => toggle(f.id, v)} />
              </div>
              <div className="grid gap-3 border-t border-border/50 pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div className="space-y-2">
                  <Label className="text-xs">Widget button label</Label>
                  <Input
                    value={drafts[f.id] ?? (config.button_label as string) ?? "✨ Try It On"}
                    onChange={(e) => setDrafts({ ...drafts, [f.id]: e.target.value })}
                  />
                </div>
                <Button variant="secondary" onClick={() => saveConfig(f.id, config)}>
                  Save
                </Button>
              </div>
              <div className="text-[11px] text-muted-foreground">
                Feature ID <code className="text-primary">{f.feature_id}</code> · Endpoint{" "}
                <code className="text-primary">{meta?.api_endpoint ?? "—"}</code>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default EnabledFeatures;
