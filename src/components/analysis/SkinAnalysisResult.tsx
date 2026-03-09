import { Palette, CheckCircle, XCircle, Lightbulb, Shirt } from "lucide-react";

type ColorItem = { name: string; hex: string } | string;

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
    outfitCombinations: { top: string; bottom: string; shoes: string }[];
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

    {/* Outfit Combos */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Shirt className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Outfit Combinations</p>
      </div>
      <div className="space-y-3">
        {result.outfitCombinations.map((combo, i) => (
          <div key={i} className="flex items-center gap-2 flex-wrap">
            <span className="text-primary font-body font-bold text-xs">{i + 1}.</span>
            <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">{combo.top}</span>
            <span className="text-muted-foreground text-xs">+</span>
            <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">{combo.bottom}</span>
            <span className="text-muted-foreground text-xs">+</span>
            <span className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">{combo.shoes}</span>
          </div>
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
