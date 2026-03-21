import { useState } from "react";
import { Star, CheckCircle, ArrowUpCircle, Lightbulb, RefreshCw, Save, Loader2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface OutfitRatingResultProps {
  result: {
    overallScore: number;
    fitScore: number;
    colorScore: number;
    styleScore: number;
    summary: string;
    strengths: string[];
    improvements: string[];
    colorMatchFeedback: string;
    fitFeedback: string;
    styleFeedback: string;
    suggestedSwaps: { current: string; suggested: string; reason: string }[];
    tips: string[];
  };
  imageUrl?: string;
}

const ScoreBar = ({ label, score }: { label: string; score: number }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground text-xs font-body">{label}</span>
      <span className="text-foreground text-xs font-body font-semibold">{score}/10</span>
    </div>
    <div className="w-full h-1.5 rounded-full bg-secondary">
      <div
        className="h-full rounded-full bg-gold-gradient transition-all duration-1000"
        style={{ width: `${(score / 10) * 100}%` }}
      />
    </div>
  </div>
);

const OutfitRatingResult = ({ result, imageUrl }: OutfitRatingResultProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!user) {
      toast.error("Sign in to save ratings");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("outfit_ratings" as any).insert({
      user_id: user.id,
      overall_score: result.overallScore,
      fit_score: result.fitScore,
      color_score: result.colorScore,
      style_score: result.styleScore,
      summary: result.summary,
      strengths: result.strengths,
      improvements: result.improvements,
      tips: result.tips,
      image_url: imageUrl || null,
    } as any);

    if (error) {
      toast.error("Failed to save rating");
    } else {
      setSaved(true);
      toast.success("Rating saved to your profile!");
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Score */}
      <div className="glass-card rounded-2xl p-6 text-center">
        <p className="text-primary text-xs font-body font-semibold mb-2">LOOKS SCORE</p>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Star className="w-6 h-6 text-primary fill-primary" />
          <span className="font-display text-5xl font-bold text-gold-gradient">
            {result.overallScore}
          </span>
          <span className="text-muted-foreground text-lg font-body">/10</span>
        </div>
        <p className="text-muted-foreground text-sm font-body">{result.summary}</p>
        <div className="mt-4 space-y-3">
          <ScoreBar label="Fit" score={result.fitScore} />
          <ScoreBar label="Color Matching" score={result.colorScore} />
          <ScoreBar label="Style" score={result.styleScore} />
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        disabled={saving || saved}
        className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-body font-semibold transition-all ${
          saved
            ? "bg-green-500/10 text-green-500 border border-green-500/20"
            : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
        } disabled:opacity-60`}
      >
        {saving ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
        ) : saved ? (
          <><Check className="w-4 h-4" /> Saved to Profile</>
        ) : (
          <><Save className="w-4 h-4" /> Save to Profile History</>
        )}
      </button>

      {/* Strengths */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle className="w-4 h-4 text-green-400" />
          <p className="font-body font-semibold text-sm text-foreground">What's Working</p>
        </div>
        <ul className="space-y-2">
          {result.strengths.map((s, i) => (
            <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
              <span className="text-green-400">✓</span> {s}
            </li>
          ))}
        </ul>
      </div>

      {/* Improvements */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <ArrowUpCircle className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">How to Level Up</p>
        </div>
        <ul className="space-y-2">
          {result.improvements.map((s, i) => (
            <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
              <span className="text-primary">→</span> {s}
            </li>
          ))}
        </ul>
      </div>

      {/* Detailed Feedback */}
      <div className="glass-card rounded-2xl p-5">
        <p className="font-body font-semibold text-sm text-foreground mb-3">Detailed Feedback</p>
        <div className="space-y-3">
          <div>
            <p className="text-primary text-xs font-body font-semibold mb-1">FIT</p>
            <p className="text-muted-foreground text-sm font-body">{result.fitFeedback}</p>
          </div>
          <div>
            <p className="text-primary text-xs font-body font-semibold mb-1">COLOR</p>
            <p className="text-muted-foreground text-sm font-body">{result.colorMatchFeedback}</p>
          </div>
          <div>
            <p className="text-primary text-xs font-body font-semibold mb-1">STYLE</p>
            <p className="text-muted-foreground text-sm font-body">{result.styleFeedback}</p>
          </div>
        </div>
      </div>

      {/* Swaps */}
      {result.suggestedSwaps.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <RefreshCw className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Suggested Swaps</p>
          </div>
          <div className="space-y-3">
            {result.suggestedSwaps.map((swap, i) => (
              <div key={i} className="p-3 rounded-xl bg-secondary/50">
                <div className="flex items-center gap-2 text-sm font-body">
                  <span className="text-muted-foreground">{swap.current}</span>
                  <span className="text-primary">→</span>
                  <span className="text-foreground font-medium">{swap.suggested}</span>
                </div>
                <p className="text-muted-foreground text-xs font-body mt-1">{swap.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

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
};

export default OutfitRatingResult;
