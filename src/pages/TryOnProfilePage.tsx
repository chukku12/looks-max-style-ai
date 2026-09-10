import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import TryOnProfileManager from "@/components/tryon/TryOnProfileManager";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Heart, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Generation {
  id: string;
  product_name: string | null;
  product_url: string | null;
  result_image_url: string | null;
  saved: boolean;
  created_at: string;
}

const TryOnProfilePage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<Generation[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("tryon_generations")
      .select("id, product_name, product_url, result_image_url, saved, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60);
    setHistory((data ?? []) as Generation[]);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSaved = async (item: Generation) => {
    setHistory((prev) => prev.map((g) => (g.id === item.id ? { ...g, saved: !g.saved } : g)));
    const { error } = await supabase.from("tryon_generations").update({ saved: !item.saved }).eq("id", item.id);
    if (error) {
      toast.error("Could not update this look");
      load();
    }
  };

  const remove = async (item: Generation) => {
    setHistory((prev) => prev.filter((g) => g.id !== item.id));
    const { error } = await supabase.from("tryon_generations").delete().eq("id", item.id);
    if (error) {
      toast.error("Could not delete this look");
      load();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?next=/try-on-profile" replace />;

  const visible = savedOnly ? history.filter((g) => g.saved) : history;

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => navigate("/")}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <h1 className="font-display text-3xl">Your Try-On Profile</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Upload one full-body photo and reuse it for every product, at every participating store. Replace it any time.
      </p>

      <TryOnProfileManager userId={user.id} />

      <Card className="mt-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg">Try-on history</h2>
          <div className="flex gap-2">
            <Button size="sm" variant={savedOnly ? "ghost" : "secondary"} onClick={() => setSavedOnly(false)}>
              All
            </Button>
            <Button size="sm" variant={savedOnly ? "secondary" : "ghost"} onClick={() => setSavedOnly(true)}>
              Saved
            </Button>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {savedOnly ? "No saved looks yet." : "No try-ons yet."}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {visible.map((g) => (
              <figure key={g.id} className="overflow-hidden rounded-lg border border-border/60">
                {g.result_image_url && (
                  <img
                    src={g.result_image_url}
                    alt={g.product_name ?? "Try-on result"}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                )}
                <figcaption className="space-y-1 p-2">
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {g.product_name ?? "Look"}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      aria-label={g.saved ? "Remove from saved" : "Save this look"}
                      onClick={() => toggleSaved(g)}
                    >
                      <Heart className={`h-3.5 w-3.5 ${g.saved ? "fill-primary text-primary" : ""}`} />
                    </Button>
                    {g.result_image_url && (
                      <a href={g.result_image_url} download target="_blank" rel="noreferrer" aria-label="Download look">
                        <Button size="icon" variant="ghost" className="h-7 w-7">
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      aria-label="Delete look"
                      onClick={() => remove(g)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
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
