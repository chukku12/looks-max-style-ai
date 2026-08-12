import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_style_profile",
  title: "Get style profile",
  description:
    "Get the signed-in user's style profile: body shape, skin undertone, seasonal palette, face shape, best/avoid colors and styles, and preferences.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "display_name, age_range, gender, style_preference, body_shape, body_description, shoulder_width, waist_proportion, height_estimate, skin_undertone, skin_description, seasonal_palette, face_shape, best_colors, avoid_colors, best_styles, avoid_styles"
      )
      .eq("id", ctx.getUserId())
      .maybeSingle();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) {
      return { content: [{ type: "text", text: "No style profile found yet." }] };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { profile: data },
    };
  },
});
