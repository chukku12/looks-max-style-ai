import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMerchant } from "@/hooks/useMerchant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const Settings = () => {
  const { merchant, wallet, reload, user } = useMerchant();
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [threshold, setThreshold] = useState(50);

  useEffect(() => {
    if (merchant) {
      setCompany(merchant.company_name);
      setEmail(merchant.contact_email ?? "");
    }
    if (wallet) setThreshold(wallet.low_balance_threshold);
  }, [merchant, wallet]);

  const save = async () => {
    if (!merchant) return;
    await supabase
      .from("merchants")
      .update({ company_name: company, contact_email: email || null })
      .eq("id", merchant.id);
    await supabase
      .from("credit_wallets")
      .update({ low_balance_threshold: threshold })
      .eq("merchant_id", merchant.id);
    await reload();
    toast.success("Settings saved");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">Company profile and platform preferences.</p>
      </div>

      <Card className="max-w-xl space-y-4 p-6">
        <div className="space-y-2">
          <Label>Company name</Label>
          <Input value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Billing contact email</Label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Low-credit warning threshold</Label>
          <Input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            min={0}
          />
        </div>
        <Button onClick={save}>Save changes</Button>
        <p className="text-xs text-muted-foreground">Signed in as {user?.email}</p>
      </Card>
    </div>
  );
};

export default Settings;
