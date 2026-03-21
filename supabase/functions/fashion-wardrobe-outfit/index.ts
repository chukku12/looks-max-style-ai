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

    const styleDesc = style_vibe ? `Style vibe requested: "${style_vibe}". ` : "";

    // Build the prompt — personalized if user photo is provided
    let textPrompt: string;

    const strictRules = `
CRITICAL RULES — YOU MUST FOLLOW THESE EXACTLY:
1. You can ONLY pick items from the numbered list above. Do NOT invent, imagine, or suggest ANY clothing item that is not in this list.
2. Refer to each item by its EXACT name as listed (e.g. "3. Black Slim Jeans").
3. If the wardrobe is missing a category (e.g. no shoes), say "You're missing shoes — consider adding [type] to complete this look" but do NOT pretend an item exists.
4. NEVER say "a white t-shirt" or "dark jeans" generically — always use the exact item name and number from the list.
5. ${styleDesc}Match the "${style_vibe || "trendy"}" aesthetic when choosing which items to combine.
6. Consider the current ${season} season for comfort and appropriateness.`;

    if (user_photo) {
      textPrompt = `You are an expert fashion stylist. First, carefully analyze this person's photo to determine:
1. Their skin tone and undertone (warm, cool, neutral)
2. Their body type and proportions
3. Their approximate age range
4. Their hair color and overall vibe
${profileContext}

Current season: ${season}

The user has EXACTLY these items in their wardrobe (and NOTHING else):

${wardrobeDesc}

Create the BEST outfit combination for a "${occasion}" occasion.
${strictRules}

Additional rules:
- Choose colors that COMPLEMENT their skin tone and undertone
- Select cuts and styles that FLATTER their body type
- If a saved style profile is available, PRIORITIZE those preferences
- Explain WHY this combination works for THEM specifically
- Keep the response concise (4-6 sentences)

Format your response as:
**Your Analysis:** [1 sentence about their skin tone & body type]
**Outfit:** [list the EXACT item names with numbers from the wardrobe list]
**Why it works for you:** [personalized explanation]
**Styling tip:** [one actionable tip]
**Missing pieces:** [if any key category is missing, suggest what to add — otherwise skip this]`;
    } else {
      textPrompt = `You are a fashion stylist.

The user has EXACTLY these items in their wardrobe (and NOTHING else):

${wardrobeDesc}
${profileContext}

Current season: ${season}

Create the BEST outfit combination for a "${occasion}" occasion.
${strictRules}

Additional rules:
- If a saved style profile is available, PRIORITIZE those preferences
- Explain WHY this combination works for the occasion
- Suggest how to style/accessorize with what they have
- Keep the response concise (3-5 sentences)

Format your response as:
**Outfit:** [list the EXACT item names with numbers from the wardrobe list]
**Why it works:** [explanation]
**Styling tip:** [one actionable tip]
**Missing pieces:** [if any key category is missing, suggest what to add — otherwise skip this]`;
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
    const imagePrompt = `Generate a flat-lay fashion photo showing EXACTLY these clothing items laid out neatly on a clean surface. The items must match the descriptions precisely — same colors, same styles, same types as described:

${suggestion}

Style: Professional fashion flat-lay photography, clean minimal background, items arranged aesthetically, good lighting, magazine-quality photo. Show ONLY the items mentioned, no extra items. ${style_vibe ? `Aesthetic vibe: ${style_vibe}.` : ""}`;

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
