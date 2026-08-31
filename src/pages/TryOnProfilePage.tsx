import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import TryOnProfileManager from "@/components/tryon/TryOnProfileManager";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";

interface Generation {
  id: string;
  product_name: string | null;
  result_image_url: string | null;
  created_at: string;
}

const TryOnProfilePage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<Generation[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("tryon_generations")
      .select("id, product_name, result_image_url, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => setHistory((data ?? []) as Generation[]));
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?next=/try-on-profile" replace />;

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => navigate("/")}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <h1 className="font-display text-3xl">Your Try-On Profile</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Upload one full-body photo and reuse it for every product, at every participating store.
      </p>

      <TryOnProfileManager userId={user.id} />

      <Card className="mt-6 p-6">
        <h2 className="mb-4 font-display text-lg">Recent try-ons</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No try-ons yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {history.map((g) => (
              <figure key={g.id} className="overflow-hidden rounded-lg border border-border/60">
                {g.result_image_url && (
                  <img src={g.result_image_url} alt={g.product_name ?? "Try-on result"} className="aspect-[3/4] w-full object-cover" />
                )}
                <figcaption className="truncate p-2 text-[11px] text-muted-foreground">
                  {g.product_name ?? "Look"}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default TryOnProfilePage;
