import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, ArrowRight, Loader2, Camera, Upload, Heart, Download, Image as ImageIcon, X, Swords,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const occasions = [
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "office", label: "Office", emoji: "💼" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Date", emoji: "❤️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "gym", label: "Gym", emoji: "💪" },
];

interface GeneratedOutfit {
  image_url: string;
  description: string;
  outfit_details: string;
}

const Outfits = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedOccasion, setSelectedOccasion] = useState("casual");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [generatedOutfit, setGeneratedOutfit] = useState<GeneratedOutfit | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [savingFav, setSavingFav] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setUploadedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!user) {
      toast.error("Please sign in to generate outfits");
      navigate("/auth");
      return;
    }
    if (!uploadedImage) {
      toast.error("Please upload a photo first");
      return;
    }

    setIsGenerating(true);
    setGeneratedOutfit(null);

    try {
      const { data, error } = await supabase.functions.invoke("fashion-generate-outfit", {
        body: { occasion: selectedOccasion, image: uploadedImage },
      });

      if (error) throw error;

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setGeneratedOutfit({
        image_url: data.image_url,
        description: data.description,
        outfit_details: data.outfit_details,
      });
      toast.success("Outfit generated!");
    } catch (e: any) {
      console.error("Generate error:", e);
      toast.error("Failed to generate outfit. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveFavourite = async () => {
    if (!user || !generatedOutfit) return;
    setSavingFav(true);
    try {
      const { error } = await supabase.from("outfit_favourites").insert({
        user_id: user.id,
        image_url: generatedOutfit.image_url,
        occasion: selectedOccasion,
        prompt: generatedOutfit.description,
      });
      if (error) throw error;
      toast.success("Saved to favourites! ❤️");
    } catch (e: any) {
      console.error("Save error:", e);
      toast.error("Failed to save. Please try again.");
    } finally {
      setSavingFav(false);
    }
  };

  const handleDownload = async () => {
    if (!generatedOutfit) return;
    try {
      const response = await fetch(generatedOutfit.image_url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `outfit-${selectedOccasion}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch {
      toast.error("Download failed");
    }
  };

  return (
    <div className="px-5 pt-14 pb-28">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Outfit <span className="text-gold-gradient">Generator</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-body">
            Upload your photo & get AI outfit suggestions
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate("/outfit-battle")}
            className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"
          >
            <Swords className="w-5 h-5 text-primary" />
          </button>
          <button
            onClick={() => {
              if (!user) { navigate("/auth"); return; }
              navigate("/favourites");
            }}
            className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"
          >
            <Heart className="w-5 h-5 text-primary" />
          </button>
        </div>
      </div>

      {/* Photo Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!uploadedImage ? (
        <div className="w-full glass-card rounded-2xl p-8 flex flex-col items-center gap-3 mb-6 border-dashed border-2 border-border">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Camera className="w-8 h-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-body font-semibold text-sm text-foreground">Upload Your Photo</p>
            <p className="text-muted-foreground text-xs font-body mt-1">
              Take a photo or choose from gallery
            </p>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.setAttribute("capture", "environment");
                  fileInputRef.current.click();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground text-sm font-body font-medium hover:bg-surface-hover transition-colors"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
            <button
              onClick={() => {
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
      ) : (
        <div className="relative mb-6">
          <div className="glass-card rounded-2xl overflow-hidden">
            <img
              src={uploadedImage}
              alt="Your photo"
              className="w-full aspect-[3/4] object-cover"
            />
          </div>
          <button
            onClick={() => {
              setUploadedImage(null);
              setGeneratedOutfit(null);
            }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm text-xs font-body font-medium text-foreground flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Change
          </button>
        </div>
      )}

      {/* Occasion Selector */}
      <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-4">
        {occasions.map((occ) => (
          <button
            key={occ.id}
            onClick={() => setSelectedOccasion(occ.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-body font-medium transition-all duration-300 ${
              selectedOccasion === occ.id
                ? "bg-gold-gradient text-primary-foreground shadow-gold"
                : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
            }`}
          >
            <span>{occ.emoji}</span>
            {occ.label}
          </button>
        ))}
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={isGenerating || !uploadedImage}
        className="w-full glass-card rounded-2xl p-4 flex items-center justify-between mb-6 group hover:border-primary/50 transition-all disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            {isGenerating ? (
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5 text-primary" />
            )}
          </div>
          <div className="text-left">
            <p className="font-body font-semibold text-sm text-foreground">
              {isGenerating ? "Generating..." : "Generate Outfit"}
            </p>
            <p className="text-muted-foreground text-xs font-body">
              {isGenerating
                ? "AI is creating your perfect look"
                : uploadedImage
                  ? `Create a ${selectedOccasion} outfit for you`
                  : "Upload a photo first"}
            </p>
          </div>
        </div>
        {!isGenerating && (
          <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
        )}
      </button>

      {/* Generated Outfit Result */}
      {generatedOutfit && (
        <div className="space-y-4 animate-fade-up">
          <h2 className="font-display text-lg font-semibold">Your AI Outfit</h2>

          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="relative">
              <img
                src={generatedOutfit.image_url}
                alt="Generated outfit"
                className="w-full aspect-square object-cover"
              />
              <div className="absolute bottom-3 right-3 flex gap-2">
                <button
                  onClick={handleSaveFavourite}
                  disabled={savingFav}
                  className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                >
                  {savingFav ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Heart className="w-3.5 h-3.5 text-primary" />
                  )}
                  Save
                </button>
                <button
                  onClick={handleDownload}
                  className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>

            <div className="p-4 space-y-2">
              {generatedOutfit.description && (
                <p className="text-sm font-body text-foreground">
                  {generatedOutfit.description}
                </p>
              )}
              {generatedOutfit.outfit_details && (
                <p className="text-xs font-body text-muted-foreground">
                  {generatedOutfit.outfit_details}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {isGenerating && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Generating...</h2>
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="w-full aspect-square bg-secondary animate-pulse flex items-center justify-center">
              <div className="text-center">
                <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground text-sm font-body">
                  Creating your perfect outfit...
                </p>
                <p className="text-muted-foreground text-xs font-body mt-1">
                  This may take a moment
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Outfits;
