import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ANALYSIS_PROMPTS: Record<string, string> = {
  body: `You are an expert body type analyst and fashion consultant. Analyze the person's body in this photo and provide a detailed assessment.

Return your response in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON):
{
  "bodyShape": "ectomorph | mesomorph | endomorph | combination",
  "bodyShapeDescription": "Brief description of their body proportions",
  "shoulderWidth": "narrow | average | broad",
  "waistProportion": "slim | average | wide",
  "heightEstimate": "petite | average | tall",
  "bestStyles": ["style1", "style2", "style3", "style4", "style5"],
  "avoidStyles": ["style1", "style2", "style3"],
  "idealFit": "Description of ideal clothing fit for this body type",
  "outfitShapes": ["shape1", "shape2", "shape3"],
  "tips": ["tip1", "tip2", "tip3"]
}

Be encouraging, specific, and actionable. Focus on what flatters them.`,

  skin: `You are an expert color analyst and fashion consultant. Analyze the person's skin tone in this photo and determine their best color palette.

IMPORTANT: Also estimate the person's approximate age range from their appearance (teens, 20s, 30s, 40s, 50s+). This is CRITICAL for outfit suggestions.

Return your response in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON).
IMPORTANT: All color arrays must contain objects with "name" (descriptive color name) and "hex" (valid hex color code) properties.

{
  "skinUndertone": "warm | cool | neutral",
  "undertoneDescription": "Brief explanation of how you determined the undertone",
  "estimatedAge": "teens | 20s | 30s | 40s | 50s+",
  "styleVibe": "trendy | streetwear | classic | minimalist | bohemian | edgy",
  "bestColors": [{"name": "Dusty Rose", "hex": "#DCAE96"}, {"name": "Emerald Green", "hex": "#50C878"}],
  "avoidColors": [{"name": "Neon Yellow", "hex": "#CFFF04"}],
  "bestShirtColors": [{"name": "Ivory", "hex": "#FFFFF0"}, {"name": "Soft Blue", "hex": "#7EB6D0"}],
  "bestPantsColors": [{"name": "Charcoal", "hex": "#36454F"}, {"name": "Navy", "hex": "#000080"}],
  "bestAccentColors": [{"name": "Gold", "hex": "#FFD700"}, {"name": "Burgundy", "hex": "#800020"}],
  "seasonalPalette": "spring | summer | autumn | winter",
  "outfitCombinations": [
    {"top": "specific trendy item with color", "bottom": "specific trendy item with color", "shoes": "specific trendy item with color"},
    {"top": "specific trendy item with color", "bottom": "specific trendy item with color", "shoes": "specific trendy item with color"},
    {"top": "specific trendy item with color", "bottom": "specific trendy item with color", "shoes": "specific trendy item with color"}
  ],
  "tips": ["tip1", "tip2", "tip3"]
}

CRITICAL OUTFIT RULES based on estimated age:
- For teens/20s: Suggest TRENDY, FASHIONABLE, MODERN outfits. Think: oversized fits, cargo pants, cropped tops, streetwear brands, chunky sneakers, layered looks, baggy jeans, graphic tees, hoodies, Jordan/Nike/New Balance sneakers, Y2K styles, clean minimalist fits. NO old-fashioned or formal corporate looks.
- For 30s: Suggest smart-casual, elevated basics, modern tailoring. Mix trendy with classic.
- For 40s+: Suggest refined, timeless pieces with modern touches. Sophisticated but not outdated.

The outfit combinations MUST be specific (e.g., "White oversized graphic tee" not just "white top", "Baggy light-wash cargo jeans" not just "jeans", "Nike Air Force 1 white" not just "white sneakers").

Provide 6 bestColors, 3 avoidColors, 4 each for shirts/pants, 3 for accents. Be specific with color names (e.g., "dusty rose" not just "pink"). Always include accurate hex codes.`,

  outfit: `You are a brutally honest, world-class fashion critic and stylist. Analyze the outfit in this photo with ZERO bias. DO NOT default to safe middle scores.

SCORING RULES (CRITICAL — follow these exactly):
- Use the FULL 1-10 scale. Most outfits should NOT score 7-8. Be honest.
- A truly bad outfit (clashing colors, terrible fit, outdated) should score 2-4.
- An average, unremarkable outfit should score 5-6.
- A good, well-put-together outfit scores 7-8.
- Only exceptional, fashion-forward, perfectly executed outfits deserve 9-10.
- Each sub-score (fit, color, style) MUST be scored INDEPENDENTLY. They should NOT all be the same number.
- The overallScore should be a weighted average, NOT just a copy of other scores.
- Use decimal precision (e.g., 6.2, 4.8, 8.3) — never round to .0 or .5 only.

Return your response in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON):
{
  "overallScore": <number 1-10>,
  "fitScore": <number 1-10>,
  "colorScore": <number 1-10>,
  "styleScore": <number 1-10>,
  "summary": "One sentence overall impression — be specific about what you see",
  "strengths": ["strength1", "strength2", "strength3"],
  "improvements": ["improvement1", "improvement2", "improvement3"],
  "colorMatchFeedback": "Specific feedback on color coordination — mention actual colors you see",
  "fitFeedback": "Specific feedback on how each garment fits — mention loose/tight/baggy areas",
  "styleFeedback": "Specific feedback on style cohesion — mention the aesthetic and whether pieces work together",
  "suggestedSwaps": [
    {"current": "exact item they're wearing", "suggested": "specific better alternative with brand/style", "reason": "why this swap improves the look"},
    {"current": "exact item they're wearing", "suggested": "specific better alternative with brand/style", "reason": "why this swap improves the look"}
  ],
  "tips": ["tip1", "tip2", "tip3"]
}

Be encouraging but HONEST. A mediocre outfit should get mediocre scores. Reference specific items, colors, and fits you actually see in the photo. Generic feedback is unacceptable.`,

  face: `You are an expert face shape analyst and grooming consultant. Analyze the face shape in this photo and provide personalized recommendations.

Return your response in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON):
{
  "faceShape": "oval | round | square | heart | oblong | diamond | triangle",
  "faceShapeDescription": "Brief description of their face proportions",
  "bestHairstyles": ["style1", "style2", "style3", "style4"],
  "avoidHairstyles": ["style1", "style2"],
  "bestGlassesShapes": ["shape1", "shape2", "shape3"],
  "bestBeardStyles": ["style1", "style2", "style3"],
  "bestAccessories": ["accessory1", "accessory2", "accessory3"],
  "groomingTips": ["tip1", "tip2", "tip3"],
  "tips": ["tip1", "tip2", "tip3"]
}

Be encouraging and specific. If the person appears to be female, skip beard styles and focus on jewelry and hairstyles instead.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { image, analysisType } = await req.json();

    if (!image || !analysisType) {
      return new Response(
        JSON.stringify({ error: "Missing image or analysisType" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const prompt = ANALYSIS_PROMPTS[analysisType];
    if (!prompt) {
      return new Response(
        JSON.stringify({ error: "Invalid analysis type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Extract base64 data and mime type
    const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!match) {
      return new Response(
        JSON.stringify({ error: "Invalid image format. Please upload a valid image." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: { url: `data:${mimeType};base64,${base64Data}` },
                },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI usage limit reached. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI analysis failed. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ error: "No analysis result returned." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse the JSON from the AI response (strip code blocks if present)
    let parsed;
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse AI JSON:", content);
      return new Response(
        JSON.stringify({ error: "Failed to parse analysis. Please try again.", raw: content }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ result: parsed, analysisType }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analyze error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
