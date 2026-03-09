import { useState, useRef } from "react";
import { X, Plus, Loader2, Camera, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import type { WardrobeItem } from "@/pages/Wardrobe";

const categories = ["Tops", "Bottoms", "Shoes", "Accessories"];

const colorPresets = [
  "#FFFFFF", "#1a1a1a", "#1e3a5f", "#c9a96e", "#c2b280",
  "#8B0000", "#2E8B57", "#4169E1", "#FF6347", "#9370DB",
];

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
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleAdd = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!newName.trim()) { toast.error("Enter a name"); return; }

    setSaving(true);
    let imageUrl: string | null = null;

    // Upload photo if provided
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
      onItemAdded(data);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm">
      <div className="w-full max-w-lg glass-card rounded-t-3xl p-6 pb-10 animate-fade-up border-t border-border/50 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold">Add Item</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Photo Upload */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Photo
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            {!photoPreview ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-xl border-2 border-dashed border-border p-6 flex flex-col items-center gap-2 hover:border-primary/50 transition-colors"
              >
                <Camera className="w-8 h-8 text-muted-foreground" />
                <p className="text-xs font-body text-muted-foreground">
                  Tap to take a photo or choose from gallery
                </p>
              </button>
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

          {/* Name */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Name
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. White Crew Tee"
              className="w-full glass-card rounded-xl px-4 py-3 text-sm font-body text-foreground bg-transparent outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Category
            </label>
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
          </div>

          {/* Color */}
          <div>
            <label className="text-xs font-body font-medium text-muted-foreground mb-1.5 block">
              Color
            </label>
            <div className="flex gap-2 flex-wrap">
              {colorPresets.map((c) => (
                <button
                  key={c}
                  onClick={() => setNewColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    newColor === c ? "border-primary scale-110" : "border-border"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <label className="w-8 h-8 rounded-full border-2 border-border overflow-hidden cursor-pointer flex items-center justify-center bg-secondary">
                <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="absolute opacity-0 w-0 h-0"
                />
              </label>
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={saving || !newName.trim()}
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
