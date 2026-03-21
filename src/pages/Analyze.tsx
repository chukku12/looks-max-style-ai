import { useState, useRef } from "react";
import { Camera, Upload, Sparkles, ChevronRight, Loader2, X, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import BodyAnalysisResult from "@/components/analysis/BodyAnalysisResult";
import SkinAnalysisResult from "@/components/analysis/SkinAnalysisResult";
import OutfitRatingResult from "@/components/analysis/OutfitRatingResult";
import FaceAnalysisResult from "@/components/analysis/FaceAnalysisResult";

const ANALYZE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fashion-analyze`;

const analysisTypes = [
  { id: "body", title: "Body Type Analysis", description: "Discover your body shape and best fitting clothes", icon: "🏋️" },
  { id: "skin", title: "Skin Tone & Colors", description: "Find your perfect color palette", icon: "🎨" },
  { id: "outfit", title: "Outfit Rating", description: "Get your looks score and improvement tips", icon: "⭐" },
  { id: "face", title: "Face Shape Analysis", description: "Best hairstyles and accessories for you", icon: "💎" },
];

const Analyze = () => {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);
  const [resultType, setResultType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target?.result as string);
      setResult(null);
      setResultType(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imagePreview || !selectedType) return;

    setIsAnalyzing(true);
    setResult(null);

    try {
      const resp = await fetch(ANALYZE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ image: imagePreview, analysisType: selectedType }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        if (resp.status === 429) {
          toast.error("Too many requests — please wait a moment and try again.");
        } else if (resp.status === 402) {
          toast.error("AI usage limit reached. Please add credits.");
        } else {
          toast.error(err.error || "Analysis failed. Please try again.");
        }
        setIsAnalyzing(false);
        return;
      }

      const data = await resp.json();
      setResult(data.result);
      setResultType(data.analysisType);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setResultType(null);
    setImagePreview(null);
    setSelectedType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Show results view
  if (result && resultType) {
    return (
      <div className="px-5 pt-14 pb-8">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 text-muted-foreground text-sm font-body mb-4 hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          New Analysis
        </button>

        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold">
            Your <span className="text-gold-gradient">Results</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-body">
            {analysisTypes.find((t) => t.id === resultType)?.title}
          </p>
        </div>

        {/* Photo preview */}
        {imagePreview && (
          <div className="glass-card rounded-2xl p-2 mb-4">
            <img
              src={imagePreview}
              alt="Analyzed photo"
              className="w-full h-48 object-cover rounded-xl"
            />
          </div>
        )}

        {resultType === "body" && <BodyAnalysisResult result={result} />}
        {resultType === "skin" && <SkinAnalysisResult result={result} originalImage={imagePreview || undefined} />}
        {resultType === "outfit" && <OutfitRatingResult result={result} imageUrl={imagePreview || undefined} />}
        {resultType === "face" && <FaceAnalysisResult result={result} originalImage={imagePreview || undefined} />}
      </div>
    );
  }

  return (
    <div className="px-5 pt-14 pb-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">
          AI <span className="text-gold-gradient">Analysis</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          Upload a photo to get personalized insights
        </p>
      </div>

      {/* Upload Area / Preview */}
      {imagePreview ? (
        <div className="relative glass-card rounded-3xl p-2 mb-6">
          <img
            src={imagePreview}
            alt="Preview"
            className="w-full h-64 object-cover rounded-2xl"
          />
          <button
            onClick={() => {
              setImagePreview(null);
              setResult(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center text-foreground hover:bg-background transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="glass-card rounded-3xl p-8 mb-6 text-center border-dashed border-2 border-border hover:border-primary/50 transition-colors cursor-pointer group"
        >
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/10 transition-colors">
            <Camera className="w-7 h-7 text-primary" />
          </div>
          <p className="text-foreground font-medium font-body mb-1">Upload Your Photo</p>
          <p className="text-muted-foreground text-xs font-body">
            Take a photo or choose from gallery
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (fileInputRef.current) {
                  fileInputRef.current.capture = "environment";
                  fileInputRef.current.click();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-sm font-body font-medium hover:bg-surface-hover transition-colors"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (fileInputRef.current) {
                  fileInputRef.current.removeAttribute("capture");
                  fileInputRef.current.click();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-sm font-body font-medium hover:bg-surface-hover transition-colors"
            >
              <Upload className="w-4 h-4" />
              Gallery
            </button>
          </div>
        </div>
      )}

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
              <p className="font-body font-semibold text-sm text-foreground">{type.title}</p>
              <p className="text-muted-foreground text-xs font-body">{type.description}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        ))}
      </div>

      {/* Analyze Button */}
      <button
        onClick={handleAnalyze}
        disabled={!selectedType || !imagePreview || isAnalyzing}
        className="w-full mt-6 py-4 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-base shadow-gold transition-all duration-300 hover:opacity-90 active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {isAnalyzing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Analyzing...
          </>
        ) : (
          "Analyze Now"
        )}
      </button>

      {!imagePreview && selectedType && (
        <p className="text-center text-muted-foreground text-xs font-body mt-3">
          ↑ Upload a photo first to start analysis
        </p>
      )}
    </div>
  );
};

export default Analyze;
