import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { top, bottom, shoes, skinUndertone, seasonalPalette, estimatedAge, styleVibe } = await req.json();

    if (!top || !bottom) {
      return new Response(
        JSON.stringify({ error: "Missing outfit details" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const ageContext = estimatedAge
      ? `This outfit is for someone in their ${estimatedAge}. ${estimatedAge === "teens" || estimatedAge === "20s" ? "Make it look TRENDY, MODERN, and FASHIONABLE — like something from a Gen-Z fashion influencer's Instagram. Think streetwear, oversized fits, modern aesthetics." : estimatedAge === "30s" ? "Make it look modern and smart-casual with elevated basics." : "Make it look refined and sophisticated with modern touches."}`
      : "";

    const prompt = `Generate a clean, professional fashion flat-lay or mannequin photo showing this outfit combination:
- Top: ${top}
- Bottom: ${bottom}
- Shoes: ${shoes || "matching shoes"}

Style context: This outfit is recommended for someone with a ${skinUndertone || "neutral"} skin undertone and ${seasonalPalette || "versatile"} seasonal palette.
${ageContext}
${styleVibe ? `Style vibe: ${styleVibe}` : ""}

Show the items arranged neatly as a styled outfit layout on a clean, minimal background. Make it look like a modern fashion magazine outfit suggestion. Photorealistic, well-lit, high quality.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      }),
    });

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
      console.error("Image gen error:", response.status, errorText);
      throw new Error("Image generation failed");
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      return new Response(
        JSON.stringify({ error: "Failed to generate outfit image. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ image_url: imageUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("visualize-combo error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
