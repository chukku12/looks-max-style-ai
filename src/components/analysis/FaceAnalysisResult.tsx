import { useState } from "react";
import { CheckCircle, Glasses, Scissors, Lightbulb, Gem, Loader2, Download, Sparkles, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { saveStyleProfile } from "@/hooks/useStyleProfile";

const TRYON_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-face-tryon`;

interface FaceAnalysisResultProps {
  result: {
    faceShape: string;
    faceShapeDescription: string;
    bestHairstyles: string[];
    avoidHairstyles: string[];
    bestGlassesShapes: string[];
    bestBeardStyles: string[];
    bestAccessories: string[];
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

  const hasAnySelection = Object.values(selectedStyles).some(Boolean);

  const toggleStyle = (category: keyof SelectedStyles, value: string) => {
    setSelectedStyles((prev) => ({
      ...prev,
      [category]: prev[category] === value ? null : value,
    }));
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
        if (resp.status === 429) {
          toast.error("Too many requests — please wait a moment.");
        } else if (resp.status === 402) {
          toast.error("AI usage limit reached.");
        } else {
          toast.error(err.error || "Generation failed. Try again.");
        }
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

  const StyleTag = ({
    label,
    category,
    variant = "primary",
  }: {
    label: string;
    category: keyof SelectedStyles;
    variant?: "primary" | "secondary";
  }) => {
    const isSelected = selectedStyles[category] === label;
    const base = "px-3 py-1.5 rounded-xl text-xs font-body font-medium cursor-pointer transition-all duration-200 border-2";

    const styles = isSelected
      ? "bg-primary text-primary-foreground border-primary shadow-gold scale-105"
      : variant === "primary"
        ? "bg-primary/10 text-primary border-transparent hover:border-primary/30"
        : "bg-secondary text-secondary-foreground border-transparent hover:border-primary/30";

    return (
      <button onClick={() => toggleStyle(category, label)} className={`${base} ${styles}`}>
        {isSelected && "✓ "}
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Generated / Original Photo Preview */}
      {originalImage && (
        <div className="glass-card rounded-2xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-primary text-xs font-body font-semibold">
              {generatedImage ? "✨ VIRTUAL TRY-ON" : "📸 YOUR PHOTO"}
            </p>
            {generatedImage && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 text-xs text-primary font-body font-medium hover:underline"
              >
                <Download className="w-3 h-3" />
                Save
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
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {generatedImage ? "Regenerate Look" : "Try This Look"}
                </>
              )}
            </button>
          )}
          {!hasAnySelection && (
            <p className="text-muted-foreground text-xs font-body text-center">
              👆 Tap on styles below to try them on your photo
            </p>
          )}
        </div>
      )}

      {/* Face Shape */}
      <div className="glass-card rounded-2xl p-5">
        <p className="text-primary text-xs font-body font-semibold mb-2">FACE SHAPE</p>
        <h3 className="font-display text-2xl font-bold text-foreground capitalize">
          {result.faceShape}
        </h3>
        <p className="text-muted-foreground text-sm font-body mt-1">
          {result.faceShapeDescription}
        </p>
      </div>

      {/* Hairstyles - clickable */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Scissors className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Hairstyles</p>
          {selectedStyles.hairstyle && (
            <span className="ml-auto text-xs text-primary font-body">Selected ✓</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {result.bestHairstyles.map((style) => (
            <StyleTag key={style} label={style} category="hairstyle" />
          ))}
        </div>
        {result.avoidHairstyles.length > 0 && (
          <div className="mt-3">
            <p className="text-muted-foreground text-xs font-body mb-1.5">Avoid:</p>
            <div className="flex flex-wrap gap-2">
              {result.avoidHairstyles.map((style) => (
                <span
                  key={style}
                  className="px-3 py-1.5 rounded-xl bg-destructive/10 text-destructive text-xs font-body font-medium"
                >
                  {style}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Glasses - clickable */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Glasses className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Glasses Shapes</p>
          {selectedStyles.glasses && (
            <span className="ml-auto text-xs text-primary font-body">Selected ✓</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {result.bestGlassesShapes.map((shape) => (
            <StyleTag key={shape} label={shape} category="glasses" variant="secondary" />
          ))}
        </div>
      </div>

      {/* Beard Styles - clickable */}
      {result.bestBeardStyles.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Best Beard Styles</p>
            {selectedStyles.beard && (
              <span className="ml-auto text-xs text-primary font-body">Selected ✓</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {result.bestBeardStyles.map((style) => (
              <StyleTag key={style} label={style} category="beard" variant="secondary" />
            ))}
          </div>
        </div>
      )}

      {/* Accessories - clickable */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Gem className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Accessories</p>
          {selectedStyles.accessory && (
            <span className="ml-auto text-xs text-primary font-body">Selected ✓</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {result.bestAccessories.map((acc) => (
            <StyleTag key={acc} label={acc} category="accessory" />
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
              {tip}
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
