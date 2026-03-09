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
    const { occasion, wardrobe_items } = await req.json();
    if (!occasion || !wardrobe_items?.length) {
      return new Response(
        JSON.stringify({ error: "Missing occasion or wardrobe items" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Build wardrobe description
    const wardrobeDesc = wardrobe_items.map((item: any, i: number) =>
      `${i + 1}. ${item.name} (${item.category}, color: ${item.color})${item.image_url ? " [has photo]" : ""}`
    ).join("\n");

    // Collect items that have photos for visual context
    const itemsWithPhotos = wardrobe_items.filter((item: any) => item.image_url);

    // Build the message content
    const textPrompt = `You are a fashion stylist. The user has these items in their wardrobe:

${wardrobeDesc}

Create the BEST outfit combination for a "${occasion}" occasion using ONLY items from their wardrobe. 

Rules:
- Pick specific items by name from the list above
- Explain WHY this combination works for the occasion
- Suggest how to style/accessorize with what they have
- If they're missing key pieces, mention what would complete the look
- Keep the response concise (3-5 sentences)

Format your response as:
**Outfit:** [list the specific items]
**Why it works:** [explanation]
**Styling tip:** [one actionable tip]`;

    // Step 1: Get text suggestion
    const textResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: textPrompt }],
      }),
    });

    if (!textResponse.ok) {
      const status = textResponse.status;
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
      throw new Error("Text generation failed");
    }

    const textData = await textResponse.json();
    const suggestion = textData.choices?.[0]?.message?.content || "";

    // Step 2: Generate outfit image based on the suggestion
    const imagePrompt = `Generate a flat-lay fashion photo showing this outfit combination laid out neatly on a clean surface:

${suggestion}

Style: Professional fashion flat-lay photography, clean background, items arranged aesthetically, good lighting, magazine-quality photo. Show the actual clothing items arranged together as a complete outfit.`;

    const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: imagePrompt }],
        modalities: ["image", "text"],
      }),
    });

    let imageUrl: string | null = null;

    if (imageResponse.ok) {
      const imageData = await imageResponse.json();
      const generatedImage = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (generatedImage) {
        // Upload to storage
        const base64Data = generatedImage.replace(/^data:image\/\w+;base64,/, "");
        const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
        const fileName = `wardrobe-outfits/${crypto.randomUUID()}.png`;

        const { error: uploadError } = await supabase.storage
          .from("outfit-images")
          .upload(fileName, imageBytes, { contentType: "image/png", upsert: false });

        if (uploadError) {
          console.error("Upload error:", uploadError);
          imageUrl = generatedImage; // fallback to base64
        } else {
          const { data: publicUrl } = supabase.storage.from("outfit-images").getPublicUrl(fileName);
          imageUrl = publicUrl.publicUrl;
        }
      }
    } else {
      console.error("Image gen failed:", imageResponse.status);
    }

    return new Response(
      JSON.stringify({ suggestion, image_url: imageUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("wardrobe-outfit error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
