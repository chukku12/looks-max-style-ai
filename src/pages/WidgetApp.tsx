import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { FUNCTIONS_BASE } from "@/lib/platform";
import TryOnProfileManager, { useTryOnProfile } from "@/components/tryon/TryOnProfileManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Sparkles, Swords, X, Download } from "lucide-react";

const occasions = ["Casual", "Office", "Date", "Party", "Wedding"];

/** Inline shopper auth so the widget works inside an iframe on the merchant's site. */
const WidgetAuth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const fn = mode === "in" ? supabase.auth.signInWithPassword : supabase.auth.signUp;
    const { error } = await fn({ email, password });
    if (error) toast.error(error.message);
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-4 p-6">
      <h1 className="font-display text-2xl">
        {mode === "in" ? "Sign in to your Try-On Profile" : "Create your Try-On Profile"}
      </h1>
      <p className="text-sm text-muted-foreground">
        Your photo stays on the Fashion AI platform — the store never sees or stores it.
      </p>
      <div className="space-y-2">
        <Label>Email</Label>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Password</Label>
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "in" ? "Sign in" : "Create profile"}
      </Button>
      <button type="button" className="w-full text-xs text-muted-foreground underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "New here? Create a Try-On Profile" : "Already have a profile? Sign in"}
      </button>
    </form>
  );
};

const WidgetApp = () => {
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const publicKey = params.get("key") ?? "";
  const mode = params.get("mode") === "battle" ? "battle" : "tryon";

  const product = useMemo(
    () => ({ image: params.get("productImage") ?? "", name: params.get("productName") ?? "" }),
    [params]
  );
  const productA = useMemo(
    () => ({ image: params.get("productAImage") ?? "", name: params.get("productAName") ?? "Look A" }),
    [params]
  );
  const productB = useMemo(
    () => ({ image: params.get("productBImage") ?? "", name: params.get("productBName") ?? "Look B" }),
    [params]
  );

  const { photoUrl, loading: profileLoading, reload } = useTryOnProfile(user?.id);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [battle, setBattle] = useState<null | {
    winner: string; scoreA: number; scoreB: number; reasoning: string; lookA: string; lookB: string;
  }>(null);
  const [occasion, setOccasion] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.background = "transparent";
  }, []);

  const call = async (path: string, body: Record<string, unknown>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const res = await fetch(`${FUNCTIONS_BASE}/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-public-key": publicKey,
        Authorization: `Bearer ${sessionData.session?.access_token ?? ""}`,
      },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Request failed");
    return json;
  };

  const runTryOn = async () => {
    setRunning(true);
    try {
      const json = await call("try-on", { product_image: product.image, product_name: product.name });
      setResult(json.image);
    } catch (e) {
      toast.error(e instanceof Error ? humanize(e.message) : "Try-on failed");
    }
    setRunning(false);
  };

  const runBattle = async () => {
    setRunning(true);
    try {
      const json = await call("battle", { product_a: productA, product_b: productB, occasion });
      setBattle(json);
    } catch (e) {
      toast.error(e instanceof Error ? humanize(e.message) : "Battle failed");
    }
    setRunning(false);
  };

  const humanize = (code: string) =>
    code === "insufficient_credits"
      ? "This store has run out of AI credits."
      : code === "no_tryon_photo"
      ? "Add a full-body photo first."
      : code;

  const close = () => window.parent?.postMessage({ type: "fashion-ai:close" }, "*");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <span className="flex items-center gap-2 font-display">
          {mode === "battle" ? <Swords className="h-4 w-4 text-primary" /> : <Sparkles className="h-4 w-4 text-primary" />}
          {mode === "battle" ? "Outfit Battle" : "Virtual Try-On"}
        </span>
        <Button variant="ghost" size="icon" onClick={close}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {!user ? (
        <WidgetAuth />
      ) : profileLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !photoUrl ? (
        <div className="p-4">
          <TryOnProfileManager userId={user.id} compact />
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {mode === "tryon" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <img src={photoUrl} alt="Your saved photo" className="aspect-[3/4] w-full rounded-lg object-cover" />
                {result ? (
                  <img src={result} alt="Try-on result" className="aspect-[3/4] w-full rounded-lg object-cover" />
                ) : (
                  product.image && (
                    <img src={product.image} alt={product.name} className="aspect-[3/4] w-full rounded-lg object-contain bg-secondary/40" />
                  )
                )}
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={runTryOn} disabled={running || !product.image}>
                  {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                  {result ? "Regenerate" : "Try It On"}
                </Button>
                {result && (
                  <Button variant="secondary" asChild>
                    <a href={result} download="try-on.png">
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {occasions.map((o) => (
                  <button
                    key={o}
                    onClick={() => setOccasion(occasion === o ? null : o)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      occasion === o ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <img src={battle?.lookA ?? productA.image} alt={productA.name} className="aspect-[3/4] w-full rounded-lg object-cover" />
                <img src={battle?.lookB ?? productB.image} alt={productB.name} className="aspect-[3/4] w-full rounded-lg object-cover" />
              </div>
              {battle && (
                <Card className="space-y-2 p-4">
                  <div className="font-display text-lg text-primary">
                    Winner: {battle.winner === "A" ? productA.name : productB.name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {productA.name} {battle.scoreA}/10 · {productB.name} {battle.scoreB}/10
                  </div>
                  <p className="text-sm">{battle.reasoning}</p>
                </Card>
              )}
              <Button className="w-full" onClick={runBattle} disabled={running || !productA.image || !productB.image}>
                {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Swords className="mr-2 h-4 w-4" />}
                {battle ? "Battle again" : "Start Battle"}
              </Button>
            </>
          )}

          <button className="w-full text-xs text-muted-foreground underline" onClick={() => reload()}>
            Manage my Try-On Profile photo
          </button>
        </div>
      )}
    </div>
  );
};

export default WidgetApp;
