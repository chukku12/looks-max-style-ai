import { useState, useRef } from "react";
import { Swords, Camera, X, Loader2, Trophy, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

const OutfitBattle = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRefA = useRef<HTMLInputElement>(null);
  const fileRefB = useRef<HTMLInputElement>(null);

  const [imageA, setImageA] = useState<string | null>(null);
  const [imageB, setImageB] = useState<string | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [result, setResult] = useState<{
    winner: "A" | "B";
    reasoning: string;
    scoreA: number;
    scoreB: number;
  } | null>(null);

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setter(reader.result as string);
    reader.readAsDataURL(file);
    setResult(null);
  };

  const handleBattle = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    if (!imageA || !imageB) {
      toast.error("Upload both outfits to battle!");
      return;
    }

    setIsComparing(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("fashion-outfit-battle", {
        body: { imageA, imageB },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setResult(data);
      toast.success("Battle complete! 🏆");
    } catch (e: any) {
      console.error("Battle error:", e);
      toast.error("Battle failed. Please try again.");
    } finally {
      setIsComparing(false);
    }
  };

  const UploadSlot = ({
    label,
    image,
    fileRef,
    onClear,
    isWinner,
    score,
  }: {
    label: string;
    image: string | null;
    fileRef: React.RefObject<HTMLInputElement>;
    onClear: () => void;
    isWinner?: boolean;
    score?: number;
  }) => (
    <div className="flex-1 relative">
      {result && isWinner && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-gold-gradient text-primary-foreground text-xs font-body font-bold flex items-center gap-1 shadow-gold">
          <Trophy className="w-3 h-3" /> Winner
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={(e) =>
          handleFile(e, label === "A" ? setImageA : setImageB)
        }
        className="hidden"
      />
      {!image ? (
        <div className="w-full aspect-[3/4] rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2">
          <Camera className="w-8 h-8 text-muted-foreground" />
          <p className="text-xs font-body text-muted-foreground">
            Outfit {label}
          </p>
          <div className="flex gap-2 mt-1">
            <button
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.setAttribute("capture", "environment");
                  fileRef.current.click();
                }
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-body font-medium"
            >
              <Camera className="w-3 h-3" />
              Camera
            </button>
            <button
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.removeAttribute("capture");
                  fileRef.current.click();
                }
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-body font-medium"
            >
              <Upload className="w-3 h-3" />
              Gallery
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`relative rounded-2xl overflow-hidden transition-all ${
            result
              ? isWinner
                ? "ring-2 ring-primary shadow-gold"
                : "opacity-60"
              : ""
          }`}
        >
          <img
            src={image}
            alt={`Outfit ${label}`}
            className="w-full aspect-[3/4] object-cover"
          />
          {score !== undefined && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur-sm text-xs font-body font-bold text-foreground">
              {score}/10
            </div>
          )}
          {!result && (
            <button
              onClick={() => {
                onClear();
                setResult(null);
              }}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5 text-foreground" />
            </button>
          )}
          {!result && (
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm text-[10px] font-body font-medium text-foreground flex items-center gap-1"
            >
              <Upload className="w-3 h-3" /> Change
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="px-5 pt-14 pb-28">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">
          Outfit <span className="text-gold-gradient">Battle</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-body">
          Upload two outfits and let AI pick the winner
        </p>
      </div>

      {/* Battle Arena */}
      <div className="flex gap-3 mb-6">
        <UploadSlot
          label="A"
          image={imageA}
          fileRef={fileRefA}
          onClear={() => setImageA(null)}
          isWinner={result?.winner === "A"}
          score={result?.scoreA}
        />

        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Swords className="w-5 h-5 text-primary" />
          </div>
        </div>

        <UploadSlot
          label="B"
          image={imageB}
          fileRef={fileRefB}
          onClear={() => setImageB(null)}
          isWinner={result?.winner === "B"}
          score={result?.scoreB}
        />
      </div>

      {/* Battle Button */}
      <button
        onClick={handleBattle}
        disabled={isComparing || !imageA || !imageB}
        className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold disabled:opacity-60 mb-6"
      >
        {isComparing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Comparing...
          </>
        ) : (
          <>
            <Swords className="w-5 h-5" />
            {result ? "Battle Again" : "Start Battle!"}
          </>
        )}
      </button>

      {/* Result */}
      {result && (
        <div className="glass-card rounded-2xl p-5 animate-fade-up">
          <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Outfit {result.winner} Wins!
          </h3>
          <p className="text-sm font-body text-foreground/90 whitespace-pre-line">
            {result.reasoning}
          </p>
        </div>
      )}

      {/* Loading state */}
      {isComparing && (
        <div className="glass-card rounded-2xl p-6 flex flex-col items-center gap-3 animate-fade-up">
          <Swords className="w-10 h-10 text-primary animate-pulse" />
          <p className="text-sm font-body text-muted-foreground text-center">
            AI is judging the outfits...
          </p>
        </div>
      )}
    </div>
  );
};

export default OutfitBattle;
