import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Shirt, Trash2, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const categories = ["All", "Tops", "Bottoms", "Shoes", "Accessories"];

const colorPresets = [
  "#FFFFFF", "#1a1a1a", "#1e3a5f", "#c9a96e", "#c2b280",
  "#8B0000", "#2E8B57", "#4169E1", "#FF6347", "#9370DB",
];

interface WardrobeItem {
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
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Tops");
  const [newColor, setNewColor] = useState("#888888");
  const [saving, setSaving] = useState(false);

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
      setItems(data || []);
    }
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!user) { navigate("/auth"); return; }
    if (!newName.trim()) { toast.error("Enter a name"); return; }

    setSaving(true);
    const { data, error } = await supabase
      .from("wardrobe_items")
      .insert({ user_id: user.id, name: newName.trim(), category: newCategory, color: newColor })
      .select("id, name, category, color, image_url")
      .single();

    if (error) {
      toast.error("Failed to add item");
    } else if (data) {
      setItems((prev) => [data, ...prev]);
      toast.success("Item added!");
      setNewName("");
      setNewCategory("Tops");
      setNewColor("#888888");
      setShowAddModal(false);
    }
    setSaving(false);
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
        <button
          onClick={() => setShowAddModal(true)}
          className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-gold"
        >
          <Plus className="w-5 h-5" />
        </button>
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
              className="glass-card rounded-2xl p-4 flex flex-col items-center gap-3 animate-scale-in relative group"
            >
              <button
                onClick={() => handleDelete(item.id)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </button>
              <div
                className="w-full aspect-square rounded-xl flex items-center justify-center"
                style={{ backgroundColor: item.color + "20" }}
              >
                <Shirt className="w-10 h-10" style={{ color: item.color }} />
              </div>
              <div className="text-center">
                <p className="font-body font-medium text-sm text-foreground">{item.name}</p>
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

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-card rounded-t-3xl p-6 pb-10 animate-fade-up border-t border-border/50">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-bold">Add Item</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
              >
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>

            <div className="space-y-4">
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
                  {categories.filter((c) => c !== "All").map((cat) => (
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
      )}
    </div>
  );
};

export default Wardrobe;
