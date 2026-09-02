import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Shirt, Trash2, Loader2, X, Camera, Upload, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import WardrobeAddModal from "@/components/wardrobe/WardrobeAddModal";
import WardrobeOutfitGenerator from "@/components/wardrobe/WardrobeOutfitGenerator";
import { signWardrobeUrls } from "@/lib/wardrobeImages";


const categories = ["All", "Tops", "Bottoms", "Outerwear", "Dresses", "Shoes", "Bags", "Accessories"];

export interface WardrobeItem {
  id: string;
  name: string;
  category: string;
  color: string;
  image_url: string | null;
}

const Wardrobe = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showOutfitGenerator, setShowOutfitGenerator] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetchItems();
  }, [user]);

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from("wardrobe_items")
      .select("id, name, category, color, image_url")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load wardrobe");
    } else {
      setItems(await signWardrobeUrls(data || []));
    }
    setLoading(false);
  };


  const handleItemAdded = (item: WardrobeItem) => {
    setItems((prev) => [item, ...prev]);
    setShowAddModal(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("wardrobe_items").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success("Item removed");
    }
  };

  const filtered =
    selectedCategory === "All"
      ? items
      : items.filter((i) => i.category === selectedCategory);

  if (!user) {
    return (
      <div className="px-5 pt-14 pb-28 flex flex-col items-center justify-center min-h-[60vh]">
        <Shirt className="w-12 h-12 text-muted-foreground mb-3" />
        <p className="text-foreground font-body font-semibold mb-1">Sign in to manage your wardrobe</p>
        <button
          onClick={() => navigate("/auth")}
          className="mt-3 px-6 py-2.5 rounded-2xl bg-gold-gradient text-primary-foreground text-sm font-body font-semibold shadow-gold"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="px-5 pt-14 pb-28">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold">
            My <span className="text-gold-gradient">Wardrobe</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-body">
            {items.length} item{items.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {items.length > 0 && (
            <button
              onClick={() => setShowOutfitGenerator(true)}
              className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"
            >
              <Sparkles className="w-5 h-5 text-primary" />
            </button>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-gold"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-2xl text-sm font-body font-medium whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? "bg-gold-gradient text-primary-foreground shadow-gold"
                : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="glass-card rounded-2xl overflow-hidden flex flex-col animate-scale-in relative group"
            >
              <button
                onClick={() => handleDelete(item.id)}
                className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </button>
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-full aspect-square object-cover"
                />
              ) : (
                <div
                  className="w-full aspect-square flex items-center justify-center"
                  style={{ backgroundColor: item.color + "20" }}
                >
                  <Shirt className="w-10 h-10" style={{ color: item.color }} />
                </div>
              )}
              <div className="p-3 text-center">
                <p className="font-body font-medium text-sm text-foreground truncate">{item.name}</p>
                <p className="text-muted-foreground text-xs font-body">{item.category}</p>
              </div>
            </div>
          ))}

          {/* Add Item Card */}
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-2xl border-2 border-dashed border-border p-4 flex flex-col items-center justify-center gap-2 aspect-square hover:border-primary/50 transition-colors"
          >
            <Plus className="w-8 h-8 text-muted-foreground" />
            <p className="text-muted-foreground text-xs font-body">Add Item</p>
          </button>
        </div>
      )}

      {showAddModal && (
        <WardrobeAddModal
          onClose={() => setShowAddModal(false)}
          onItemAdded={handleItemAdded}
        />
      )}

      {showOutfitGenerator && (
        <WardrobeOutfitGenerator
          items={items}
          onClose={() => setShowOutfitGenerator(false)}
        />
      )}
    </div>
  );
};

export default Wardrobe;
