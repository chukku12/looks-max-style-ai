import { useState } from "react";
import { Palette, CheckCircle, XCircle, Lightbulb, Shirt, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

const VISUALIZE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-visualize-combo`;

type ColorItem = { name: string; hex: string } | string;

interface OutfitCombo {
  top: string;
  bottom: string;
  shoes: string;
}

interface SkinAnalysisResultProps {
  result: {
    skinUndertone: string;
    undertoneDescription: string;
    bestColors: ColorItem[];
    avoidColors: ColorItem[];
    bestShirtColors: ColorItem[];
    bestPantsColors: ColorItem[];
    bestAccentColors: ColorItem[];
    seasonalPalette: string;
    outfitCombinations: OutfitCombo[];
    tips: string[];
  };
}

const getColorName = (c: ColorItem) => (typeof c === "string" ? c : c.name);
const getColorHex = (c: ColorItem) => (typeof c === "string" ? null : c.hex);

const ColorSwatch = ({ color }: { color: ColorItem }) => {
  const hex = getColorHex(color);
  const name = getColorName(color);
  return (
    <span className="inline-flex items-center gap-1.5">
      {hex && (
        <span
          className="w-4 h-4 rounded-full border border-border shrink-0"
          style={{ backgroundColor: hex }}
        />
      )}
      {name}
    </span>
  );
};

const OutfitComboCard = ({
  combo,
  index,
  skinUndertone,
  seasonalPalette,
}: {
  combo: OutfitCombo;
  index: number;
  skinUndertone: string;
  seasonalPalette: string;
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleVisualize = async () => {
    setIsGenerating(true);
    try {
      const resp = await fetch(VISUALIZE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          top: combo.top,
          bottom: combo.bottom,
          shoes: combo.shoes,
          skinUndertone,
          seasonalPalette,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        if (resp.status === 429) {
          toast.error("Too many requests — please wait a moment.");
        } else if (resp.status === 402) {
          toast.error("AI usage limit reached. Please add credits.");
        } else {
          toast.error(err.error || "Failed to generate image.");
        }
        return;
      }

      const data = await resp.json();
      if (data.image_url) {
        setImageUrl(data.image_url);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="rounded-xl bg-secondary/50 p-3 space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-primary font-body font-bold text-xs">{index + 1}.</span>
        <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
          {combo.top}
        </span>
        <span className="text-muted-foreground text-xs">+</span>
        <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
          {combo.bottom}
        </span>
        <span className="text-muted-foreground text-xs">+</span>
        <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
          {combo.shoes}
        </span>
      </div>

      {imageUrl ? (
        <img
          src={imageUrl}
          alt={`Outfit ${index + 1}: ${combo.top}, ${combo.bottom}, ${combo.shoes}`}
          className="w-full rounded-xl object-cover max-h-64"
        />
      ) : (
        <button
          onClick={handleVisualize}
          disabled={isGenerating}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-primary/20 text-primary text-xs font-body font-medium hover:bg-primary/5 transition-colors disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <ImageIcon className="w-3.5 h-3.5" />
              Visualize This Outfit
            </>
          )}
        </button>
      )}
    </div>
  );
};

const SkinAnalysisResult = ({ result }: SkinAnalysisResultProps) => (
  <div className="space-y-4 animate-fade-up">
    {/* Undertone */}
    <div className="glass-card rounded-2xl p-5">
      <p className="text-primary text-xs font-body font-semibold mb-2">SKIN UNDERTONE</p>
      <h3 className="font-display text-2xl font-bold text-foreground capitalize">
        {result.skinUndertone}
      </h3>
      <p className="text-muted-foreground text-sm font-body mt-1">{result.undertoneDescription}</p>
      <span className="inline-block mt-3 px-3 py-1 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium capitalize">
        {result.seasonalPalette} palette
      </span>
    </div>

    {/* Best Colors */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <CheckCircle className="w-4 h-4 text-green-400" />
        <p className="font-body font-semibold text-sm text-foreground">Your Best Colors</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {result.bestColors.map((color, i) => (
          <span key={i} className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
            <ColorSwatch color={color} />
          </span>
        ))}
      </div>
    </div>

    {/* Colors to Avoid */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <XCircle className="w-4 h-4 text-destructive" />
        <p className="font-body font-semibold text-sm text-foreground">Colors to Avoid</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {result.avoidColors.map((color, i) => (
          <span key={i} className="px-3 py-1.5 rounded-xl bg-destructive/10 text-destructive text-xs font-body font-medium">
            <ColorSwatch color={color} />
          </span>
        ))}
      </div>
    </div>

    {/* By Category */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Palette className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Colors By Category</p>
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-muted-foreground text-xs font-body mb-1.5">Shirts</p>
          <div className="flex flex-wrap gap-1.5">
            {result.bestShirtColors.map((c, i) => (
              <span key={i} className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
                <ColorSwatch color={c} />
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-muted-foreground text-xs font-body mb-1.5">Pants</p>
          <div className="flex flex-wrap gap-1.5">
            {result.bestPantsColors.map((c, i) => (
              <span key={i} className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
                <ColorSwatch color={c} />
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-muted-foreground text-xs font-body mb-1.5">Accents</p>
          <div className="flex flex-wrap gap-1.5">
            {result.bestAccentColors.map((c, i) => (
              <span key={i} className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
                <ColorSwatch color={c} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Outfit Combos - now with visualize */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Shirt className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Outfit Combinations</p>
      </div>
      <div className="space-y-3">
        {result.outfitCombinations.map((combo, i) => (
          <OutfitComboCard
            key={i}
            combo={combo}
            index={i}
            skinUndertone={result.skinUndertone}
            seasonalPalette={result.seasonalPalette}
          />
        ))}
      </div>
    </div>

    {/* Tips */}
    <div className="glass-card rounded-2xl p-5 border-primary/20">
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Pro Tips</p>
      </div>
      <ul className="space-y-2">
        {result.tips.map((tip, i) => (
          <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
            <span className="text-primary font-semibold">{i + 1}.</span>
            {tip}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default SkinAnalysisResult;
