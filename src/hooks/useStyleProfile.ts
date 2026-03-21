import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface StyleProfileData {
  body_shape?: string;
  body_description?: string;
  shoulder_width?: string;
  waist_proportion?: string;
  height_estimate?: string;
  skin_undertone?: string;
  skin_description?: string;
  seasonal_palette?: string;
  face_shape?: string;
  face_analysis?: Record<string, unknown>;
  best_colors?: unknown[];
  avoid_colors?: unknown[];
  best_styles?: string[];
  avoid_styles?: string[];
}

export const saveStyleProfile = async (userId: string, data: Partial<Record<keyof StyleProfileData, any>>) => {
  // Convert undefined values to null for clearing
  const cleanData: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    cleanData[key] = value === undefined ? null : value;
  }

  const { error } = await supabase
    .from("profiles")
    .update(cleanData as any)
    .eq("id", userId);

  if (error) {
    console.error("Save profile error:", error);
    toast.error("Failed to save to profile");
    return false;
  }
  toast.success("Saved to your style profile! ✨");
  return true;
};

export const fetchStyleProfile = async (userId: string): Promise<StyleProfileData | null> => {
  const { data, error } = await supabase
    .from("profiles")
    .select("body_shape, body_description, shoulder_width, waist_proportion, height_estimate, skin_undertone, skin_description, seasonal_palette, face_shape, face_analysis, best_colors, avoid_colors, best_styles, avoid_styles")
    .eq("id", userId)
    .single();

  if (error || !data) return null;
  return data as unknown as StyleProfileData;
};
