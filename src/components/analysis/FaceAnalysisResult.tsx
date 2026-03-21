import { useState } from "react";
import { CheckCircle, Glasses, Scissors, Lightbulb, Gem, Loader2, Download, Sparkles, Save, Eye, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { saveStyleProfile } from "@/hooks/useStyleProfile";

const TRYON_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-face-tryon`;
const PREVIEW_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-style-preview`;

interface StyleItem {
  name: string;
  description?: string;
  vibeTag?: string;
  reason?: string;
}

interface FacialFeatures {
  foreheadWidth?: string;
  foreheadHeight?: string;
  cheekbones?: string;
  jawline?: string;
  chinShape?: string;
  hairlineType?: string;
}

interface FaceAnalysisResultProps {
  result: {
    faceShape: string;
    faceShapeDescription: string;
    faceShapeConfidence?: string;
    facialFeatures?: FacialFeatures;
    bestHairstyles: (string | StyleItem)[];
    avoidHairstyles: (string | StyleItem)[];
    bestGlassesShapes: (string | StyleItem)[];
    bestBeardStyles: (string | StyleItem)[];
    bestAccessories: (string | StyleItem)[];
    groomingTips: string[];
    tips: string[];
  };
  originalImage?: string;
}

interface SelectedStyles {
  hairstyle: string | null;
  glasses: string | null;
  beard: string | null;
  accessory: string | null;
}

// Normalize items that could be string or object
const normalizeItem = (item: string | StyleItem): StyleItem =>
  typeof item === "string" ? { name: item } : item;

const VIBE_COLORS: Record<string, string> = {
  clean: "bg-emerald-500/15 text-emerald-400",
  trendy: "bg-pink-500/15 text-pink-400",
  casual: "bg-sky-500/15 text-sky-400",
  bold: "bg-orange-500/15 text-orange-400",
  edgy: "bg-red-500/15 text-red-400",
  classic: "bg-amber-500/15 text-amber-400",
  refined: "bg-violet-500/15 text-violet-400",
  sharp: "bg-cyan-500/15 text-cyan-400",
  romantic: "bg-rose-500/15 text-rose-400",
  masculine: "bg-indigo-500/15 text-indigo-400",
};

const FaceAnalysisResult = ({ result, originalImage }: FaceAnalysisResultProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedStyles, setSelectedStyles] = useState<SelectedStyles>({
    hairstyle: null,
    glasses: null,
    beard: null,
    accessory: null,
  });
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [loadingPreviews, setLoadingPreviews] = useState<Record<string, boolean>>({});
  const [previewModal, setPreviewModal] = useState<{ image: string; name: string } | null>(null);

  const hasAnySelection = Object.values(selectedStyles).some(Boolean);

  const toggleStyle = (category: keyof SelectedStyles, value: string) => {
    setSelectedStyles((prev) => ({
      ...prev,
      [category]: prev[category] === value ? null : value,
    }));
  };

  const handlePreview = async (styleName: string, styleType: string, description?: string) => {
    const key = `${styleType}-${styleName}`;
    if (previews[key]) {
      setPreviewModal({ image: previews[key], name: styleName });
      return;
    }
    setLoadingPreviews((prev) => ({ ...prev, [key]: true }));
    try {
      const resp = await fetch(PREVIEW_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ styleName, styleType, description }),
      });
      if (!resp.ok) {
        const err = await resp.json();
        toast.error(err.error || "Preview failed");
        return;
      }
      const data = await resp.json();
      setPreviews((prev) => ({ ...prev, [key]: data.image }));
      setPreviewModal({ image: data.image, name: styleName });
    } catch {
      toast.error("Failed to generate preview");
    } finally {
      setLoadingPreviews((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleGenerate = async () => {
    if (!originalImage || !hasAnySelection) return;
    setIsGenerating(true);
    try {
      const resp = await fetch(TRYON_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ image: originalImage, selectedStyles }),
      });
      if (!resp.ok) {
        const err = await resp.json();
        if (resp.status === 429) toast.error("Too many requests — please wait.");
        else if (resp.status === 402) toast.error("AI usage limit reached.");
        else toast.error(err.error || "Generation failed.");
        return;
      }
      const data = await resp.json();
      setGeneratedImage(data.image);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement("a");
    link.href = generatedImage;
    link.download = `face-tryon-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image downloaded!");
  };

  const hairstyles = result.bestHairstyles.map(normalizeItem);
  const avoidHairstyles = result.avoidHairstyles.map(normalizeItem);
  const glassesShapes = result.bestGlassesShapes.map(normalizeItem);
  const beardStyles = result.bestBeardStyles.map(normalizeItem);
  const accessories = result.bestAccessories.map(normalizeItem);

  const StyleCard = ({
    item,
    category,
    styleType,
  }: {
    item: StyleItem;
    category: keyof SelectedStyles;
    styleType: string;
  }) => {
    const isSelected = selectedStyles[category] === item.name;
    const previewKey = `${styleType}-${item.name}`;
    const isLoadingPreview = loadingPreviews[previewKey];
    const hasPreview = !!previews[previewKey];

    return (
      <div
        className={`rounded-xl border-2 p-3 transition-all duration-200 ${
          isSelected
            ? "border-primary bg-primary/10 shadow-gold"
            : "border-border/50 bg-card/50 hover:border-primary/30"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            onClick={() => toggleStyle(category, item.name)}
            className="flex-1 text-left"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-body font-semibold text-sm text-foreground">
                {isSelected && "✓ "}{item.name}
              </span>
              {item.vibeTag && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${VIBE_COLORS[item.vibeTag] || "bg-muted text-muted-foreground"}`}>
                  {item.vibeTag}
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-muted-foreground text-xs font-body mt-1 leading-relaxed">
                {item.description}
              </p>
            )}
          </button>
          <button
            onClick={() => handlePreview(item.name, styleType, item.description)}
            disabled={isLoadingPreview}
            className={`shrink-0 p-2 rounded-lg transition-all ${
              hasPreview
                ? "bg-primary/20 text-primary"
                : "bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            }`}
            title="See preview mockup"
          >
            {isLoadingPreview ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {hasPreview && (
          <button
            onClick={() => setPreviewModal({ image: previews[previewKey], name: item.name })}
            className="mt-2 w-full"
          >
            <img
              src={previews[previewKey]}
              alt={`${item.name} preview`}
              className="w-full h-32 object-cover rounded-lg border border-border/30"
            />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Preview Modal */}
      {previewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setPreviewModal(null)}>
          <div className="relative max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewModal(null)}
              className="absolute -top-3 -right-3 z-10 bg-card rounded-full p-1.5 shadow-lg border border-border"
            >
              <X className="w-4 h-4 text-foreground" />
            </button>
            <div className="glass-card rounded-2xl overflow-hidden">
              <img src={previewModal.image} alt={previewModal.name} className="w-full object-cover" />
              <div className="p-3 text-center">
                <p className="font-body font-semibold text-sm text-foreground">{previewModal.name}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generated / Original Photo Preview */}
      {originalImage && (
        <div className="glass-card rounded-2xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-primary text-xs font-body font-semibold">
              {generatedImage ? "✨ VIRTUAL TRY-ON" : "📸 YOUR PHOTO"}
            </p>
            {generatedImage && (
              <button onClick={handleDownload} className="flex items-center gap-1 text-xs text-primary font-body font-medium hover:underline">
                <Download className="w-3 h-3" /> Save
              </button>
            )}
          </div>
          <img
            src={generatedImage || originalImage}
            alt={generatedImage ? "Virtual try-on result" : "Your photo"}
            className="w-full h-64 object-cover rounded-xl"
          />
          {hasAnySelection && (
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-3 rounded-xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-4 h-4" /> {generatedImage ? "Regenerate Look" : "Try This Look"}</>
              )}
            </button>
          )}
          {!hasAnySelection && (
            <p className="text-muted-foreground text-xs font-body text-center">
              👆 Tap on styles below to select, then try them on your photo
            </p>
          )}
        </div>
      )}

      {/* Face Shape */}
      <div className="glass-card rounded-2xl p-5">
        <p className="text-primary text-xs font-body font-semibold mb-2">FACE SHAPE</p>
        <div className="flex items-center gap-3">
          <h3 className="font-display text-2xl font-bold text-foreground capitalize">{result.faceShape}</h3>
          {result.faceShapeConfidence && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
              result.faceShapeConfidence === "high" ? "bg-emerald-500/15 text-emerald-400" :
              result.faceShapeConfidence === "medium" ? "bg-amber-500/15 text-amber-400" :
              "bg-red-500/15 text-red-400"
            }`}>
              {result.faceShapeConfidence} confidence
            </span>
          )}
        </div>
        <p className="text-muted-foreground text-sm font-body mt-1">{result.faceShapeDescription}</p>
      </div>

      {/* Facial Features Detail */}
      {result.facialFeatures && (
        <div className="glass-card rounded-2xl p-5">
          <p className="text-primary text-xs font-body font-semibold mb-3">YOUR FACIAL FEATURES</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(result.facialFeatures).map(([key, value]) => (
              <div key={key} className="bg-muted/30 rounded-lg px-3 py-2">
                <p className="text-muted-foreground text-[10px] font-body uppercase">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </p>
                <p className="text-foreground text-xs font-body font-semibold capitalize">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hairstyles */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Scissors className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Hairstyles</p>
          <span className="ml-auto text-[10px] text-muted-foreground font-body">
            <Eye className="w-3 h-3 inline mr-1" />tap eye to preview
          </span>
        </div>
        <div className="space-y-2">
          {hairstyles.map((style) => (
            <StyleCard key={style.name} item={style} category="hairstyle" styleType="hairstyle" />
          ))}
        </div>
        {avoidHairstyles.length > 0 && (
          <div className="mt-4">
            <p className="text-muted-foreground text-xs font-body mb-2 font-semibold">❌ Avoid:</p>
            <div className="space-y-1.5">
              {avoidHairstyles.map((style) => (
                <div key={style.name} className="px-3 py-2 rounded-xl bg-destructive/10 border border-destructive/20">
                  <span className="text-destructive text-xs font-body font-medium">{style.name}</span>
                  {style.reason && (
                    <p className="text-destructive/70 text-[11px] font-body mt-0.5">{style.reason}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Glasses */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Glasses className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Glasses Shapes</p>
        </div>
        <div className="space-y-2">
          {glassesShapes.map((shape) => (
            <StyleCard key={shape.name} item={shape} category="glasses" styleType="glasses" />
          ))}
        </div>
      </div>

      {/* Beard Styles */}
      {beardStyles.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Best Beard Styles</p>
            <span className="ml-auto text-[10px] text-muted-foreground font-body">
              <Eye className="w-3 h-3 inline mr-1" />tap eye to preview
            </span>
          </div>
          <div className="space-y-2">
            {beardStyles.map((style) => (
              <StyleCard key={style.name} item={style} category="beard" styleType="beard" />
            ))}
          </div>
        </div>
      )}

      {/* Accessories */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Gem className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Accessories</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {accessories.map((acc) => (
            <button
              key={acc.name}
              onClick={() => toggleStyle("accessory", acc.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-body font-medium cursor-pointer transition-all duration-200 border-2 ${
                selectedStyles.accessory === acc.name
                  ? "bg-primary text-primary-foreground border-primary shadow-gold scale-105"
                  : "bg-primary/10 text-primary border-transparent hover:border-primary/30"
              }`}
            >
              {selectedStyles.accessory === acc.name && "✓ "}{acc.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grooming + Tips */}
      <div className="glass-card rounded-2xl p-5 border-primary/20">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Grooming & Style Tips</p>
        </div>
        <ul className="space-y-2">
          {[...result.groomingTips, ...result.tips].map((tip, i) => (
            <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
              <span className="text-primary font-semibold">{i + 1}.</span>
              {typeof tip === "string" ? tip : (tip as StyleItem).name}
            </li>
          ))}
        </ul>
      </div>

      {/* Save to Profile */}
      {user && (
        <button
          onClick={async () => {
            if (!user) return;
            setSaving(true);
            const success = await saveStyleProfile(user.id, {
              face_shape: result.faceShape,
              face_analysis: {
                faceShapeDescription: result.faceShapeDescription,
                faceShapeConfidence: result.faceShapeConfidence,
                facialFeatures: result.facialFeatures,
                bestHairstyles: result.bestHairstyles,
                avoidHairstyles: result.avoidHairstyles,
                bestGlassesShapes: result.bestGlassesShapes,
                bestBeardStyles: result.bestBeardStyles,
                bestAccessories: result.bestAccessories,
                groomingTips: result.groomingTips,
                tips: result.tips,
              },
            });
            setSaving(false);
            if (success) setSaved(true);
          }}
          disabled={saving || saved}
          className="w-full py-3.5 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
          ) : saved ? (
            <><CheckCircle className="w-4 h-4" /> Saved to Profile</>
          ) : (
            <><Save className="w-4 h-4" /> Save Face Shape to Profile</>
          )}
        </button>
      )}
    </div>
  );
};

export default FaceAnalysisResult;
