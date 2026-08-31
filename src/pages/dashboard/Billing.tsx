import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";

const packs = [
  { credits: 500, price: "$29", tag: "Starter" },
  { credits: 2000, price: "$99", tag: "Growth" },
  { credits: 10000, price: "$399", tag: "Scale" },
];

const Billing = () => {
  const { merchant, wallet, reload } = useMerchant();
  const [busy, setBusy] = useState<number | null>(null);

  const buy = async (credits: number) => {
    if (!merchant || !wallet) return;
    setBusy(credits);
    await supabase
      .from("credit_wallets")
      .update({ balance: wallet.balance + credits, updated_at: new Date().toISOString() })
      .eq("merchant_id", merchant.id);
    await supabase.from("credit_transactions").insert({
      merchant_id: merchant.id,
      amount: credits,
      type: "purchase",
      description: `${credits} credit pack`,
    });
    await reload();
    setBusy(null);
    toast.success(`${credits} credits added`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Usage-based pricing. Buy credits up front and spend them across any enabled AI feature.
        </p>
      </div>

      <Card className="p-6">
        <div className="text-xs text-muted-foreground">Current balance</div>
        <div className="font-display text-4xl text-primary">{(wallet?.balance ?? 0).toLocaleString()}</div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {packs.map((p) => (
          <Card key={p.credits} className="flex flex-col gap-3 p-6">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">{p.tag}</span>
            <div className="font-display text-3xl">{p.credits.toLocaleString()}</div>
            <div className="text-sm text-muted-foreground">credits · {p.price}</div>
            <Button className="mt-2" onClick={() => buy(p.credits)} disabled={busy !== null}>
              Add credits
            </Button>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Payment processing is not connected yet — credit packs are applied instantly for now.
      </p>
    </div>
  );
};

export default Billing;
