import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const Analytics = () => {
  const { merchant, catalog } = useMerchant();
  const [rows, setRows] = useState<{ feature_id: string; created_at: string; credits_used: number }[]>([]);

  useEffect(() => {
    if (!merchant) return;
    supabase
      .from("usage_events")
      .select("feature_id, created_at, credits_used")
      .eq("merchant_id", merchant.id)
      .gte("created_at", new Date(Date.now() - 29 * 864e5).toISOString())
      .then(({ data }) => setRows(data ?? []));
  }, [merchant]);

  const days = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5);
    const key = d.toISOString().slice(0, 10);
    return {
      day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      calls: rows.filter((r) => r.created_at.slice(0, 10) === key).length,
      credits: rows.filter((r) => r.created_at.slice(0, 10) === key).reduce((s, r) => s + r.credits_used, 0),
    };
  });

  const byFeature = catalog
    .map((f) => ({ name: f.name, calls: rows.filter((r) => r.feature_id === f.feature_id).length }))
    .filter((f) => f.calls > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Analytics</h1>
        <p className="text-sm text-muted-foreground">AI engagement across your connected stores.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">AI calls (30d)</div>
          <div className="font-display text-3xl">{rows.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">Credits spent (30d)</div>
          <div className="font-display text-3xl">{rows.reduce((s, r) => s + r.credits_used, 0)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-muted-foreground">Most used feature</div>
          <div className="font-display text-xl">
            {byFeature.sort((a, b) => b.calls - a.calls)[0]?.name ?? "—"}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-display text-lg">Daily AI calls</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="calls" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-display text-lg">Usage by feature</h2>
        {byFeature.length === 0 ? (
          <p className="text-sm text-muted-foreground">No AI usage recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {byFeature.map((f) => (
              <li key={f.name} className="flex justify-between border-b border-border/40 pb-2">
                <span>{f.name}</span>
                <span className="text-muted-foreground">{f.calls} calls</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default Analytics;
