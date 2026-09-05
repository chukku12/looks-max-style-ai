import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, Loader2, Calendar, User, Palette } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const genderOptions = [
  { id: "male", label: "Male", emoji: "👨" },
  { id: "female", label: "Female", emoji: "👩" },
  { id: "non-binary", label: "Non-Binary", emoji: "🧑" },
  { id: "prefer-not-to-say", label: "Prefer not to say", emoji: "🤐" },
];

const ageRangeOptions = [
  { id: "teens", label: "Under 18", emoji: "🧒" },
  { id: "18-24", label: "18–24", emoji: "🧑‍🎓" },
  { id: "25-30", label: "25–30", emoji: "💼" },
  { id: "31-40", label: "31–40", emoji: "🧑‍💻" },
  { id: "41-50", label: "41–50", emoji: "👔" },
  { id: "50+", label: "50+", emoji: "🎩" },
];

const styleOptions = [
  { id: "streetwear", label: "Streetwear", emoji: "🔥" },
  { id: "minimalist", label: "Minimalist", emoji: "🤍" },
  { id: "classic", label: "Classic", emoji: "👔" },
  { id: "trendy", label: "Trendy", emoji: "✨" },
  { id: "casual", label: "Casual", emoji: "👕" },
  { id: "athletic", label: "Athletic", emoji: "🏋️" },
  { id: "bohemian", label: "Bohemian", emoji: "🌸" },
  { id: "edgy", label: "Edgy", emoji: "🖤" },
  { id: "preppy", label: "Preppy", emoji: "🎓" },
  { id: "vintage", label: "Vintage", emoji: "📻" },
];

const ProfileSetup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const toggleStyle = (id: string) => {
    setSelectedStyles((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const updateData: Record<string, unknown> = {
        gender,
        age_range: ageRange,
        style_preference: selectedStyles,
      };
      if (dateOfBirth) updateData.date_of_birth = dateOfBirth;

      const { error } = await supabase
        .from("profiles")
        .update(updateData as never)
        .eq("id", user.id);

      if (error) throw error;
      toast.success("Profile set up! Let's find your style ✨");
      navigate("/outfits");
    } catch (e: any) {
      console.error("Setup error:", e);
      toast.error("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const canProceedStep1 = gender !== "";
  const canProceedStep2 = ageRange !== "";
  const canFinish = selectedStyles.length >= 1;

  return (
    <div className="min-h-screen bg-background flex flex-col px-5 pt-16 pb-10">
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col">
        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                s <= step ? "bg-primary" : "bg-secondary"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Gender */}
        {step === 1 && (
          <div className="animate-fade-up flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-5 h-5 text-primary" />
              <p className="text-primary text-xs font-body font-semibold">STEP 1 OF 3</p>
            </div>
            <h1 className="font-display text-2xl font-bold mb-2 text-foreground">
              Tell us about <span className="text-gold-gradient">yourself</span>
            </h1>
            <p className="text-muted-foreground text-sm font-body mb-6">
              This helps AI suggest outfits that suit you perfectly
            </p>

            <p className="font-body font-semibold text-sm text-foreground mb-3">Gender</p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {genderOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setGender(opt.id)}
                  className={`flex items-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm font-body font-medium transition-all ${
                    gender === opt.id
                      ? "bg-primary text-primary-foreground shadow-gold"
                      : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
                  }`}
                >
                  <span className="text-lg">{opt.emoji}</span>
                  {opt.label}
                </button>
              ))}
            </div>

            <p className="font-body font-semibold text-sm text-foreground mb-3">Date of Birth <span className="text-muted-foreground font-normal">(optional)</span></p>
            <div className="relative mb-6">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-secondary text-foreground text-sm font-body border-none outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="mt-auto">
              <button
                onClick={() => setStep(2)}
                disabled={!canProceedStep1}
                className="w-full py-3.5 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold flex items-center justify-center gap-2 disabled:opacity-50 transition-all hover:opacity-90"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Age Range */}
        {step === 2 && (
          <div className="animate-fade-up flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-primary" />
              <p className="text-primary text-xs font-body font-semibold">STEP 2 OF 3</p>
            </div>
            <h1 className="font-display text-2xl font-bold mb-2 text-foreground">
              Your <span className="text-gold-gradient">age range</span>
            </h1>
            <p className="text-muted-foreground text-sm font-body mb-6">
              AI uses this to suggest age-appropriate trendy outfits
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {ageRangeOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setAgeRange(opt.id)}
                  className={`flex items-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm font-body font-medium transition-all ${
                    ageRange === opt.id
                      ? "bg-primary text-primary-foreground shadow-gold"
                      : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
                  }`}
                >
                  <span className="text-lg">{opt.emoji}</span>
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-auto flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3.5 rounded-2xl bg-secondary text-secondary-foreground font-body font-semibold text-sm"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!canProceedStep2}
                className="flex-1 py-3.5 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Style Preference */}
        {step === 3 && (
          <div className="animate-fade-up flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <Palette className="w-5 h-5 text-primary" />
              <p className="text-primary text-xs font-body font-semibold">STEP 3 OF 3</p>
            </div>
            <h1 className="font-display text-2xl font-bold mb-2 text-foreground">
              Your <span className="text-gold-gradient">style vibe</span>
            </h1>
            <p className="text-muted-foreground text-sm font-body mb-6">
              Pick up to 3 styles you love — AI will match outfits to your taste
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {styleOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => toggleStyle(opt.id)}
                  className={`flex items-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm font-body font-medium transition-all ${
                    selectedStyles.includes(opt.id)
                      ? "bg-primary text-primary-foreground shadow-gold"
                      : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
                  }`}
                >
                  <span className="text-lg">{opt.emoji}</span>
                  {opt.label}
                </button>
              ))}
            </div>

            <p className="text-muted-foreground text-xs font-body text-center mb-4">
              {selectedStyles.length}/3 selected
            </p>

            <div className="mt-auto flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="flex-1 py-3.5 rounded-2xl bg-secondary text-secondary-foreground font-body font-semibold text-sm"
              >
                Back
              </button>
              <button
                onClick={handleSave}
                disabled={!canFinish || saving}
                className="flex-1 py-3.5 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-sm shadow-gold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                ) : (
                  <><Sparkles className="w-4 h-4" /> Finish</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Skip option */}
        <button
          onClick={() => navigate("/outfits")}
          className="mt-4 text-muted-foreground text-xs font-body text-center hover:text-foreground transition-colors"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
};

export default ProfileSetup;
