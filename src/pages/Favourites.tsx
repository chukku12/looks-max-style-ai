import { useState, useEffect } from "react";
import { Heart, Download, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Favourite {
  id: string;
  image_url: string;
  occasion: string | null;
  prompt: string | null;
  created_at: string;
}

const Favourites = () => {
  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFavourites();
  }, []);

  const fetchFavourites = async () => {
    const { data, error } = await supabase
      .from("outfit_favourites")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load favourites");
    } else {
      setFavourites(data || []);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("outfit_favourites").delete().eq("id", id);
    if (error) {
      toast.error("Failed to remove from favourites");
    } else {
      setFavourites((prev) => prev.filter((f) => f.id !== id));
      toast.success("Removed from favourites");
    }
  };

  const handleDownload = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `outfit-${index + 1}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch {
      toast.error("Download failed");
    }
  };

  if (loading) {
    return (
      <div className="px-5 pt-14 pb-28 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-5 pt-14 pb-28">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">
          My <span className="text-gold-gradient">Favourites</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          {favourites.length} saved outfit{favourites.length !== 1 ? "s" : ""}
        </p>
      </div>

      {favourites.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-foreground font-body font-semibold mb-1">No favourites yet</p>
          <p className="text-muted-foreground text-sm font-body">
            Generate outfits and save the ones you love!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {favourites.map((fav, index) => (
            <div key={fav.id} className="glass-card rounded-2xl overflow-hidden animate-fade-up">
              <div className="aspect-square relative">
                <img
                  src={fav.image_url}
                  alt={`Outfit ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button
                    onClick={() => handleDownload(fav.image_url, index)}
                    className="w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                  >
                    <Download className="w-3.5 h-3.5 text-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(fav.id)}
                    className="w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                </div>
              </div>
              <div className="p-3">
                {fav.occasion && (
                  <span className="text-xs font-body font-medium text-primary capitalize">
                    {fav.occasion}
                  </span>
                )}
                <p className="text-xs text-muted-foreground font-body mt-0.5">
                  {new Date(fav.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favourites;
