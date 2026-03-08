import { Star, CheckCircle, ArrowUpCircle, Lightbulb, RefreshCw } from "lucide-react";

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

const OutfitRatingResult = ({ result }: OutfitRatingResultProps) => (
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

export default OutfitRatingResult;
