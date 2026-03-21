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
    const { occasion, style_vibe, wardrobe_items, user_photo } = await req.json();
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

    // Try to get user's saved style profile
    let profileContext = "";
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
      const { data: { user } } = await anonClient.auth.getUser(token);
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("body_shape, body_description, shoulder_width, waist_proportion, height_estimate, skin_undertone, skin_description, seasonal_palette, face_shape, face_analysis, best_colors, avoid_colors, best_styles, avoid_styles, gender, age_range, style_preference")
          .eq("id", user.id)
          .single();
        
        if (profile) {
          const parts: string[] = [];
          if (profile.gender) parts.push(`Gender: ${profile.gender}.`);
          if (profile.age_range) parts.push(`Age range: ${profile.age_range}. ${profile.age_range === "teens" || profile.age_range === "18-24" ? "IMPORTANT: Suggest TRENDY, MODERN, GEN-Z fashion — streetwear, oversized fits, chunky sneakers, layered looks. NO old-fashioned or corporate styles." : profile.age_range === "25-30" ? "Suggest modern, trendy-casual styles with elevated basics." : ""}`);
          if (profile.style_preference) parts.push(`Preferred styles: ${(profile.style_preference as string[]).join(", ")}. ALWAYS match outfit suggestions to these style preferences.`);
          if (profile.body_shape) parts.push(`Body shape: ${profile.body_shape} (${profile.body_description || ""}). Shoulders: ${profile.shoulder_width || "unknown"}, Waist: ${profile.waist_proportion || "unknown"}, Height: ${profile.height_estimate || "unknown"}.`);
          if (profile.skin_undertone) parts.push(`Skin undertone: ${profile.skin_undertone}. ${profile.skin_description || ""}`);
          if (profile.seasonal_palette) parts.push(`Seasonal palette: ${profile.seasonal_palette}.`);
          if (profile.face_shape) parts.push(`Face shape: ${profile.face_shape}.`);
          if (profile.face_analysis) {
            const fa = profile.face_analysis as any;
            if (fa.facialFeatures) parts.push(`Facial features: ${JSON.stringify(fa.facialFeatures)}.`);
            if (fa.bestHairstyles) parts.push(`Recommended hairstyles: ${fa.bestHairstyles.map((s: any) => typeof s === "string" ? s : s.name).join(", ")}.`);
          }
          if (profile.best_colors) parts.push(`Best colors: ${JSON.stringify(profile.best_colors)}.`);
          if (profile.avoid_colors) parts.push(`Colors to avoid: ${JSON.stringify(profile.avoid_colors)}.`);
          if (profile.best_styles) parts.push(`Best styles: ${(profile.best_styles as string[]).join(", ")}.`);
          if (profile.avoid_styles) parts.push(`Styles to avoid: ${(profile.avoid_styles as string[]).join(", ")}.`);
          if (parts.length > 0) {
            profileContext = `\n\nIMPORTANT - User's saved style profile (use this for personalization):\n${parts.join("\n")}`;
          }
        }
      }
    }

    // Build wardrobe description
    const wardrobeDesc = wardrobe_items.map((item: any, i: number) =>
      `${i + 1}. ${item.name} (${item.category}, color: ${item.color})${item.image_url ? " [has photo]" : ""}`
    ).join("\n");

    // Get current month for seasonal context
    const month = new Date().getMonth();
    const season = month >= 2 && month <= 4 ? "Spring" : month >= 5 && month <= 7 ? "Summer" : month >= 8 && month <= 10 ? "Autumn/Fall" : "Winter";

    // Build the prompt — personalized if user photo is provided
    let textPrompt: string;

    if (user_photo) {
      textPrompt = `You are an expert fashion stylist. First, carefully analyze this person's photo to determine:
1. Their skin tone and undertone (warm, cool, neutral)
2. Their body type and proportions (slim, athletic, average, curvy, plus-size)
3. Their approximate age range
4. Their hair color and overall vibe
${profileContext}

Current season: ${season}

The user has these items in their wardrobe:

${wardrobeDesc}

Create the BEST outfit combination for a "${occasion}" occasion using ONLY items from their wardrobe.

Rules:
- Pick specific items by name from the list above
- Choose colors that COMPLEMENT their skin tone and undertone
- Select cuts and styles that FLATTER their body type
- Consider the current ${season} season for comfort and appropriateness
- If a saved style profile is available, PRIORITIZE those preferences (best colors, best styles, avoid certain styles/colors)
- Explain WHY this combination works for THEM specifically (skin tone, body type, season)
- If they're missing key pieces, mention what would complete the look
- Keep the response concise (4-6 sentences)

Format your response as:
**Your Analysis:** [1 sentence about their skin tone & body type]
**Outfit:** [list the specific items by name]
**Why it works for you:** [personalized explanation referencing their features]
**Styling tip:** [one actionable tip based on their body type/skin tone]`;
    } else {
      textPrompt = `You are a fashion stylist. The user has these items in their wardrobe:

${wardrobeDesc}
${profileContext}

Current season: ${season}

Create the BEST outfit combination for a "${occasion}" occasion using ONLY items from their wardrobe.

Rules:
- Pick specific items by name from the list above
- Consider the current ${season} season
- If a saved style profile is available, PRIORITIZE those preferences (best colors, body type, styles to use/avoid)
- Explain WHY this combination works for the occasion
- Suggest how to style/accessorize with what they have
- If they're missing key pieces, mention what would complete the look
- Keep the response concise (3-5 sentences)

Format your response as:
**Outfit:** [list the specific items]
**Why it works:** [explanation]
**Styling tip:** [one actionable tip]`;
    }

    // Build message content (with optional image)
    const messageContent: any[] = [{ type: "text", text: textPrompt }];
    if (user_photo) {
      messageContent.push({ type: "image_url", image_url: { url: user_photo } });
    }

    // Step 1: Get text suggestion
    const textResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: messageContent }],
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
