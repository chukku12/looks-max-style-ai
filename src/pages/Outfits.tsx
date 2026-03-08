import { useState } from "react";
import { Sparkles, ArrowRight, Loader2, Lightbulb } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const occasions = [
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "office", label: "Office", emoji: "💼" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Date", emoji: "❤️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "gym", label: "Gym", emoji: "💪" },
];

interface OutfitSuggestion {
  name: string;
  items: string[];
  score: number;
  tip?: string;
}

const defaultSuggestions: OutfitSuggestion[] = [
  {
    name: "Classic Minimal",
    items: ["Black slim jeans", "White crew tee", "White sneakers", "Silver watch"],
    score: 9.2,
  },
  {
    name: "Smart Casual",
    items: ["Navy chinos", "Beige linen shirt", "Loafers", "Leather belt"],
    score: 8.7,
  },
  {
    name: "Date Night",
    items: ["Dark jeans", "Black turtleneck", "Chelsea boots", "Gold chain"],
    score: 9.5,
  },
];

const Outfits = () => {
  const [selectedOccasion, setSelectedOccasion] = useState("casual");
  const [outfits, setOutfits] = useState<OutfitSuggestion[]>(defaultSuggestions);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("fashion-generate-outfit", {
        body: { occasion: selectedOccasion },
      });

      if (error) throw error;

      if (data?.outfits && Array.isArray(data.outfits)) {
        setOutfits(data.outfits);
        toast.success("New outfits generated!");
      } else if (data?.error) {
        toast.error(data.error);
      }
    } catch (e: any) {
      console.error("Generate error:", e);
      toast.error("Failed to generate outfits. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="px-5 pt-14 pb-28">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">
          Outfit <span className="text-gold-gradient">Generator</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          AI-curated outfits for every occasion
        </p>
      </div>

      {/* Occasion Selector */}
      <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-6">
        {occasions.map((occ) => (
          <button
            key={occ.id}
            onClick={() => setSelectedOccasion(occ.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-body font-medium transition-all duration-300 ${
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
        className="w-full glass-card rounded-2xl p-4 flex items-center justify-between mb-6 group hover:border-primary/50 transition-all disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            {isGenerating ? (
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5 text-primary" />
            )}
          </div>
          <div className="text-left">
            <p className="font-body font-semibold text-sm text-foreground">
              {isGenerating ? "Generating..." : "Generate New Outfit"}
            </p>
            <p className="text-muted-foreground text-xs font-body">
              {isGenerating
                ? "AI is creating your perfect look"
                : `AI will create a perfect ${selectedOccasion} look`}
            </p>
          </div>
        </div>
        {!isGenerating && (
          <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
        )}
      </button>

      {/* Outfit Cards */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Suggestions</h2>
        {outfits.map((outfit, index) => (
          <div
            key={`${outfit.name}-${index}`}
            className="glass-card rounded-2xl p-5 animate-fade-up"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-foreground">
                {outfit.name}
              </h3>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10">
                <span className="text-primary text-xs font-body font-bold">
                  {outfit.score}
                </span>
                <span className="text-muted-foreground text-xs">/10</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {outfit.items.map((item) => (
                <span
                  key={item}
                  className="px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body"
                >
                  {item}
                </span>
              ))}
            </div>
            {outfit.tip && (
              <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground font-body">
                <Lightbulb className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                <span>{outfit.tip}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Outfits;
