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
    const { imageA, imageB } = await req.json();
    if (!imageA || !imageB) {
      return new Response(
        JSON.stringify({ error: "Upload both outfit images" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
              {
                type: "text",
                text: `You are a fashion expert judge. Compare these two outfits (Outfit A and Outfit B) and decide which one is better.

Evaluate based on:
- Style & aesthetics
- Color coordination
- Fit & silhouette
- Overall impression
- Versatility

You MUST respond using the suggest_winner tool.`,
              },
              { type: "image_url", image_url: { url: imageA } },
              { type: "image_url", image_url: { url: imageB } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_winner",
              description: "Declare the winner of the outfit battle with scores and reasoning.",
              parameters: {
                type: "object",
                properties: {
                  winner: { type: "string", enum: ["A", "B"], description: "The winning outfit" },
                  scoreA: { type: "number", description: "Score for Outfit A out of 10" },
                  scoreB: { type: "number", description: "Score for Outfit B out of 10" },
                  reasoning: { type: "string", description: "2-4 sentence explanation of why the winner is better, mentioning specific strengths and weaknesses of each outfit" },
                },
                required: ["winner", "scoreA", "scoreB", "reasoning"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_winner" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", status, t);
      throw new Error("AI comparison failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      throw new Error("No structured response from AI");
    }

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("outfit-battle error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
