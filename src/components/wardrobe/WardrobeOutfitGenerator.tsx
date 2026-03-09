import { useState } from "react";
import { X, Sparkles, Loader2, Download, Heart, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import type { WardrobeItem } from "@/pages/Wardrobe";

const occasions = [
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "office", label: "Office", emoji: "💼" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Date", emoji: "❤️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "gym", label: "Gym", emoji: "💪" },
];

interface Props {
  items: WardrobeItem[];
  onClose: () => void;
}

interface GeneratedResult {
  suggestion: string;
  image_url?: string;
}

const WardrobeOutfitGenerator = ({ items, onClose }: Props) => {
  const { user } = useAuth();
  const [selectedOccasion, setSelectedOccasion] = useState("casual");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [savingFav, setSavingFav] = useState(false);

  const handleGenerate = async () => {
    if (!user) return;
    setIsGenerating(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("fashion-wardrobe-outfit", {
        body: {
          occasion: selectedOccasion,
          wardrobe_items: items.map((i) => ({
            name: i.name,
            category: i.category,
            color: i.color,
            image_url: i.image_url,
          })),
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setResult({
        suggestion: data.suggestion,
        image_url: data.image_url,
      });
      toast.success("Outfit suggestion ready!");
    } catch (e: any) {
      console.error("Wardrobe outfit error:", e);
      toast.error("Failed to generate. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveFavourite = async () => {
    if (!user || !result?.image_url) return;
    setSavingFav(true);
    try {
      const { error } = await supabase.from("outfit_favourites").insert({
        user_id: user.id,
        image_url: result.image_url,
        occasion: selectedOccasion,
        prompt: result.suggestion,
      });
      if (error) throw error;
      toast.success("Saved to favourites! ❤️");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSavingFav(false);
    }
  };

  const handleDownload = async () => {
    if (!result?.image_url) return;
    try {
      const response = await fetch(result.image_url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wardrobe-outfit-${selectedOccasion}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch {
      toast.error("Download failed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm">
      <div className="w-full max-w-lg glass-card rounded-t-3xl p-6 pb-10 animate-fade-up border-t border-border/50 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold">
            Generate <span className="text-gold-gradient">Outfit</span>
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <p className="text-muted-foreground text-sm font-body mb-4">
          AI will suggest the best outfit from your {items.length} wardrobe items
        </p>

        {/* Occasion Selector */}
        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-4">
          {occasions.map((occ) => (
            <button
              key={occ.id}
              onClick={() => setSelectedOccasion(occ.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-body font-medium transition-all ${
                selectedOccasion === occ.id
                  ? "bg-gold-gradient text-primary-foreground shadow-gold"
                  : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
              }`}
            >
              <span>{occ.emoji}</span>
              {occ.label}
            </button>
          ))}
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold disabled:opacity-60 mb-4"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Generate from My Wardrobe
            </>
          )}
        </button>

        {/* Loading */}
        {isGenerating && (
          <div className="glass-card rounded-2xl p-8 flex flex-col items-center gap-3">
            <div className="w-full aspect-square bg-secondary animate-pulse rounded-xl flex items-center justify-center">
              <div className="text-center">
                <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground text-sm font-body">
                  Picking the best outfit from your wardrobe...
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="space-y-4 animate-fade-up">
            {result.image_url && (
              <div className="glass-card rounded-2xl overflow-hidden relative">
                <img
                  src={result.image_url}
                  alt="Suggested outfit"
                  className="w-full aspect-square object-cover"
                />
                <div className="absolute bottom-3 right-3 flex gap-2">
                  <button
                    onClick={handleSaveFavourite}
                    disabled={savingFav}
                    className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                  >
                    {savingFav ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Heart className="w-3.5 h-3.5 text-primary" />
                    )}
                    Save
                  </button>
                  <button
                    onClick={handleDownload}
                    className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="glass-card rounded-2xl p-4">
              <h3 className="font-display text-sm font-semibold mb-2">AI Suggestion</h3>
              <p className="text-sm font-body text-foreground/90 whitespace-pre-line">
                {result.suggestion}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WardrobeOutfitGenerator;
