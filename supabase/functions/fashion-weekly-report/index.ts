import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate current week start (Monday)
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    const weekStartStr = weekStart.toISOString().split("T")[0];

    // Check if report already exists for this week
    const { data: existing } = await supabase
      .from("style_reports")
      .select("*")
      .eq("user_id", user.id)
      .eq("week_start", weekStartStr)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ report: existing.report_data, weekStart: weekStartStr, cached: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch wardrobe items
    const { data: wardrobeItems } = await supabase
      .from("wardrobe_items")
      .select("name, category, color")
      .eq("user_id", user.id);

    // Fetch recent favourites
    const { data: favourites } = await supabase
      .from("outfit_favourites")
      .select("occasion, prompt, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const wardrobeSummary = wardrobeItems?.length
      ? wardrobeItems.map((i) => `${i.name} (${i.category}, ${i.color})`).join(", ")
      : "No wardrobe items yet";

    const favouritesSummary = favourites?.length
      ? favourites.map((f) => `${f.occasion || "casual"}: ${f.prompt || "no description"}`).join("; ")
      : "No saved outfits yet";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompt = `You are a personal fashion consultant generating a weekly style improvement report.

Here is the user's wardrobe: ${wardrobeSummary}

Here are their recent saved/favourite outfits: ${favouritesSummary}

Generate a comprehensive weekly style report. Return EXACTLY this JSON (no markdown, no code blocks):
{
  "overallScore": 7.5,
  "scoreTrend": "up | down | stable",
  "stylePersonality": "Classic | Streetwear | Minimalist | Bohemian | Preppy | Edgy | Romantic | Sporty",
  "wardrobeAnalysis": {
    "totalItems": 0,
    "categoryBreakdown": {"Tops": 0, "Bottoms": 0, "Shoes": 0, "Accessories": 0},
    "colorDiversity": "low | medium | high",
    "versatilityScore": 7,
    "gaps": ["missing item type 1", "missing item type 2"]
  },
  "weeklyHighlights": ["highlight1", "highlight2", "highlight3"],
  "improvements": [
    {"area": "Color Coordination", "tip": "specific actionable tip", "priority": "high | medium | low"},
    {"area": "Fit & Silhouette", "tip": "specific actionable tip", "priority": "high | medium | low"},
    {"area": "Accessories", "tip": "specific actionable tip", "priority": "high | medium | low"}
  ],
  "shoppingList": [
    {"item": "item name", "reason": "why they need it", "priority": "high | medium | low"}
  ],
  "weeklyChallenge": "A fun style challenge for the user to try this week",
  "tips": ["tip1", "tip2", "tip3"]
}

Be encouraging, specific, and personalized based on their actual wardrobe and outfit choices.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Failed to generate report." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let parsed;
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse report JSON:", content);
      return new Response(JSON.stringify({ error: "Failed to parse report." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save report
    await supabase.from("style_reports").insert({
      user_id: user.id,
      week_start: weekStartStr,
      report_data: parsed,
    });

    return new Response(
      JSON.stringify({ report: parsed, weekStart: weekStartStr, cached: false }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("weekly report error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
