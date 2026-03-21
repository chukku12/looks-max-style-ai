import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, ChevronRight, Settings, Bell, Shield, HelpCircle, LogOut, BarChart3, Sparkles, Trash2, Loader2, User, Palette, Gem, Edit2, Star, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchStyleProfile, saveStyleProfile, type StyleProfileData } from "@/hooks/useStyleProfile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const menuItems = [
  { icon: BarChart3, label: "Weekly Style Report", path: "/style-report" },
  { icon: Crown, label: "Upgrade to Premium", accent: true },
  { icon: Bell, label: "Notifications" },
  { icon: Settings, label: "Preferences" },
  { icon: Shield, label: "Privacy" },
  { icon: HelpCircle, label: "Help & Support" },
];

const stats = [
  { value: "12", label: "Outfits" },
  { value: "8.4", label: "Avg Score" },
  { value: "6", label: "Analyses" },
];

const StyleProfileSection = ({ userId }: { userId: string }) => {
  const [profile, setProfile] = useState<StyleProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetchStyleProfile(userId).then((data) => {
      setProfile(data);
      setLoading(false);
    });
  }, [userId]);

  const hasData = profile && (
    profile.body_shape || profile.skin_undertone || profile.face_shape
  );

  const handleReset = async () => {
    setResetting(true);
    const success = await saveStyleProfile(userId, {
      body_shape: undefined,
      body_description: undefined,
      shoulder_width: undefined,
      waist_proportion: undefined,
      height_estimate: undefined,
      skin_undertone: undefined,
      skin_description: undefined,
      seasonal_palette: undefined,
      face_shape: undefined,
      face_analysis: undefined,
      best_colors: undefined,
      avoid_colors: undefined,
      best_styles: undefined,
      avoid_styles: undefined,
    } as any);
    if (success) {
      setProfile(null);
      toast.success("Style profile reset");
    }
    setResetting(false);
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-6 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="font-body font-semibold text-sm text-foreground">No Style Profile Yet</p>
        <p className="text-muted-foreground text-xs font-body mt-1">
          Run a Body, Skin, or Face analysis and save the results to build your AI style profile
        </p>
      </div>
    );
  }

  const getColorName = (c: any) => typeof c === "string" ? c : c?.name || "";

  return (
    <div className="space-y-3">
      {/* Body Type */}
      {profile.body_shape && (
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Body Type</p>
          </div>
          <p className="text-foreground font-display text-lg font-bold capitalize">{profile.body_shape}</p>
          {profile.body_description && (
            <p className="text-muted-foreground text-xs font-body mt-1">{profile.body_description}</p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {profile.shoulder_width && (
              <span className="px-2.5 py-1 rounded-xl bg-secondary text-secondary-foreground text-[10px] font-body">
                Shoulders: {profile.shoulder_width}
              </span>
            )}
            {profile.waist_proportion && (
              <span className="px-2.5 py-1 rounded-xl bg-secondary text-secondary-foreground text-[10px] font-body">
                Waist: {profile.waist_proportion}
              </span>
            )}
            {profile.height_estimate && (
              <span className="px-2.5 py-1 rounded-xl bg-secondary text-secondary-foreground text-[10px] font-body">
                Height: {profile.height_estimate}
              </span>
            )}
          </div>
          {profile.best_styles && (profile.best_styles as string[]).length > 0 && (
            <div className="mt-2">
              <p className="text-muted-foreground text-[10px] font-body mb-1">Best styles:</p>
              <div className="flex flex-wrap gap-1">
                {(profile.best_styles as string[]).map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[10px] font-body font-medium">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Skin Tone */}
      {profile.skin_undertone && (
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Palette className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Skin & Colors</p>
          </div>
          <p className="text-foreground font-display text-lg font-bold capitalize">{profile.skin_undertone} Undertone</p>
          {profile.skin_description && (
            <p className="text-muted-foreground text-xs font-body mt-1">{profile.skin_description}</p>
          )}
          {profile.seasonal_palette && (
            <span className="inline-block mt-2 px-2.5 py-1 rounded-xl bg-primary/10 text-primary text-[10px] font-body font-medium capitalize">
              {profile.seasonal_palette} palette
            </span>
          )}
          {profile.best_colors && (profile.best_colors as any[]).length > 0 && (
            <div className="mt-2">
              <p className="text-muted-foreground text-[10px] font-body mb-1">Best colors:</p>
              <div className="flex flex-wrap gap-1">
                {(profile.best_colors as any[]).slice(0, 8).map((c, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-body">
                    {typeof c !== "string" && c?.hex && (
                      <span className="w-3 h-3 rounded-full border border-border shrink-0" style={{ backgroundColor: c.hex }} />
                    )}
                    {getColorName(c)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Face Shape */}
      {profile.face_shape && (
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Gem className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Face Shape</p>
          </div>
          <p className="text-foreground font-display text-lg font-bold capitalize">{profile.face_shape}</p>
          {(profile.face_analysis as any)?.faceShapeDescription && (
            <p className="text-muted-foreground text-xs font-body mt-1">{(profile.face_analysis as any).faceShapeDescription}</p>
          )}
          {(profile.face_analysis as any)?.facialFeatures && (
            <div className="grid grid-cols-2 gap-1.5 mt-3">
              {Object.entries((profile.face_analysis as any).facialFeatures).map(([key, value]) => (
                <div key={key} className="bg-muted/30 rounded-lg px-2 py-1.5">
                  <p className="text-muted-foreground text-[9px] font-body uppercase">{key.replace(/([A-Z])/g, " $1").trim()}</p>
                  <p className="text-foreground text-[11px] font-body font-semibold capitalize">{value as string}</p>
                </div>
              ))}
            </div>
          )}
          {(profile.face_analysis as any)?.bestHairstyles?.length > 0 && (
            <div className="mt-3">
              <p className="text-muted-foreground text-[10px] font-body mb-1">Recommended hairstyles:</p>
              <div className="flex flex-wrap gap-1">
                {((profile.face_analysis as any).bestHairstyles as any[]).slice(0, 5).map((s: any, i: number) => (
                  <span key={i} className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[10px] font-body font-medium">
                    {typeof s === "string" ? s : s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(profile.face_analysis as any)?.bestBeardStyles?.length > 0 && (
            <div className="mt-2">
              <p className="text-muted-foreground text-[10px] font-body mb-1">Recommended beards:</p>
              <div className="flex flex-wrap gap-1">
                {((profile.face_analysis as any).bestBeardStyles as any[]).slice(0, 4).map((s: any, i: number) => (
                  <span key={i} className="px-2 py-0.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-body font-medium">
                    {typeof s === "string" ? s : s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reset Button */}
      <button
        onClick={handleReset}
        disabled={resetting}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-destructive/20 text-destructive text-sm font-body font-medium hover:bg-destructive/5 transition-colors disabled:opacity-50"
      >
        {resetting ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Resetting...</>
        ) : (
          <><Trash2 className="w-4 h-4" /> Reset Style Profile</>
        )}
      </button>
    </div>
  );
};

interface RatingEntry {
  id: string;
  overall_score: number;
  fit_score: number;
  color_score: number;
  style_score: number;
  summary: string;
  image_url: string | null;
  created_at: string;
}

const RatingHistorySection = ({ userId }: { userId: string }) => {
  const [ratings, setRatings] = useState<RatingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("outfit_ratings" as any)
      .select("id, overall_score, fit_score, color_score, style_score, summary, image_url, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        setRatings((data as any) || []);
        setLoading(false);
      });
  }, [userId]);

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("outfit_ratings" as any).delete().eq("id", id);
    if (!error) {
      setRatings((prev) => prev.filter((r) => r.id !== id));
      toast.success("Rating removed");
    }
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-6 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (ratings.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-5 text-center">
        <Star className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="font-body font-semibold text-sm text-foreground">No Ratings Yet</p>
        <p className="text-muted-foreground text-xs font-body mt-1">
          Rate your outfits in the Analyze tab and save them to track your progress
        </p>
      </div>
    );
  }

  const avgScore = (ratings.reduce((sum, r) => sum + Number(r.overall_score), 0) / ratings.length).toFixed(1);
  const latest = Number(ratings[0].overall_score);
  const previous = ratings.length > 1 ? Number(ratings[1].overall_score) : latest;
  const trend = latest - previous;

  return (
    <div className="space-y-3">
      {/* Summary Stats */}
      <div className="glass-card rounded-2xl p-4 flex items-center gap-4">
        <div className="text-center flex-1">
          <p className="text-gold-gradient font-display text-2xl font-bold">{avgScore}</p>
          <p className="text-muted-foreground text-[10px] font-body">Avg Score</p>
        </div>
        <div className="w-px h-10 bg-border" />
        <div className="text-center flex-1">
          <p className="text-gold-gradient font-display text-2xl font-bold">{ratings.length}</p>
          <p className="text-muted-foreground text-[10px] font-body">Ratings</p>
        </div>
        <div className="w-px h-10 bg-border" />
        <div className="text-center flex-1 flex flex-col items-center">
          <div className="flex items-center gap-1">
            {trend > 0 ? (
              <TrendingUp className="w-4 h-4 text-green-500" />
            ) : trend < 0 ? (
              <TrendingDown className="w-4 h-4 text-destructive" />
            ) : (
              <Minus className="w-4 h-4 text-muted-foreground" />
            )}
            <span className={`font-display text-lg font-bold ${trend > 0 ? "text-green-500" : trend < 0 ? "text-destructive" : "text-muted-foreground"}`}>
              {trend > 0 ? "+" : ""}{trend.toFixed(1)}
            </span>
          </div>
          <p className="text-muted-foreground text-[10px] font-body">Trend</p>
        </div>
      </div>

      {/* Rating Cards */}
      {ratings.map((r) => (
        <div key={r.id} className="glass-card rounded-2xl p-3 flex gap-3 items-start group">
          {r.image_url && (
            <img src={r.image_url} alt="Outfit" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-3.5 h-3.5 text-primary fill-primary flex-shrink-0" />
              <span className="font-display font-bold text-foreground">{Number(r.overall_score).toFixed(1)}</span>
              <span className="text-muted-foreground text-[10px] font-body ml-auto">
                {new Date(r.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className="flex gap-3 text-[10px] font-body text-muted-foreground mb-1">
              <span>Fit: {Number(r.fit_score).toFixed(1)}</span>
              <span>Color: {Number(r.color_score).toFixed(1)}</span>
              <span>Style: {Number(r.style_score).toFixed(1)}</span>
            </div>
            {r.summary && (
              <p className="text-muted-foreground text-xs font-body line-clamp-2">{r.summary}</p>
            )}
          </div>
          <button
            onClick={() => handleDelete(r.id)}
            className="w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10"
          >
            <Trash2 className="w-3 h-3 text-destructive" />
          </button>
        </div>
      ))}
    </div>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [personalInfo, setPersonalInfo] = useState<{ gender?: string; age_range?: string; style_preference?: string[] } | null>(null);

  const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Style Explorer";
  const email = user?.email || "";

  useEffect(() => {
    if (user) {
      supabase
        .from("profiles")
        .select("gender, age_range, style_preference")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data) setPersonalInfo(data as any);
        });
    }
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="px-5 pt-14 pb-8">
      {/* Avatar */}
      <div className="flex flex-col items-center mb-8 animate-fade-up">
        <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-3 ring-2 ring-primary/30 ring-offset-2 ring-offset-background">
          <span className="text-3xl">👤</span>
        </div>
        <h2 className="font-display text-xl font-bold text-foreground">
          {displayName}
        </h2>
        <p className="text-muted-foreground text-sm font-body">{email}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="glass-card rounded-2xl p-4 text-center"
          >
            <p className="text-gold-gradient font-display text-2xl font-bold">
              {stat.value}
            </p>
            <p className="text-muted-foreground text-xs font-body mt-1">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Personal Info */}
      {personalInfo && (personalInfo.gender || personalInfo.age_range) && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              Personal <span className="text-gold-gradient">Info</span>
            </h3>
            <button
              onClick={() => navigate("/profile-setup")}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body font-medium hover:bg-surface-hover transition-colors"
            >
              <Edit2 className="w-3 h-3" /> Edit
            </button>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <div className="flex flex-wrap gap-2">
              {personalInfo.gender && (
                <span className="px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground text-xs font-body font-medium capitalize">
                  {personalInfo.gender}
                </span>
              )}
              {personalInfo.age_range && (
                <span className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
                  Age: {personalInfo.age_range}
                </span>
              )}
              {personalInfo.style_preference?.map((s) => (
                <span key={s} className="px-3 py-1.5 rounded-xl bg-accent/50 text-accent-foreground text-xs font-body font-medium capitalize">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Style Profile */}
      <div className="mb-6">
        <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          AI Style <span className="text-gold-gradient">Profile</span>
        </h3>
        {user && <StyleProfileSection userId={user.id} />}
      </div>

      {/* Rating History */}
      <div className="mb-6">
        <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2">
          <Star className="w-4 h-4 text-primary" />
          Outfit <span className="text-gold-gradient">Ratings</span>
        </h3>
        {user && <RatingHistorySection userId={user.id} />}
      </div>

      {/* Premium Banner */}
      <div className="bg-gold-gradient rounded-2xl p-5 mb-6 shadow-gold">
        <div className="flex items-center gap-3">
          <Crown className="w-8 h-8 text-primary-foreground" />
          <div>
            <p className="font-display font-bold text-primary-foreground">
              Go Premium
            </p>
            <p className="text-primary-foreground/70 text-xs font-body">
              Unlimited scans, virtual try-on & more
            </p>
          </div>
        </div>
        <button className="mt-3 w-full py-2.5 rounded-xl bg-background/90 text-foreground text-sm font-body font-semibold hover:bg-background transition-colors">
          $9.99/month
        </button>
      </div>

      {/* Menu */}
      <div className="space-y-1">
        {menuItems.map(({ icon: Icon, label, accent, path }) => (
          <button
            key={label}
            onClick={() => path && navigate(path)}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl hover:bg-secondary transition-colors text-left"
          >
            <Icon
              className={`w-5 h-5 ${accent ? "text-primary" : "text-muted-foreground"}`}
            />
            <span
              className={`flex-1 text-sm font-body font-medium ${
                accent ? "text-primary" : "text-foreground"
              }`}
            >
              {label}
            </span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        ))}

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl hover:bg-secondary transition-colors text-left mt-4"
        >
          <LogOut className="w-5 h-5 text-destructive" />
          <span className="text-sm font-body font-medium text-destructive">
            Log Out
          </span>
        </button>
      </div>
    </div>
  );
};

export default Profile;
