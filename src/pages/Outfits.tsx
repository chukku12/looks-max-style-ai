import { useState } from "react";
import { Sparkles, ArrowRight } from "lucide-react";

const occasions = [
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "office", label: "Office", emoji: "💼" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Date", emoji: "❤️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "gym", label: "Gym", emoji: "💪" },
];

const outfitSuggestions = [
  {
    id: 1,
    name: "Classic Minimal",
    items: ["Black slim jeans", "White crew tee", "White sneakers", "Silver watch"],
    score: 9.2,
    occasion: "casual",
  },
  {
    id: 2,
    name: "Smart Casual",
    items: ["Navy chinos", "Beige linen shirt", "Loafers", "Leather belt"],
    score: 8.7,
    occasion: "office",
  },
  {
    id: 3,
    name: "Date Night",
    items: ["Dark jeans", "Black turtleneck", "Chelsea boots", "Gold chain"],
    score: 9.5,
    occasion: "date",
  },
];

const Outfits = () => {
  const [selectedOccasion, setSelectedOccasion] = useState("casual");

  return (
    <div className="px-5 pt-14">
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
      <button className="w-full glass-card rounded-2xl p-4 flex items-center justify-between mb-6 group hover:border-primary/50 transition-all">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left">
            <p className="font-body font-semibold text-sm text-foreground">
              Generate New Outfit
            </p>
            <p className="text-muted-foreground text-xs font-body">
              AI will create a perfect look for you
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
      </button>

      {/* Outfit Cards */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Suggestions</h2>
        {outfitSuggestions.map((outfit) => (
          <div
            key={outfit.id}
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
          </div>
        ))}
      </div>
    </div>
  );
};

export default Outfits;
