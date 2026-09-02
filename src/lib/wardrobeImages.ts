import { supabase } from "@/integrations/supabase/client";

const BUCKET = "wardrobe-photos";

/** Extracts the storage object path from a stored public or signed wardrobe URL. */
export const wardrobePathFromUrl = (url: string | null): string | null => {
  if (!url) return null;
  const match = url.match(new RegExp(`/${BUCKET}/(.+?)(\\?|$)`));
  return match ? decodeURIComponent(match[1]) : null;
};

/** The wardrobe bucket is private — turn a stored path/URL into a temporary signed URL. */
export const signWardrobeUrl = async (url: string | null): Promise<string | null> => {
  const path = wardrobePathFromUrl(url);
  if (!path) return url;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
};

export const signWardrobeUrls = async <T extends { image_url: string | null }>(items: T[]): Promise<T[]> =>
  Promise.all(items.map(async (item) => ({ ...item, image_url: await signWardrobeUrl(item.image_url) })));
