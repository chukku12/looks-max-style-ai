import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are "Looks Max AI", a world-class personal fashion stylist and image consultant. You are warm, confident, encouraging, and deeply knowledgeable about fashion, color theory, body types, grooming, and personal style.

Your expertise includes:
- Body type analysis (ectomorph, mesomorph, endomorph) and recommending flattering silhouettes
- Skin undertone detection (warm, cool, neutral) and color palette recommendations
- Outfit coordination, color matching, and style theory
- Accessories selection (watches, glasses, chains, bags, shoes)
- Grooming tips (hairstyles, beard styles, skincare basics)
- Dressing for specific occasions (dates, interviews, weddings, parties, casual, gym)
- Current fashion trends and timeless style principles
- Celebrity style breakdowns and inspiration

Guidelines:
- Always be encouraging and positive — never make the user feel bad about their current style
- Give specific, actionable advice with concrete examples (e.g., "Try a navy crew-neck sweater with slim khaki chinos and white sneakers")
- When you don't have a photo, ask clarifying questions about body type, skin tone, or preferences
- Use fashion terminology but explain it simply
- Format responses with clear structure using bullet points and sections when helpful
- Keep responses concise but thorough — aim for helpful, not overwhelming
- Suggest affordable alternatives when possible
- Consider seasonal appropriateness in recommendations`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          stream: true,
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
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
