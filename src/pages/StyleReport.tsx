import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { TrendingUp, TrendingDown, Minus, Star, ShoppingBag, Target, Lightbulb, Sparkles, AlertTriangle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface StyleReport {
  overallScore: number;
  scoreTrend: string;
  stylePersonality: string;
  wardrobeAnalysis: {
    totalItems: number;
    categoryBreakdown: Record<string, number>;
    colorDiversity: string;
    versatilityScore: number;
    gaps: string[];
  };
  weeklyHighlights: string[];
  improvements: { area: string; tip: string; priority: string }[];
  shoppingList: { item: string; reason: string; priority: string }[];
  weeklyChallenge: string;
  tips: string[];
}

const priorityColor = (p: string) => {
  if (p === "high") return "text-destructive bg-destructive/10";
  if (p === "medium") return "text-primary bg-primary/10";
  return "text-muted-foreground bg-secondary";
};

const TrendIcon = ({ trend }: { trend: string }) => {
  if (trend === "up") return <TrendingUp className="w-4 h-4 text-green-400" />;
  if (trend === "down") return <TrendingDown className="w-4 h-4 text-destructive" />;
  return <Minus className="w-4 h-4 text-muted-foreground" />;
};

const StyleReport = () => {
  const { user } = useAuth();
  const [report, setReport] = useState<StyleReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState("");

  const fetchReport = async (forceNew = false) => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("fashion-weekly-report", {
        body: { forceNew },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setReport(data.report);
      setWeekStart(data.weekStart);
    } catch (err: any) {
      toast.error(err.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [user]);

  if (loading) {
    return (
      <div className="px-5 pt-14 pb-28 space-y-4">
        <div className="text-center py-20 animate-pulse">
          <Sparkles className="w-10 h-10 text-primary mx-auto mb-4" />
          <p className="text-muted-foreground font-body text-sm">Generating your weekly style report...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="px-5 pt-14 pb-28 text-center py-20">
        <AlertTriangle className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground font-body">Could not generate report. Add some wardrobe items first!</p>
        <button onClick={() => fetchReport()} className="mt-4 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-body font-medium">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="px-5 pt-14 pb-28 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Style Report</h1>
          <p className="text-muted-foreground text-xs font-body">Week of {weekStart}</p>
        </div>
        <button onClick={() => fetchReport(true)} className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors">
          <RefreshCw className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Score Card */}
      <div className="glass-card rounded-2xl p-5 animate-fade-up">
        <div className="flex items-center justify-between mb-2">
          <p className="text-primary text-xs font-body font-semibold">OVERALL STYLE SCORE</p>
          <TrendIcon trend={report.scoreTrend} />
        </div>
        <div className="flex items-end gap-2">
          <span className="font-display text-5xl font-bold text-foreground">{report.overallScore}</span>
          <span className="text-muted-foreground text-sm font-body mb-2">/10</span>
        </div>
        <span className="inline-block mt-2 px-3 py-1 rounded-xl bg-primary/10 text-primary text-xs font-body font-medium">
          {report.stylePersonality}
        </span>
      </div>

      {/* Wardrobe Analysis */}
      <div className="glass-card rounded-2xl p-5 animate-fade-up">
        <p className="text-primary text-xs font-body font-semibold mb-3">WARDROBE OVERVIEW</p>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-secondary rounded-xl p-3 text-center">
            <p className="font-display text-xl font-bold text-foreground">{report.wardrobeAnalysis.totalItems}</p>
            <p className="text-muted-foreground text-xs font-body">Total Items</p>
          </div>
          <div className="bg-secondary rounded-xl p-3 text-center">
            <p className="font-display text-xl font-bold text-foreground">{report.wardrobeAnalysis.versatilityScore}</p>
            <p className="text-muted-foreground text-xs font-body">Versatility</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {Object.entries(report.wardrobeAnalysis.categoryBreakdown).map(([cat, count]) => (
            <span key={cat} className="px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground text-xs font-body">
              {cat}: {count}
            </span>
          ))}
        </div>
        <p className="text-muted-foreground text-xs font-body">
          Color diversity: <span className="text-foreground font-medium capitalize">{report.wardrobeAnalysis.colorDiversity}</span>
        </p>
        {report.wardrobeAnalysis.gaps.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-body text-muted-foreground mb-1.5">Wardrobe Gaps</p>
            <div className="flex flex-wrap gap-1.5">
              {report.wardrobeAnalysis.gaps.map((gap, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-destructive/10 text-destructive text-xs font-body">{gap}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Highlights */}
      <div className="glass-card rounded-2xl p-5 animate-fade-up">
        <div className="flex items-center gap-2 mb-3">
          <Star className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Weekly Highlights</p>
        </div>
        <ul className="space-y-2">
          {report.weeklyHighlights.map((h, i) => (
            <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
              <span className="text-primary font-semibold">{i + 1}.</span>{h}
            </li>
          ))}
        </ul>
      </div>

      {/* Improvements */}
      <div className="glass-card rounded-2xl p-5 animate-fade-up">
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Areas to Improve</p>
        </div>
        <div className="space-y-3">
          {report.improvements.map((imp, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-body font-semibold uppercase ${priorityColor(imp.priority)}`}>
                  {imp.priority}
                </span>
                <p className="text-foreground text-sm font-body font-medium">{imp.area}</p>
              </div>
              <p className="text-muted-foreground text-xs font-body pl-1">{imp.tip}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Shopping List */}
      {report.shoppingList.length > 0 && (
        <div className="glass-card rounded-2xl p-5 animate-fade-up">
          <div className="flex items-center gap-2 mb-3">
            <ShoppingBag className="w-4 h-4 text-primary" />
            <p className="font-body font-semibold text-sm text-foreground">Shopping Suggestions</p>
          </div>
          <div className="space-y-3">
            {report.shoppingList.map((item, i) => (
              <div key={i} className="flex gap-2">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-body font-semibold uppercase h-fit ${priorityColor(item.priority)}`}>
                  {item.priority}
                </span>
                <div>
                  <p className="text-foreground text-sm font-body font-medium">{item.item}</p>
                  <p className="text-muted-foreground text-xs font-body">{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Challenge */}
      <div className="glass-card rounded-2xl p-5 border-primary/20 animate-fade-up">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Weekly Challenge</p>
        </div>
        <p className="text-muted-foreground text-sm font-body">{report.weeklyChallenge}</p>
      </div>

      {/* Tips */}
      <div className="glass-card rounded-2xl p-5 animate-fade-up">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-primary" />
          <p className="font-body font-semibold text-sm text-foreground">Pro Tips</p>
        </div>
        <ul className="space-y-2">
          {report.tips.map((tip, i) => (
            <li key={i} className="text-muted-foreground text-sm font-body flex gap-2">
              <span className="text-primary font-semibold">{i + 1}.</span>{tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default StyleReport;
