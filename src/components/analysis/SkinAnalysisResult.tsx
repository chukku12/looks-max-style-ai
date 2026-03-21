import { useState } from "react";
import { Palette, CheckCircle, XCircle, Lightbulb, Shirt, ImageIcon, Loader2, User, Download, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { saveStyleProfile } from "@/hooks/useStyleProfile";

const VISUALIZE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-visualize-combo`;
const TRYON_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-outfit-tryon`;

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
    estimatedAge?: string;
    styleVibe?: string;
    bestColors: ColorItem[];
    avoidColors: ColorItem[];
    bestShirtColors: ColorItem[];
    bestPantsColors: ColorItem[];
    bestAccentColors: ColorItem[];
    seasonalPalette: string;
    outfitCombinations: OutfitCombo[];
    tips: string[];
  };
  originalImage?: string;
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
  estimatedAge,
  styleVibe,
  originalImage,
}: {
  combo: OutfitCombo;
  index: number;
  skinUndertone: string;
  seasonalPalette: string;
  estimatedAge?: string;
  styleVibe?: string;
  originalImage?: string;
}) => {
  const [visualizeUrl, setVisualizeUrl] = useState<string | null>(null);
  const [tryonUrl, setTryonUrl] = useState<string | null>(null);
  const [isVisualizing, setIsVisualizing] = useState(false);
  const [isTryingOn, setIsTryingOn] = useState(false);

  const handleVisualize = async () => {
    setIsVisualizing(true);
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
          estimatedAge,
          styleVibe,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        toast.error(err.error || "Failed to generate image.");
        return;
      }

      const data = await resp.json();
      if (data.image_url) {
        setVisualizeUrl(data.image_url);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsVisualizing(false);
    }
  };

  const handleTryOn = async () => {
    if (!originalImage) {
      toast.error("Original photo not available for try-on.");
      return;
    }
    setIsTryingOn(true);
    try {
      const resp = await fetch(TRYON_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          image: originalImage,
          top: combo.top,
          bottom: combo.bottom,
          shoes: combo.shoes,
          skinUndertone,
          seasonalPalette,
          estimatedAge,
          styleVibe,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        toast.error(err.error || "Failed to generate try-on.");
        return;
      }

      const data = await resp.json();
      if (data.image) {
        setTryonUrl(data.image);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsTryingOn(false);
    }
  };

  const handleDownload = (url: string, label: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = `outfit-${label}-${index + 1}.png`;
    link.click();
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

      {/* Visualized outfit image */}
      {visualizeUrl && (
        <div className="relative">
          <img
            src={visualizeUrl}
            alt={`Outfit ${index + 1}: ${combo.top}, ${combo.bottom}, ${combo.shoes}`}
            className="w-full rounded-xl object-cover max-h-64"
          />
          <button
            onClick={() => handleDownload(visualizeUrl, "visualize")}
            className="absolute top-2 right-2 p-1.5 rounded-lg bg-background/80 text-foreground hover:bg-background transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Try-on result image */}
      {tryonUrl && (
        <div className="relative">
          <img
            src={tryonUrl}
            alt={`Try-on ${index + 1}`}
            className="w-full rounded-xl object-cover max-h-72"
          />
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-primary/90 text-primary-foreground text-[10px] font-body font-semibold">
            Virtual Try-On
          </span>
          <button
            onClick={() => handleDownload(tryonUrl, "tryon")}
            className="absolute top-2 right-2 p-1.5 rounded-lg bg-background/80 text-foreground hover:bg-background transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {!visualizeUrl && (
          <button
            onClick={handleVisualize}
            disabled={isVisualizing}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-primary/20 text-primary text-xs font-body font-medium hover:bg-primary/5 transition-colors disabled:opacity-50"
          >
            {isVisualizing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <ImageIcon className="w-3.5 h-3.5" />
                Visualize
              </>
            )}
          </button>
        )}

        {originalImage && !tryonUrl && (
          <button
            onClick={handleTryOn}
            disabled={isTryingOn}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
          >
            {isTryingOn ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Trying on...
              </>
            ) : (
              <>
                <User className="w-3.5 h-3.5" />
                Try This Outfit
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

const SkinAnalysisResult = ({ result, originalImage }: SkinAnalysisResultProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveToProfile = async () => {
    if (!user) return;
    setSaving(true);
    const success = await saveStyleProfile(user.id, {
      skin_undertone: result.skinUndertone,
      skin_description: result.undertoneDescription,
      seasonal_palette: result.seasonalPalette,
      best_colors: result.bestColors as any,
      avoid_colors: result.avoidColors as any,
    });
    setSaving(false);
    if (success) setSaved(true);
  };

  return (
  <div className="space-y-4 animate-fade-up">
    {/* Undertone */}
    <div className="glass-card rounded-2xl p-5">
      <p className="text-primary text-xs font-body font-semibold mb-2">SKIN UNDERTONE</p>
      <h3 className="font-display text-2xl font-bold text-foreground capitalize">
        {result.skinUndertone}
      </h3>
      <p className="text-muted-foreground text-sm font-body mt-1">{result.undertoneDescription}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <span className="inline-block px-3 py-1 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium capitalize">
          {result.seasonalPalette} palette
        </span>
        {result.estimatedAge && (
          <span className="inline-block px-3 py-1 rounded-xl bg-accent/50 text-accent-foreground text-xs font-body font-medium capitalize">
            Age: {result.estimatedAge}
          </span>
        )}
        {result.styleVibe && (
          <span className="inline-block px-3 py-1 rounded-xl bg-secondary text-secondary-foreground text-xs font-body font-medium capitalize">
            {result.styleVibe} style
          </span>
        )}
      </div>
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

    {/* Outfit Combos */}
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
            estimatedAge={result.estimatedAge}
            styleVibe={result.styleVibe}
            originalImage={originalImage}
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

    {/* Save to Profile */}
    {user && (
      <button
        onClick={handleSaveToProfile}
        disabled={saving || saved}
        className="w-full py-3.5 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {saving ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
        ) : saved ? (
          <><CheckCircle className="w-4 h-4" /> Saved to Profile</>
        ) : (
          <><Save className="w-4 h-4" /> Save Skin Analysis to Profile</>
        )}
      </button>
    )}
  </div>
  );
};

export default SkinAnalysisResult;
