import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getStyleProfileTool from "./tools/get-style-profile";
import listWardrobeItemsTool from "./tools/list-wardrobe-items";
import addWardrobeItemTool from "./tools/add-wardrobe-item";
import deleteWardrobeItemTool from "./tools/delete-wardrobe-item";
import listOutfitRatingsTool from "./tools/list-outfit-ratings";
import listFavouriteOutfitsTool from "./tools/list-favourite-outfits";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "style-sync-ai",
  title: "Style Sync AI",
  version: "0.1.0",
  instructions:
    "Tools for Style Sync AI, a personal fashion styling app. Read the signed-in user's style profile (body shape, skin undertone, seasonal palette, best colors), browse and manage their wardrobe, and review saved outfit ratings and favourite outfits. Use the style profile before giving outfit advice.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    getStyleProfileTool,
    listWardrobeItemsTool,
    addWardrobeItemTool,
    deleteWardrobeItemTool,
    listOutfitRatingsTool,
    listFavouriteOutfitsTool,
  ],
});
