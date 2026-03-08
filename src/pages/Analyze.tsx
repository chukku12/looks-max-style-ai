import { useState } from "react";
import { Camera, Upload, Sparkles, ChevronRight } from "lucide-react";

const analysisTypes = [
  {
    id: "body",
    title: "Body Type Analysis",
    description: "Discover your body shape and best fitting clothes",
    icon: "🏋️",
  },
  {
    id: "skin",
    title: "Skin Tone & Colors",
    description: "Find your perfect color palette",
    icon: "🎨",
  },
  {
    id: "outfit",
    title: "Outfit Rating",
    description: "Get your looks score and improvement tips",
    icon: "⭐",
  },
  {
    id: "face",
    title: "Face Shape Analysis",
    description: "Best hairstyles and accessories for you",
    icon: "💎",
  },
];

const Analyze = () => {
  const [selectedType, setSelectedType] = useState<string | null>(null);

  return (
    <div className="px-5 pt-14">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">
          AI <span className="text-gold-gradient">Analysis</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          Upload a photo to get personalized insights
        </p>
      </div>

      {/* Upload Area */}
      <div className="glass-card rounded-3xl p-8 mb-6 text-center border-dashed border-2 border-border hover:border-primary/50 transition-colors cursor-pointer group">
        <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/10 transition-colors">
          <Camera className="w-7 h-7 text-primary" />
        </div>
        <p className="text-foreground font-medium font-body mb-1">
          Upload Your Photo
        </p>
        <p className="text-muted-foreground text-xs font-body">
          Take a photo or choose from gallery
        </p>
        <div className="flex items-center justify-center gap-3 mt-4">
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-sm font-body font-medium hover:bg-surface-hover transition-colors">
            <Camera className="w-4 h-4" />
            Camera
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-sm font-body font-medium hover:bg-surface-hover transition-colors">
            <Upload className="w-4 h-4" />
            Gallery
          </button>
        </div>
      </div>

      {/* Analysis Types */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Choose Analysis
        </h2>
        {analysisTypes.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={`w-full glass-card rounded-2xl p-4 flex items-center gap-4 transition-all duration-300 text-left ${
              selectedType === type.id
                ? "border-primary/50 shadow-gold"
                : "hover:border-border"
            }`}
          >
            <span className="text-2xl">{type.icon}</span>
            <div className="flex-1">
              <p className="font-body font-semibold text-sm text-foreground">
                {type.title}
              </p>
              <p className="text-muted-foreground text-xs font-body">
                {type.description}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        ))}
      </div>

      {/* Analyze Button */}
      <button
        className="w-full mt-6 py-4 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-base shadow-gold transition-all duration-300 hover:opacity-90 active:scale-[0.98] disabled:opacity-40"
        disabled={!selectedType}
      >
        Analyze Now
      </button>
    </div>
  );
};

export default Analyze;
