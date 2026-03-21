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
    const { image, top, bottom, shoes, skinUndertone, seasonalPalette, estimatedAge, styleVibe } = await req.json();

    if (!image) {
      return new Response(
        JSON.stringify({ error: "Missing user image" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const ageContext = estimatedAge
      ? `The person is in their ${estimatedAge}. ${estimatedAge === "teens" || estimatedAge === "20s" ? "The outfit MUST look trendy, modern, and fashionable — like Gen-Z streetwear or clean modern style. NOT old-fashioned or corporate." : estimatedAge === "30s" ? "The outfit should look smart-casual and modern." : "The outfit should look refined and sophisticated."}`
      : "";

    const prompt = `Edit this person's photo to show them wearing the following outfit:
- Top: ${top}
- Bottom: ${bottom}
- Shoes: ${shoes || "matching shoes"}

Style context: This outfit suits a ${skinUndertone || "neutral"} skin undertone with a ${seasonalPalette || "versatile"} seasonal palette.
${ageContext}
${styleVibe ? `Style vibe: ${styleVibe}. Make sure the clothing matches this aesthetic.` : ""}

IMPORTANT RULES:
- Keep the person's face, skin tone, body shape, and identity EXACTLY the same.
- Only change their clothing to match the described outfit.
- Make the clothing look photorealistic, properly fitted to their body, and AGE-APPROPRIATE.
- Maintain the same pose, background, and lighting.
- The result should look like a real photograph, not AI-generated.`;

    const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!match) {
      return new Response(
        JSON.stringify({ error: "Invalid image format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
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
          JSON.stringify({ error: "AI usage limit reached." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Try-on generation failed. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const generatedImage = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!generatedImage) {
      console.error("No image in response:", JSON.stringify(data).slice(0, 500));
      return new Response(
        JSON.stringify({ error: "No image was generated. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ image: generatedImage }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("outfit-tryon error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
