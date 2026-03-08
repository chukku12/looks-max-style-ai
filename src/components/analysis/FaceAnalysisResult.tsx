import { CheckCircle, Glasses, Scissors, Lightbulb, Gem } from "lucide-react";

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
}

const FaceAnalysisResult = ({ result }: FaceAnalysisResultProps) => (
  <div className="space-y-4 animate-fade-up">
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

    {/* Hairstyles */}
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Scissors className="w-4 h-4 text-primary" />
        <p className="font-body font-semibold text-sm text-foreground">Best Hairstyles</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {result.bestHairstyles.map((style) => (
          <span key={style} className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
            {style}
          </span>
        ))}
      </div>
      {result.avoidHairstyles.length > 0 && (
        <div className="mt-3">
          <p className="text-muted-foreground text-xs font-body mb-1.5">Avoid:</p>
          <div className="flex flex-wrap gap-2">
            {result.avoidHairstyles.map((style) => (
              <span key={style} className="px-3 py-1.5 rounded-xl bg-destructive/10 text-destructive text-xs font-body font-medium">
                {style}
              </span>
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
      <div className="flex flex-wrap gap-2">
        {result.bestGlassesShapes.map((shape) => (
          <span key={shape} className="px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
            {shape}
          </span>
        ))}
      </div>
    </div>

    {/* Beard Styles */}
    {result.bestBeardStyles.length > 0 && (
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Best Beard Styles</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {result.bestBeardStyles.map((style) => (
            <span key={style} className="px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body">
              {style}
            </span>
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
        {result.bestAccessories.map((acc) => (
          <span key={acc} className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
            {acc}
          </span>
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
  </div>
);

export default FaceAnalysisResult;
