import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const { occasion, image } = await req.json();
    if (!occasion || !image) {
      return new Response(
        JSON.stringify({ error: "Missing occasion or image" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get auth user for storage
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Step 1: Analyze the photo with text model to get description
    const analyzeResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
                text: `You are an expert fashion stylist. Carefully analyze this person's photo and determine:
1. Their approximate age range (teen, 20s, 30s, 40s, 50s+)
2. Their body type (slim, athletic, average, curvy, plus-size) and proportions (shoulder width, waist, height)
3. Their skin tone and undertone (warm, cool, neutral)
4. Their hair color and style
5. Their current personal style vibe (casual, streetwear, classic, trendy, minimalist, etc.)

Based on ALL of the above, suggest a perfect ${occasion} outfit that:
- Is age-appropriate and matches their lifestyle
- Flatters their specific body type and proportions
- Complements their skin tone with the right colors
- Fits their existing style while elevating it
- Includes specific garment types, colors, fabrics, and brands/styles

Be very specific. For example: "A fitted navy blazer in cotton-blend fabric over a cream crew-neck tee, paired with slim-fit dark wash jeans and white leather sneakers" rather than vague suggestions.

Keep it to 2-3 sentences for body/style description and 3-4 sentences for the detailed outfit suggestion.`,
              },
              {
                type: "image_url",
                image_url: { url: image },
              },
            ],
          },
        ],
      }),
    });

    if (!analyzeResponse.ok) {
      const status = analyzeResponse.status;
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
      throw new Error("Analysis failed");
    }

    const analyzeData = await analyzeResponse.json();
    const description = analyzeData.choices?.[0]?.message?.content || "";

    // Step 2: Generate outfit ON the person using image editing
    const imagePrompt = `Edit this person's photo to show them wearing the exact outfit described below. 
Based on this personalized analysis: ${description}. 
Change ONLY their clothing to match the suggested outfit perfectly. Keep the person's face, body shape, skin tone, pose, and background exactly the same. 
The outfit must fit their specific body type naturally — proper proportions for their frame, correct draping for their build. 
The clothing should look photorealistic, as if they are actually wearing it in a real photograph.
Make sure colors complement their skin tone as described in the analysis.`;

    const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: imagePrompt },
            { type: "image_url", image_url: { url: image } },
          ],
        }],
        modalities: ["image", "text"],
      }),
    });

    if (!imageResponse.ok) {
      const status = imageResponse.status;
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
      const t = await imageResponse.text();
      console.error("Image gen error:", status, t);
      throw new Error("Image generation failed");
    }

    const imageData = await imageResponse.json();
    const generatedImageUrl = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    const imageDescription = imageData.choices?.[0]?.message?.content || "";

    if (!generatedImageUrl) {
      return new Response(
        JSON.stringify({ error: "Failed to generate outfit image. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 3: Upload generated image to storage
    const base64Data = generatedImageUrl.replace(/^data:image\/\w+;base64,/, "");
    const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
    const fileName = `generated/${crypto.randomUUID()}.png`;

    const { error: uploadError } = await supabase.storage
      .from("outfit-images")
      .upload(fileName, imageBytes, { contentType: "image/png", upsert: false });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      // Return the base64 image directly as fallback
      return new Response(
        JSON.stringify({
          image_url: generatedImageUrl,
          description: description,
          outfit_details: imageDescription,
          stored: false,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: publicUrl } = supabase.storage.from("outfit-images").getPublicUrl(fileName);

    return new Response(
      JSON.stringify({
        image_url: publicUrl.publicUrl,
        description: description,
        outfit_details: imageDescription,
        stored: true,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-outfit error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
