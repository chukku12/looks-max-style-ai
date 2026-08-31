import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Store, Coins, Activity, ArrowRight } from "lucide-react";

const Overview = () => {
  const { merchant, stores, wallet, storeFeatures, catalog } = useMerchant();
  const [events, setEvents] = useState<{ feature_id: string; credits_used: number; created_at: string }[]>([]);

  useEffect(() => {
    if (!merchant) return;
    supabase
      .from("usage_events")
      .select("feature_id, credits_used, created_at")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => setEvents(data ?? []));
  }, [merchant]);

  const enabledCount = storeFeatures.filter((f) => f.enabled).length;
  const totalUsed = events.reduce((sum, e) => sum + e.credits_used, 0);
  const nameOf = (id: string) => catalog.find((c) => c.feature_id === id)?.name ?? id;

  const stats = [
    { label: "Connected stores", value: stores.length, icon: Store },
    { label: "Enabled features", value: enabledCount, icon: Sparkles },
    { label: "Credit balance", value: (wallet?.balance ?? 0).toLocaleString(), icon: Coins },
    { label: "Recent credits used", value: totalUsed, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back{merchant ? `, ${merchant.company_name}` : ""}. Here's your platform at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="p-5">
            <Icon className="mb-3 h-5 w-5 text-primary" />
            <div className="font-display text-2xl">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </Card>
        ))}
      </div>

      {stores.length === 0 && (
        <Card className="flex flex-col items-start gap-3 border-primary/30 bg-primary/5 p-6">
          <h2 className="font-display text-xl">Connect your first store</h2>
          <p className="text-sm text-muted-foreground">
            Create a store, enable AI features from the marketplace, then copy your embed code.
          </p>
          <Button asChild>
            <Link to="/dashboard/stores">
              Connect store <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-display text-lg">Setup checklist</h2>
          <ol className="space-y-3 text-sm">
            {[
              ["Connect store", stores.length > 0, "/dashboard/stores"],
              ["Select AI features", enabledCount > 0, "/dashboard/marketplace"],
              ["Configure widget", enabledCount > 0, "/dashboard/integration"],
              ["Copy integration code", enabledCount > 0, "/dashboard/integration"],
            ].map(([label, done, href], i) => (
              <li key={label as string} className="flex items-center gap-3">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </span>
                <Link to={href as string} className="flex-1 hover:text-primary">
                  {label as string}
                </Link>
                <span className="text-xs text-muted-foreground">{done ? "Done" : "Pending"}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-display text-lg">Recent AI usage</h2>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No AI calls yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {events.map((e, i) => (
                <li key={i} className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span>{nameOf(e.feature_id)}</span>
                  <span className="text-xs text-muted-foreground">
                    −{e.credits_used} · {new Date(e.created_at).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Overview;
