import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface UsageRow {
  feature_id: string;
  credits_used: number;
  created_at: string;
  status: string;
}
interface TxRow {
  amount: number;
  type: string;
  description: string | null;
  created_at: string;
}

const Credits = () => {
  const { merchant, wallet, catalog } = useMerchant();
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [tx, setTx] = useState<TxRow[]>([]);

  useEffect(() => {
    if (!merchant) return;
    supabase
      .from("usage_events")
      .select("feature_id, credits_used, created_at, status")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => setUsage((data ?? []) as UsageRow[]));
    supabase
      .from("credit_transactions")
      .select("amount, type, description, created_at")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => setTx((data ?? []) as TxRow[]));
  }, [merchant]);

  const used = usage.reduce((s, u) => s + u.credits_used, 0);
  const perFeature = catalog
    .map((f) => ({
      name: f.name,
      cost: f.credit_cost,
      calls: usage.filter((u) => u.feature_id === f.feature_id).length,
      credits: usage.filter((u) => u.feature_id === f.feature_id).reduce((s, u) => s + u.credits_used, 0),
    }))
    .filter((f) => f.calls > 0 || f.cost > 0);

  const balance = wallet?.balance ?? 0;
  const low = wallet ? balance <= wallet.low_balance_threshold : false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Credits &amp; Usage</h1>
        <p className="text-sm text-muted-foreground">
          Features are free to enable — you only spend credits when AI actually runs.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">Current balance</div>
          <div className={`font-display text-3xl ${low ? "text-destructive" : "text-primary"}`}>
            {balance.toLocaleString()}
          </div>
          <Progress value={Math.min(100, (balance / 1000) * 100)} className="mt-3" />
        </Card>
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">Credits used (recent)</div>
          <div className="font-display text-3xl">{used.toLocaleString()}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">AI calls</div>
          <div className="font-display text-3xl">{usage.length}</div>
        </Card>
      </div>

      {low && (
        <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          Low balance. Top up under Billing to keep your storefront features running.
        </Card>
      )}

      <Card className="p-6">
        <h2 className="mb-4 font-display text-lg">Feature-wise usage &amp; pricing</h2>
        <div className="space-y-3">
          {perFeature.map((f) => (
            <div key={f.name} className="flex items-center justify-between border-b border-border/40 pb-2 text-sm">
              <span>{f.name}</span>
              <span className="text-xs text-muted-foreground">
                {f.cost} credits/use · {f.calls} calls · {f.credits} credits
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-display text-lg">Usage history</h2>
          {usage.length === 0 ? (
            <p className="text-sm text-muted-foreground">No usage yet.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
              {usage.map((u, i) => (
                <li key={i} className="flex justify-between border-b border-border/40 pb-1.5">
                  <span>{catalog.find((c) => c.feature_id === u.feature_id)?.name ?? u.feature_id}</span>
                  <span className="text-xs text-muted-foreground">
                    −{u.credits_used} · {new Date(u.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-display text-lg">Credit transactions</h2>
          <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
            {tx.map((t, i) => (
              <li key={i} className="flex justify-between border-b border-border/40 pb-1.5">
                <span>{t.description ?? t.type}</span>
                <span className={t.amount > 0 ? "text-primary" : "text-muted-foreground"}>
                  {t.amount > 0 ? "+" : ""}
                  {t.amount}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default Credits;
