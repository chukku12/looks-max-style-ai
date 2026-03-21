import { useState, useRef } from "react";
import { X, Sparkles, Loader2, Download, Heart, Image as ImageIcon, Camera, Upload, ArrowLeft, Check, Shirt, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import type { WardrobeItem } from "@/pages/Wardrobe";

const occasions = [
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "office", label: "Office", emoji: "💼" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Date", emoji: "❤️" },
  { id: "wedding", label: "Wedding", emoji: "💒" },
  { id: "gym", label: "Gym", emoji: "💪" },
];

const styleVibes = [
  { id: "trendy", label: "Trendy", emoji: "🔥" },
  { id: "streetwear", label: "Streetwear", emoji: "🛹" },
  { id: "minimalist", label: "Minimalist", emoji: "✨" },
  { id: "classic", label: "Classic", emoji: "👔" },
  { id: "edgy", label: "Edgy", emoji: "⚡" },
  { id: "sporty", label: "Sporty", emoji: "🏃" },
  { id: "bohemian", label: "Bohemian", emoji: "🌸" },
  { id: "elegant", label: "Elegant", emoji: "💎" },
];

interface Props {
  items: WardrobeItem[];
  onClose: () => void;
}

interface GeneratedResult {
  suggestion: string;
  image_url?: string;
}

type Step = "photo" | "generate" | "tryon";

const WardrobeOutfitGenerator = ({ items, onClose }: Props) => {
  const { user } = useAuth();
  const [selectedOccasion, setSelectedOccasion] = useState("casual");
  const [selectedStyle, setSelectedStyle] = useState("trendy");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [savingFav, setSavingFav] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(() => new Set(items.map(i => i.id)));

  // User profile photo (step 1)
  const [step, setStep] = useState<Step>("photo");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const profileCameraRef = useRef<HTMLInputElement>(null);
  const profileFileRef = useRef<HTMLInputElement>(null);

  const toggleItem = (id: string) => {
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedItemIds(new Set(items.map(i => i.id)));
  const deselectAll = () => setSelectedItemIds(new Set());

  const selectedItems = items.filter(i => selectedItemIds.has(i.id));

  // Try-on state
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [tryOnResult, setTryOnResult] = useState<string | null>(null);
  const [isTryingOn, setIsTryingOn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleProfilePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Photo must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfilePhoto(reader.result as string);
      setStep("generate");
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!user) return;
    setIsGenerating(true);
    setResult(null);
    setTryOnResult(null);
    setUserPhoto(null);

    if (selectedItems.length < 2) {
      toast.error("Select at least 2 items");
      setIsGenerating(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("fashion-wardrobe-outfit", {
        body: {
          occasion: selectedOccasion,
          style_vibe: selectedStyle,
          user_photo: profilePhoto,
          wardrobe_items: selectedItems.map((i) => ({
            name: i.name,
            category: i.category,
            color: i.color,
            image_url: i.image_url,
          })),
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setResult({
        suggestion: data.suggestion,
        image_url: data.image_url,
      });
      toast.success("Outfit suggestion ready!");
    } catch (e: any) {
      console.error("Wardrobe outfit error:", e);
      toast.error("Failed to generate. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveFavourite = async () => {
    if (!user || !result?.image_url) return;
    setSavingFav(true);
    try {
      const { error } = await supabase.from("outfit_favourites").insert({
        user_id: user.id,
        image_url: result.image_url,
        occasion: selectedOccasion,
        prompt: result.suggestion,
      });
      if (error) throw error;
      toast.success("Saved to favourites! ❤️");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSavingFav(false);
    }
  };

  const handleDownload = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wardrobe-outfit-${selectedOccasion}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch {
      toast.error("Download failed");
    }
  };

  const parseOutfitFromSuggestion = (suggestion: string) => {
    const lines = suggestion.split("\n");
    let top = "", bottom = "", shoes = "";
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (lower.includes("outfit:") || lower.includes("items:")) {
        const outfitLine = line.replace(/\*\*/g, "").replace(/outfit:|items:/i, "").trim();
        const parts = outfitLine.split(/[,+&]/);
        if (parts.length >= 1) top = parts[0]?.trim() || "";
        if (parts.length >= 2) bottom = parts[1]?.trim() || "";
        if (parts.length >= 3) shoes = parts[2]?.trim() || "";
      }
    }
    if (!top) top = suggestion.slice(0, 200);
    return { top, bottom, shoes };
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Photo must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setUserPhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleTryOn = async () => {
    if (!userPhoto || !result?.suggestion) return;
    setIsTryingOn(true);
    setTryOnResult(null);

    try {
      const { top, bottom, shoes } = parseOutfitFromSuggestion(result.suggestion);

      const { data, error } = await supabase.functions.invoke("fashion-outfit-tryon", {
        body: {
          image: userPhoto,
          top: top || "stylish top from wardrobe",
          bottom: bottom || "matching bottom",
          shoes: shoes || "matching shoes",
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setTryOnResult(data.image);
      toast.success("Try-on ready! 🪄");
    } catch (e: any) {
      console.error("Try-on error:", e);
      toast.error("Try-on failed. Please try again.");
    } finally {
      setIsTryingOn(false);
    }
  };

  const getCurrentStepTitle = () => {
    switch (step) {
      case "photo": return <><User className="w-5 h-5 text-primary inline mr-1.5" />Upload <span className="text-gold-gradient">Your Photo</span></>;
      case "generate": return <>Generate <span className="text-gold-gradient">Outfit</span></>;
      case "tryon": return <>Try <span className="text-gold-gradient">It On</span></>;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-background/60 backdrop-blur-sm">
      <div className="w-full sm:max-w-lg h-full sm:h-auto sm:max-h-[95vh] glass-card sm:rounded-3xl rounded-none p-6 pb-28 sm:pb-6 animate-fade-up border-t sm:border border-border/50 overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            {(step === "tryon" || step === "generate") && (
              <button
                onClick={() => setStep(step === "tryon" ? "generate" : "photo")}
                className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
              >
                <ArrowLeft className="w-4 h-4 text-foreground" />
              </button>
            )}
            <h2 className="font-display text-xl font-bold">
              {getCurrentStepTitle()}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        {/* Step 1: Upload Profile Photo */}
        {step === "photo" && (
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm font-body">
              Upload a full-body photo so AI can analyze your skin tone, body type, and suggest the perfect outfit for you
            </p>

            <input
              ref={profileCameraRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={handleProfilePhotoSelect}
            />
            <input
              ref={profileFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfilePhotoSelect}
            />

            {!profilePhoto ? (
              <div className="flex gap-3">
                <button
                  onClick={() => profileCameraRef.current?.click()}
                  className="flex-1 bg-secondary rounded-2xl py-10 flex flex-col items-center gap-3 hover:bg-surface-hover transition-colors border-2 border-dashed border-border"
                >
                  <Camera className="w-10 h-10 text-primary" />
                  <span className="text-sm font-body font-medium text-foreground">Take Photo</span>
                  <span className="text-xs font-body text-muted-foreground">Full-body selfie</span>
                </button>
                <button
                  onClick={() => profileFileRef.current?.click()}
                  className="flex-1 bg-secondary rounded-2xl py-10 flex flex-col items-center gap-3 hover:bg-surface-hover transition-colors border-2 border-dashed border-border"
                >
                  <Upload className="w-10 h-10 text-primary" />
                  <span className="text-sm font-body font-medium text-foreground">Upload</span>
                  <span className="text-xs font-body text-muted-foreground">From gallery</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative glass-card rounded-2xl overflow-hidden">
                  <img
                    src={profilePhoto}
                    alt="Your photo"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <button
                    onClick={() => { setProfilePhoto(null); }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5 text-foreground" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background/90 to-transparent p-4">
                    <p className="text-xs font-body text-foreground/80">✓ Photo uploaded — AI will analyze your features</p>
                  </div>
                </div>
                <button
                  onClick={() => setStep("generate")}
                  className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold"
                >
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                  Continue to Outfit Selection
                </button>
              </div>
            )}

            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-body font-semibold text-foreground">AI will analyze:</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { emoji: "🎨", label: "Skin Tone" },
                  { emoji: "👤", label: "Body Type" },
                  { emoji: "🌿", label: "Season" },
                ].map((item) => (
                  <div key={item.label} className="bg-secondary rounded-xl p-2.5 text-center">
                    <span className="text-lg">{item.emoji}</span>
                    <p className="text-[10px] font-body text-muted-foreground mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Select Items & Generate */}
        {step === "generate" && (
          <>
            {/* Profile photo mini preview */}
            {profilePhoto && (
              <div className="flex items-center gap-3 mb-4 glass-card rounded-2xl p-3">
                <img src={profilePhoto} alt="You" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground font-body">Personalized for you</p>
                  <p className="text-sm font-body font-medium text-foreground">AI analyzing your features</p>
                </div>
                <button
                  onClick={() => setStep("photo")}
                  className="text-xs text-primary font-body font-medium hover:underline flex-shrink-0"
                >
                  Change
                </button>
              </div>
            )}

            <p className="text-muted-foreground text-sm font-body mb-4">
              Select items & occasion, then generate your outfit
            </p>

            {/* Occasion Selector */}
            <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-4">
              {occasions.map((occ) => (
                <button
                  key={occ.id}
                  onClick={() => setSelectedOccasion(occ.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-body font-medium transition-all ${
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

            {/* Style Vibe Selector */}
            <div className="mb-4">
              <p className="text-sm font-body font-semibold text-foreground mb-2">Style Vibe</p>
              <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide">
                {styleVibes.map((sv) => (
                  <button
                    key={sv.id}
                    onClick={() => setSelectedStyle(sv.id)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl whitespace-nowrap text-sm font-body font-medium transition-all ${
                      selectedStyle === sv.id
                        ? "bg-gold-gradient text-primary-foreground shadow-gold"
                        : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
                    }`}
                  >
                    <span>{sv.emoji}</span>
                    {sv.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-body font-semibold text-foreground">
                  Items ({selectedItemIds.size}/{items.length})
                </p>
                <button
                  onClick={selectedItemIds.size === items.length ? deselectAll : selectAll}
                  className="text-xs font-body font-medium text-primary hover:underline"
                >
                  {selectedItemIds.size === items.length ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto pr-1 scrollbar-hide">
                {items.map((item) => {
                  const isSelected = selectedItemIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => toggleItem(item.id)}
                      className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                        isSelected
                          ? "border-primary ring-1 ring-primary/30"
                          : "border-transparent opacity-50"
                      }`}
                    >
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full aspect-square object-cover" />
                      ) : (
                        <div
                          className="w-full aspect-square flex items-center justify-center bg-secondary"
                          style={{ backgroundColor: item.color + "20" }}
                        >
                          <Shirt className="w-5 h-5" style={{ color: item.color }} />
                        </div>
                      )}
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                          <Check className="w-3 h-3 text-primary-foreground" />
                        </div>
                      )}
                      <p className="text-[10px] font-body text-foreground truncate px-1 py-0.5">{item.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold disabled:opacity-60 mb-4"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing you & generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate from My Wardrobe
                </>
              )}
            </button>

            {/* Loading */}
            {isGenerating && (
              <div className="glass-card rounded-2xl p-8 flex flex-col items-center gap-3">
                <div className="w-full aspect-square bg-secondary animate-pulse rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm font-body">
                      Analyzing your features & picking the best outfit...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Result */}
            {result && (
              <div className="space-y-4 animate-fade-up">
                {result.image_url && (
                  <div className="glass-card rounded-2xl overflow-hidden relative">
                    <img
                      src={result.image_url}
                      alt="Suggested outfit"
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
                        onClick={() => handleDownload(result.image_url!)}
                        className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="glass-card rounded-2xl p-4">
                  <h3 className="font-display text-sm font-semibold mb-2">AI Suggestion</h3>
                  <p className="text-sm font-body text-foreground/90 whitespace-pre-line">
                    {result.suggestion}
                  </p>
                </div>

                {/* Try It On Button */}
                <button
                  onClick={() => setStep("tryon")}
                  className="w-full bg-primary/10 text-primary rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 border border-primary/20 hover:bg-primary/20 transition-colors"
                >
                  <Camera className="w-5 h-5" />
                  Try This Outfit On
                </button>
              </div>
            )}
          </>
        )}

        {/* Step 3: Try On */}
        {step === "tryon" && result && (
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm font-body">
              Upload your photo to see how this outfit looks on you
            </p>

            {/* Outfit summary */}
            <div className="glass-card rounded-2xl p-3 flex items-center gap-3">
              {result.image_url && (
                <img
                  src={result.image_url}
                  alt="Outfit"
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-body">Selected outfit</p>
                <p className="text-sm font-body font-medium text-foreground truncate">
                  {selectedOccasion.charAt(0).toUpperCase() + selectedOccasion.slice(1)} Look
                </p>
              </div>
            </div>

            {/* Photo Upload */}
            {!userPhoto ? (
              <div className="flex gap-3">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={handlePhotoSelect}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoSelect}
                />
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex-1 bg-secondary rounded-2xl py-6 flex flex-col items-center gap-2 hover:bg-surface-hover transition-colors"
                >
                  <Camera className="w-8 h-8 text-primary" />
                  <span className="text-sm font-body font-medium text-foreground">Take Photo</span>
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-secondary rounded-2xl py-6 flex flex-col items-center gap-2 hover:bg-surface-hover transition-colors"
                >
                  <Upload className="w-8 h-8 text-primary" />
                  <span className="text-sm font-body font-medium text-foreground">Upload</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative glass-card rounded-2xl overflow-hidden">
                  <img
                    src={userPhoto}
                    alt="Your photo"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <button
                    onClick={() => { setUserPhoto(null); setTryOnResult(null); }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5 text-foreground" />
                  </button>
                </div>

                {!tryOnResult && (
                  <button
                    onClick={handleTryOn}
                    disabled={isTryingOn}
                    className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold disabled:opacity-60"
                  >
                    {isTryingOn ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Applying outfit...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Try It On
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Try-on Loading */}
            {isTryingOn && (
              <div className="glass-card rounded-2xl p-8 flex flex-col items-center gap-3">
                <div className="w-full aspect-[3/4] bg-secondary animate-pulse rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm font-body">
                      Applying the outfit to your photo...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Try-on Result */}
            {tryOnResult && (
              <div className="space-y-3 animate-fade-up">
                <div className="glass-card rounded-2xl overflow-hidden relative">
                  <img
                    src={tryOnResult}
                    alt="Try-on result"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="absolute bottom-3 right-3 flex gap-2">
                    <button
                      onClick={() => handleDownload(tryOnResult)}
                      className="px-3 py-2 rounded-xl bg-background/80 backdrop-blur-sm flex items-center gap-1.5 text-xs font-body font-semibold text-foreground"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
                <p className="text-center text-xs text-muted-foreground font-body">
                  AI-generated preview — results may vary
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WardrobeOutfitGenerator;
