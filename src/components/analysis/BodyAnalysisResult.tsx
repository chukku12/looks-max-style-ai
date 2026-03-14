import { useState } from "react";
import { CheckCircle, XCircle, Sparkles, Lightbulb, Save, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { saveStyleProfile } from "@/hooks/useStyleProfile";

interface BodyAnalysisResultProps {
  result: {
    bodyShape: string;
    bodyShapeDescription: string;
    shoulderWidth: string;
    waistProportion: string;
    heightEstimate: string;
    bestStyles: string[];
    avoidStyles: string[];
    idealFit: string;
    outfitShapes: string[];
    tips: string[];
  };
}

const BodyAnalysisResult = ({ result }: BodyAnalysisResultProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveToProfile = async () => {
    if (!user) return;
    setSaving(true);
    const success = await saveStyleProfile(user.id, {
      body_shape: result.bodyShape,
      body_description: result.bodyShapeDescription,
      shoulder_width: result.shoulderWidth,
      waist_proportion: result.waistProportion,
      height_estimate: result.heightEstimate,
      best_styles: result.bestStyles,
      avoid_styles: result.avoidStyles,
    });
    setSaving(false);
    if (success) setSaved(true);
  };

  return (
  <div className="space-y-4 animate-fade-up">
    {/* Body Shape */}
    <div className="glass-card rounded-2xl p-5">
      <p className="text-primary text-xs font-body font-semibold mb-2">BODY SHAPE</p>
      <h3 className="font-display text-2xl font-bold text-foreground capitalize">
        {result.bodyShape}
      </h3>
      <p className="text-muted-foreground text-sm font-body mt-1">
        {result.bodyShapeDescription}
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <span className="px-3 py-1 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
          Shoulders: {result.shoulderWidth}
        </span>
        <span className="px-3 py-1 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
          Waist: {result.waistProportion}
        </span>
        <span className="px-3 py-1 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
          Height: {result.heightEstimate}
        </span>
      </div>
    </div>

    {/* Best Styles */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <CheckCircle className="w-4 h-4 text-green-400" />
        <p className="font-body font-semibold text-sm text-foreground">Best Styles For You</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {result.bestStyles.map((style) => (
          <span key={style} className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
            {style}
          </span>
        ))}
      </div>
    </div>

    {/* Avoid */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <XCircle className="w-4 h-4 text-destructive" />
        <p className="font-body font-semibold text-sm text-foreground">Styles to Avoid</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {result.avoidStyles.map((style) => (
          <span key={style} className="px-3 py-1.5 rounded-xl bg-destructive/10 text-destructive text-xs font-body font-medium">
            {style}
          </span>
        ))}
      </div>
    </div>

    {/* Ideal Fit */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Ideal Fit</p>
      </div>
      <p className="text-muted-foreground text-sm font-body">{result.idealFit}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        {result.outfitShapes.map((shape) => (
          <span key={shape} className="px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
            {shape}
          </span>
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
          <><Save className="w-4 h-4" /> Save Body Type to Profile</>
        )}
      </button>
    )}
  </div>
  );
};

export default BodyAnalysisResult;
