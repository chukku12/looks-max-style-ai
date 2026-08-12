import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_outfit_ratings",
  title: "List outfit ratings",
  description:
    "List the signed-in user's saved outfit ratings with fit, color, style and overall scores plus summary and tips.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).optional().describe("Max ratings to return (default 10)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("outfit_ratings")
      .select(
        "id, overall_score, fit_score, color_score, style_score, summary, strengths, improvements, tips, image_url, created_at"
      )
      .eq("user_id", ctx.getUserId())
      .order("created_at", { ascending: false })
      .limit(limit ?? 10);

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { ratings: data ?? [] },
    };
  },
});
