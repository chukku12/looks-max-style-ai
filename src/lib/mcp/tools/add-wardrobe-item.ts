import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "add_wardrobe_item",
  title: "Add wardrobe item",
  description: "Add a clothing item to the signed-in user's wardrobe.",
  inputSchema: {
    name: z.string().trim().min(1).max(120).describe("Item name, e.g. 'Navy crew-neck sweater'."),
    category: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .describe("Category, e.g. top, bottom, shoes, outerwear, accessory."),
    color: z.string().trim().min(1).max(40).describe("Main color of the item."),
    image_url: z.string().url().optional().describe("Optional image URL for the item."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async ({ name, category, color, image_url }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("wardrobe_items")
      .insert({ user_id: ctx.getUserId(), name, category, color, image_url: image_url ?? null })
      .select("id, name, category, color, image_url, created_at")
      .single();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Added "${data.name}" to the wardrobe.` }],
      structuredContent: { item: data },
    };
  },
});
