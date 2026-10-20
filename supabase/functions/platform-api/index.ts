import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key, x-public-key, x-store-id, x-shopper-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const sha256 = async (value: string) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

async function callAI(body: unknown) {
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("AI gateway error", res.status, text);
    if (res.status === 429) throw new Error("rate_limited");
    if (res.status === 402) throw new Error("ai_credits_exhausted");
    if (res.status === 401 || res.status === 403) throw new Error("ai_unauthorized");
    throw new Error(`ai_failed: ${res.status} ${text.slice(0, 300)}`);
  }
  return await res.json();
}

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
};

/** Vertex cannot crawl merchant/CDN URLs, so inline every image as a data URL. */
async function toDataUrl(src: string) {
  if (src.startsWith("data:")) return src;
  const res = await fetch(src, { headers: { "User-Agent": "Mozilla/5.0 FashionAI/1.0", Accept: "image/*" } });
  if (!res.ok) throw new Error("product_image_unreachable");
  const type = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  if (!type.startsWith("image/")) throw new Error("product_image_unreachable");
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > 12 * 1024 * 1024) throw new Error("product_image_too_large");
  return `data:${type};base64,${toBase64(bytes)}`;
}


/** Resolve the calling merchant from a secret API key, publishable widget key, or store id. */
async function resolveKey(req: Request, storeIdFallback?: string) {
  const secret = req.headers.get("x-api-key");
  const pub = req.headers.get("x-public-key");
  const storeId = req.headers.get("x-store-id") || storeIdFallback;
  let query = admin
    .from("api_keys")
    .select("id, merchant_id, store_id, revoked")
    .eq("revoked", false)
    .limit(1);
  if (secret) query = query.eq("key_hash", await sha256(secret));
  else if (pub) query = query.eq("public_key", pub);
  else if (storeId) query = query.eq("store_id", storeId);
  else return null;
  const { data } = await query.maybeSingle();
  if (!data || data.revoked) return null;
  admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id).then();
  return data as { id: string; merchant_id: string; store_id: string };
}


async function featureEnabled(storeId: string, featureId: string) {
  const { data } = await admin
    .from("merchant_features")
    .select("enabled, config")
    .eq("store_id", storeId)
    .eq("feature_id", featureId)
    .maybeSingle();
  return data?.enabled ? data : null;
}

/** Shopper identity comes from the platform session (never from the merchant site). */
async function resolveShopper(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const { data } = await admin.auth.getUser(auth.replace("Bearer ", ""));
  return data.user ?? null;
}

async function shopperPhoto(userId: string) {
  const { data: profile } = await admin
    .from("tryon_profiles")
    .select("id, photo_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (!profile?.photo_path) return null;
  const { data: file } = await admin.storage.from("tryon-photos").download(profile.photo_path);
  if (!file) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return { profileId: profile.id, dataUrl: `data:${file.type || "image/jpeg"};base64,${toBase64(bytes)}` };
}

/** Fast image model via the dedicated generations endpoint (Nano Banana 2). */
async function generateTryOn(personDataUrl: string, productImage: string, productName?: string) {
  const productDataUrl = await toDataUrl(productImage);
  const res = await fetch("https://ai.gateway.lovable.dev/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-3.1-flash-image",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Edit the first photo (the shopper) so they are wearing the garment shown in the second image${
                productName ? ` ("${productName}")` : ""
              }.
Keep the shopper's face, body shape, skin tone, pose, background and lighting EXACTLY the same.
Replace only the relevant clothing. Match the garment's exact colour, pattern, texture, cut and length.
The result must look like a real photograph.`,
            },
            { type: "image_url", image_url: { url: personDataUrl } },
            { type: "image_url", image_url: { url: productDataUrl } },
          ],
        },
      ],
      modalities: ["image", "text"],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("AI image error", res.status, text);
    if (res.status === 429) throw new Error("rate_limited");
    if (res.status === 402) throw new Error("ai_credits_exhausted");
    if (res.status === 401 || res.status === 403) throw new Error("ai_unauthorized");
    throw new Error(`ai_failed: ${res.status} ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("no_image");
  return `data:image/png;base64,${b64}`;
}

/** Persist a generated look as a real image file so history stays lightweight. */
async function storeResult(userId: string, dataUrl: string) {
  try {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) return dataUrl;
    const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
    const ext = match[1].split("/")[1].replace("jpeg", "jpg");
    const path = `${userId}/tryon-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await admin.storage
      .from("outfit-images")
      .upload(path, bytes, { contentType: match[1], upsert: true });
    if (error) return dataUrl;
    const { data } = admin.storage.from("outfit-images").getPublicUrl(path);
    return data.publicUrl || dataUrl;
  } catch (_e) {
    return dataUrl;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const action = url.pathname.split("/").filter(Boolean).pop();
    const body = await req.json().catch(() => ({}));

    const key = await resolveKey(req, typeof body.store_id === "string" ? body.store_id : undefined);
    if (!key) return json({ error: "Invalid or missing API key" }, 401);


    // Public config lookup for the widget bootstrap.
    if (action === "config") {
      const { data: features } = await admin
        .from("merchant_features")
        .select("feature_id, enabled, config, ai_features(name, credit_cost, status)")
        .eq("store_id", key.store_id)
        .eq("enabled", true);
      const { data: store } = await admin
        .from("stores")
        .select("id, name")
        .eq("id", key.store_id)
        .maybeSingle();
      return json({ store, features: features ?? [] });
    }

    // Merchant catalog for widget product pickers.
    if (action === "products") {
      const search = typeof body.search === "string" ? body.search.trim() : "";
      let q = admin
        .from("products")
        .select("id, title, image_url, product_url, price, currency, category")
        .eq("store_id", key.store_id)
        .eq("available", true)
        .not("image_url", "is", null)
        .order("updated_at", { ascending: false })
        .limit(60);
      if (search) q = q.ilike("title", `%${search}%`);
      const { data: products } = await q;
      return json({ products: products ?? [] });
    }

    /** ---- Shopper Try-On Profile (owned by the platform, never by the store) ---- */
    if (action === "profile" || action === "profile-photo" || action === "profile-delete") {
      const me = await resolveShopper(req);
      if (!me) return json({ error: "not_signed_in" }, 401);

      let { data: profile } = await admin
        .from("tryon_profiles")
        .select("id, photo_path")
        .eq("user_id", me.id)
        .maybeSingle();
      if (!profile) {
        const created = await admin
          .from("tryon_profiles")
          .insert({ user_id: me.id })
          .select("id, photo_path")
          .single();
        profile = created.data;
      }
      if (!profile) return json({ error: "profile_failed" }, 500);

      if (action === "profile-photo") {
        const image = typeof body.image === "string" ? body.image : "";
        const match = image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (!match) return json({ error: "invalid_image" }, 400);
        const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
        if (bytes.length > 8 * 1024 * 1024) return json({ error: "image_too_large" }, 413);
        const ext = match[1].split("/")[1].replace("jpeg", "jpg");
        const path = `${me.id}/body-${Date.now()}.${ext}`;
        const { error: upErr } = await admin.storage
          .from("tryon-photos")
          .upload(path, bytes, { contentType: match[1], upsert: true });
        if (upErr) return json({ error: "upload_failed" }, 500);
        if (profile.photo_path) await admin.storage.from("tryon-photos").remove([profile.photo_path]);
        await admin
          .from("tryon_profiles")
          .update({ photo_path: path, photo_updated_at: new Date().toISOString() })
          .eq("id", profile.id);
        profile.photo_path = path;
      }

      if (action === "profile-delete" && profile.photo_path) {
        await admin.storage.from("tryon-photos").remove([profile.photo_path]);
        await admin.from("tryon_profiles").update({ photo_path: null }).eq("id", profile.id);
        profile.photo_path = null;
      }

      let photoUrl: string | null = null;
      if (profile.photo_path) {
        const { data: signed } = await admin.storage
          .from("tryon-photos")
          .createSignedUrl(profile.photo_path, 3600);
        photoUrl = signed?.signedUrl ?? null;
      }
      return json({
        profile: { id: profile.id, has_photo: !!profile.photo_path, photo_url: photoUrl },
        email: me.email,
      });
    }

    /** ---- Try-on history (shopper owned, works across participating stores) ---- */
    if (action === "history" || action === "save-look" || action === "delete-look") {
      const me = await resolveShopper(req);
      if (!me) return json({ error: "not_signed_in" }, 401);

      if (action === "save-look") {
        if (!body.id) return json({ error: "id_required" }, 400);
        await admin
          .from("tryon_generations")
          .update({ saved: body.saved === false ? false : true })
          .eq("id", body.id)
          .eq("user_id", me.id);
      }

      if (action === "delete-look") {
        if (!body.id) return json({ error: "id_required" }, 400);
        await admin.from("tryon_generations").delete().eq("id", body.id).eq("user_id", me.id);
      }

      let q = admin
        .from("tryon_generations")
        .select("id, product_name, product_id, product_image_url, result_image_url, saved, created_at")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false })
        .limit(60);
      if (body.saved_only) q = q.eq("saved", true);
      const { data: items } = await q;
      return json({ items: items ?? [] });
    }

    const featureId = action === "battle" ? "outfit_battle" : "virtual_try_on";
    const enabled = await featureEnabled(key.store_id, featureId);
    if (!enabled) return json({ error: `Feature ${featureId} is not enabled for this store` }, 403);

    const shopper = await resolveShopper(req);
    if (!shopper) return json({ error: "Shopper is not signed in to a Try-On Profile" }, 401);

    const started = Date.now();

    if (action === "try-on") {
      const photo = await shopperPhoto(shopper.id);
      if (!photo) return json({ error: "no_tryon_photo" }, 428);
      if (!body.product_image) return json({ error: "product_image is required" }, 400);
      const generated = await generateTryOn(photo.dataUrl, body.product_image, body.product_name);
      const result = await storeResult(shopper.id, generated);

      const { error: spendError } = await admin.rpc("spend_credits", {
        _merchant_id: key.merchant_id,
        _store_id: key.store_id,
        _feature_id: featureId,
        _metadata: { product_name: body.product_name ?? null, latency_ms: Date.now() - started },
      });
      if (spendError) return json({ error: "insufficient_credits" }, 402);

      const { data: row } = await admin
        .from("tryon_generations")
        .insert({
          profile_id: photo.profileId,
          user_id: shopper.id,
          store_id: key.store_id,
          product_name: body.product_name ?? null,
          product_id: body.product_id ? String(body.product_id).slice(0, 200) : null,
          product_url: body.product_url ? String(body.product_url).slice(0, 2000) : null,
          product_image_url: body.product_image.slice(0, 2000),
          result_image_url: result,
        })
        .select("id")
        .maybeSingle();

      return json({ id: row?.id, image: result });
    }

    if (action === "battle") {
      const { product_a, product_b, occasion } = body;
      if (!product_a || !product_b) return json({ error: "product_a and product_b are required" }, 400);

      // Pre-rendered looks: the shopper picked two saved try-on results.
      // Judge those exact images — never regenerate or substitute the profile photo.
      const preA = typeof product_a.look_image === "string" ? product_a.look_image : null;
      const preB = typeof product_b.look_image === "string" ? product_b.look_image : null;

      let lookA: string;
      let lookB: string;

      if (preA || preB) {
        if (!preA || !preB) {
          return json({ error: "Both battle looks must be selected" }, 400);
        }
        const checkLook = async (url: string, label: string) => {
          if (url.startsWith("data:image/")) return url;
          if (!/^https?:\/\//i.test(url)) {
            throw new Error(`${label} image is not a valid reference`);
          }
          const res = await fetch(url, { method: "GET" });
          if (!res.ok) throw new Error(`${label} image is missing or no longer accessible`);
          const buf = await res.arrayBuffer();
          if (buf.byteLength === 0) throw new Error(`${label} image is empty`);
          const contentType = res.headers.get("content-type") || "image/png";
          const bytes = new Uint8Array(buf);
          let binary = "";
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
          }
          return `data:${contentType};base64,${btoa(binary)}`;
        };
        try {
          [lookA, lookB] = await Promise.all([
            checkLook(preA, "Look A"),
            checkLook(preB, "Look B"),
          ]);
        } catch (e) {
          return json({ error: e instanceof Error ? e.message : "Selected look images are not accessible" }, 400);
        }
      } else {
        // Product-page battle: render both products on the shopper's photo.
        const photo = await shopperPhoto(shopper.id);
        if (!photo) return json({ error: "no_tryon_photo" }, 428);
        if (!product_a.image || !product_b.image) {
          return json({ error: "product_a.image and product_b.image are required" }, 400);
        }
        [lookA, lookB] = await Promise.all([
          generateTryOn(photo.dataUrl, product_a.image, product_a.name),
          generateTryOn(photo.dataUrl, product_b.image, product_b.name),
        ]);
      }

      const judged = await callAI({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are a brutally honest fashion judge. The same person is wearing Outfit A and Outfit B.
${occasion ? `Occasion: ${occasion}. Judge suitability for this occasion.` : ""}
Judge fit, proportions, colour harmony with their complexion, style and overall suitability.
Use decimal scores out of 10 and avoid middle-of-the-road scoring. You MUST call suggest_winner.`,
              },
              { type: "image_url", image_url: { url: lookA } },
              { type: "image_url", image_url: { url: lookB } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_winner",
              description: "Declare the winner with scores and reasoning.",
              parameters: {
                type: "object",
                properties: {
                  winner: { type: "string", enum: ["A", "B"] },
                  scoreA: { type: "number" },
                  scoreB: { type: "number" },
                  reasoning: { type: "string" },
                },
                required: ["winner", "scoreA", "scoreB", "reasoning"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_winner" } },
      });

      const args = judged.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
      if (!args) throw new Error("no_verdict");
      const verdict = JSON.parse(args);

      const { error: spendError } = await admin.rpc("spend_credits", {
        _merchant_id: key.merchant_id,
        _store_id: key.store_id,
        _feature_id: featureId,
        _metadata: { occasion: occasion ?? null, latency_ms: Date.now() - started },
      });
      if (spendError) return json({ error: "insufficient_credits" }, 402);

      // Store/return the shopper-facing image references (original URLs for
      // pre-rendered looks), not the base64 copies sent to the AI judge.
      const displayA = preA ?? lookA;
      const displayB = preB ?? lookB;

      await admin.from("outfit_battles").insert({
        user_id: shopper.id,
        store_id: key.store_id,
        occasion: occasion ?? null,
        image_a: displayA,
        image_b: displayB,
        winner: verdict.winner,
        score_a: verdict.scoreA,
        score_b: verdict.scoreB,
        reasoning: verdict.reasoning,
      });

      return json({ ...verdict, lookA: displayA, lookB: displayB });
    }

    return json({ error: "Unknown endpoint" }, 404);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown_error";
    console.error("platform-api error:", message);
    const status = message === "rate_limited" ? 429 : message === "ai_credits_exhausted" ? 402 : 500;
    return json({ error: message }, status);
  }
});
