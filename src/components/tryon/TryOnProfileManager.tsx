import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Camera, ImageIcon, Loader2, Trash2, ShieldCheck } from "lucide-react";

export interface TryOnProfile {
  id: string;
  photo_path: string | null;
}

/** Shopper-owned Try-On Profile: one full-body photo, stored once on the platform. */
export const useTryOnProfile = (userId?: string) => {
  const [profile, setProfile] = useState<TryOnProfile | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    let { data } = await supabase
      .from("tryon_profiles")
      .select("id, photo_path")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) {
      const created = await supabase
        .from("tryon_profiles")
        .insert({ user_id: userId })
        .select("id, photo_path")
        .single();
      data = created.data;
    }
    setProfile(data as TryOnProfile);
    if (data?.photo_path) {
      const { data: signed } = await supabase.storage
        .from("tryon-photos")
        .createSignedUrl(data.photo_path, 3600);
      setPhotoUrl(signed?.signedUrl ?? null);
    } else {
      setPhotoUrl(null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { profile, photoUrl, loading, reload: load };
};

const TryOnProfileManager = ({ userId, compact }: { userId: string; compact?: boolean }) => {
  const { profile, photoUrl, loading, reload } = useTryOnProfile(userId);
  const [busy, setBusy] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    if (!profile) return;
    const isImage =
      file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(file.name);
    if (!isImage) {
      toast.error("That file can't be used as your photo — please pick an image (JPG, PNG, etc.).");
      return;
    }
    setBusy(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${userId}/body-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("tryon-photos").upload(path, file, { upsert: true });
    if (error) {
      toast.error("Upload failed");
      setBusy(false);
      return;
    }
    if (profile.photo_path) await supabase.storage.from("tryon-photos").remove([profile.photo_path]);
    await supabase
      .from("tryon_profiles")
      .update({ photo_path: path, photo_updated_at: new Date().toISOString() })
      .eq("id", profile.id);
    await reload();
    setBusy(false);
    toast.success("Try-On photo saved");
  };

  const removePhoto = async () => {
    if (!profile?.photo_path) return;
    setBusy(true);
    await supabase.storage.from("tryon-photos").remove([profile.photo_path]);
    await supabase.from("tryon_profiles").update({ photo_path: null }).eq("id", profile.id);
    await reload();
    setBusy(false);
    toast.success("Photo deleted");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className={compact ? "space-y-4 p-4" : "space-y-4 p-6"}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-primary" /> Stored securely on the platform — never on the store's servers.
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="flex h-52 w-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary/40">
          {photoUrl ? (
            <img src={photoUrl} alt="Your saved full-body try-on photo" className="h-full w-full object-cover" />
          ) : (
            <span className="px-3 text-center text-xs text-muted-foreground">No full-body photo yet</span>
          )}
        </div>
        <div className="w-full space-y-2">
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <Button className="w-full" onClick={() => cameraRef.current?.click()} disabled={busy}>
            <Camera className="mr-2 h-4 w-4" /> Camera
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => galleryRef.current?.click()} disabled={busy}>
            <ImageIcon className="mr-2 h-4 w-4" /> {photoUrl ? "Replace photo" : "Gallery"}
          </Button>
          {photoUrl && (
            <Button variant="ghost" className="w-full text-destructive" onClick={removePhoto} disabled={busy}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete photo
            </Button>
          )}
          <p className="text-[11px] text-muted-foreground">
            Use one clear, well-lit, full-body photo. You only upload it once — it works across every product and
            participating store.
          </p>
        </div>
      </div>
    </Card>
  );
};

export default TryOnProfileManager;
