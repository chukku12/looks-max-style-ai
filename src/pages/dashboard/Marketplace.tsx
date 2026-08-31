import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  Sparkles, Swords, Bot, Shirt, Ruler, Camera, MessageCircle, Check, Lock,
} from "lucide-react";

const icons: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  swords: Swords,
  bot: Bot,
  shirt: Shirt,
  ruler: Ruler,
  camera: Camera,
  "message-circle": MessageCircle,
};

const Marketplace = () => {
  const { merchant, catalog, activeStoreId, storeFeatures, reload } = useMerchant();

  const enable = async (featureId: string) => {
    if (!merchant || !activeStoreId) {
      toast.error("Connect a store first");
      return;
    }
    const existing = storeFeatures.find((f) => f.feature_id === featureId);
    if (existing) {
      await supabase.from("merchant_features").update({ enabled: true }).eq("id", existing.id);
    } else {
      const config = catalog.find((c) => c.feature_id === featureId)?.default_config ?? {};
      await supabase.from("merchant_features").insert({
        merchant_id: merchant.id,
        store_id: activeStoreId,
        feature_id: featureId,
        enabled: true,
        config: config as never,
      });
    }
    await reload();
    toast.success("Feature added to your store");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">AI Feature Marketplace</h1>
        <p className="text-sm text-muted-foreground">
          Pick the AI features you want on your storefront. You only pay for the AI usage they generate.
        </p>
      </div>

      {!activeStoreId && (
        <Card className="border-primary/30 bg-primary/5 p-4 text-sm">
          Connect a store first to enable features.{" "}
          <Link className="text-primary underline" to="/dashboard/stores">
            Store Management
          </Link>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {catalog.map((f) => {
          const Icon = icons[f.icon ?? ""] ?? Sparkles;
          const enabled = storeFeatures.some((s) => s.feature_id === f.feature_id && s.enabled);
          const comingSoon = f.status !== "available";
          return (
            <Card key={f.feature_id} className="flex flex-col gap-4 p-6">
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground">
                  {f.credit_cost} credits / use
                </span>
              </div>
              <div className="flex-1">
                <h2 className="font-display text-lg">{f.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{f.description}</p>
              </div>
              {comingSoon ? (
                <Button variant="secondary" disabled className="w-full">
                  <Lock className="mr-2 h-4 w-4" /> Coming Soon
                </Button>
              ) : enabled ? (
                <Button variant="secondary" disabled className="w-full">
                  <Check className="mr-2 h-4 w-4" /> Enabled
                </Button>
              ) : (
                <Button className="w-full" onClick={() => enable(f.feature_id)} disabled={!activeStoreId}>
                  Add Feature
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default Marketplace;
