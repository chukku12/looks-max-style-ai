import { useState, useRef } from "react";
import { X, Loader2, Camera, Image as ImageIcon, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import type { WardrobeItem } from "@/pages/Wardrobe";
import { signWardrobeUrl } from "@/lib/wardrobeImages";


const categories = ["Tops", "Bottoms", "Outerwear", "Dresses", "Shoes", "Bags", "Accessories"];

interface Props {
  onClose: () => void;
  onItemAdded: (item: WardrobeItem) => void;
}

const WardrobeAddModal = ({ onClose, onItemAdded }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Tops");
  const [newColor, setNewColor] = useState("#888888");
  const [colorName, setColorName] = useState("");
  const [detectingColor, setDetectingColor] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const detectClothingInfo = async (base64Image: string) => {
    setDetectingColor(true);
    try {
      const { data, error } = await supabase.functions.invoke("fashion-detect-color", {
        body: { image: base64Image },
      });
      if (error) throw error;
      if (data?.color) {
        setNewColor(data.color);
        setColorName(data.colorName || "");
      }
      if (data?.itemName) {
        setNewName(data.itemName);
      }
      if (data?.category && categories.includes(data.category)) {
        setNewCategory(data.category);
      }
    } catch (e) {
      console.error("Detection failed:", e);
    } finally {
      setDetectingColor(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setPhotoPreview(base64);
      detectClothingInfo(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!newName.trim()) { toast.error("Enter a name"); return; }

    setSaving(true);
    let imageUrl: string | null = null;

    if (photoFile) {
      const ext = photoFile.name.split(".").pop() || "jpg";
      const fileName = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("wardrobe-photos")
        .upload(fileName, photoFile, { contentType: photoFile.type });

      if (uploadError) {
        console.error("Upload error:", uploadError);
        toast.error("Failed to upload photo");
        setSaving(false);
        return;
      }

      const { data: publicUrl } = supabase.storage
        .from("wardrobe-photos")
        .getPublicUrl(fileName);
      imageUrl = publicUrl.publicUrl;
    }

    const { data, error } = await supabase
      .from("wardrobe_items")
      .insert({
        user_id: user.id,
        name: newName.trim(),
        category: newCategory,
        color: newColor,
        image_url: imageUrl,
      })
      .select("id, name, category, color, image_url")
      .single();

    if (error) {
      toast.error("Failed to add item");
    } else if (data) {
      toast.success("Item added!");
      onItemAdded({ ...data, image_url: await signWardrobeUrl(data.image_url) });
    }

    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-background/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg glass-card rounded-t-3xl animate-fade-up border-t border-border/50 max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 pb-0">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold">Add Item</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
            >
              <X className="w-4 h-4 text-foreground" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 px-6 space-y-4">
          {/* Photo Upload */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Photo
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            {!photoPreview ? (
              <div className="w-full rounded-xl border-2 border-dashed border-border p-6 flex flex-col items-center gap-2">
                <Camera className="w-8 h-8 text-muted-foreground" />
                <p className="text-xs font-body text-muted-foreground">
                  Take a photo or choose from gallery
                </p>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.setAttribute("capture", "environment");
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-secondary-foreground text-xs font-body font-medium"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Camera
                  </button>
                  <button
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.removeAttribute("capture");
                        fileInputRef.current.click();
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-secondary-foreground text-xs font-body font-medium"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Gallery
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-full aspect-square object-cover rounded-xl"
                />
                <button
                  onClick={() => {
                    setPhotoPreview(null);
                    setPhotoFile(null);
                    setNewColor("#888888");
                    setColorName("");
                  }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5 text-foreground" />
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-2 right-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm text-xs font-body font-medium text-foreground flex items-center gap-1"
                >
                  <ImageIcon className="w-3 h-3" /> Change
                </button>
              </div>
            )}
          </div>

          {/* Detected Color */}
          {photoPreview && (
            <div className="flex items-center gap-2">
              {detectingColor ? (
                <div className="flex items-center gap-2 text-xs font-body text-muted-foreground">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Detecting color...
                </div>
              ) : (
                <>
                  <div
                    className="w-6 h-6 rounded-full border border-border"
                    style={{ backgroundColor: newColor }}
                  />
                  <span className="text-xs font-body text-muted-foreground">
                    {colorName || newColor}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Name
            </label>
            {detectingColor ? (
              <div className="w-full glass-card rounded-xl px-4 py-3 animate-pulse">
                <div className="h-5 bg-muted rounded-md w-3/4" />
              </div>
            ) : (
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. White Crew Tee"
                className="w-full glass-card rounded-xl px-4 py-3 text-sm font-body text-foreground bg-transparent outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-primary"
              />
            )}
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Category
            </label>
            {detectingColor ? (
              <div className="flex gap-2 flex-wrap">
                {categories.map((cat) => (
                  <div key={cat} className="px-3 py-1.5 rounded-xl animate-pulse">
                    <div className="h-4 bg-muted rounded-md w-12" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex gap-2 flex-wrap">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setNewCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-body font-medium transition-all ${
                      newCategory === cat
                        ? "bg-gold-gradient text-primary-foreground shadow-gold"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 pt-4">
          <button
            onClick={handleAdd}
            disabled={saving || !newName.trim() || detectingColor}
            className="w-full bg-gold-gradient text-primary-foreground rounded-2xl py-3.5 font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-gold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Add to Wardrobe"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default WardrobeAddModal;
