import { Plus, Shirt } from "lucide-react";

const categories = ["All", "Tops", "Bottoms", "Shoes", "Accessories"];

const wardrobeItems = [
  { id: 1, name: "White Tee", category: "Tops", color: "#FFFFFF" },
  { id: 2, name: "Black Jeans", category: "Bottoms", color: "#1a1a1a" },
  { id: 3, name: "Navy Blazer", category: "Tops", color: "#1e3a5f" },
  { id: 4, name: "Sneakers", category: "Shoes", color: "#f5f5f5" },
  { id: 5, name: "Watch", category: "Accessories", color: "#c9a96e" },
  { id: 6, name: "Chinos", category: "Bottoms", color: "#c2b280" },
];

const Wardrobe = () => {
  return (
    <div className="px-5 pt-14">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold">
            My <span className="text-gold-gradient">Wardrobe</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-body">
            {wardrobeItems.length} items
          </p>
        </div>
        <button className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-gold">
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide mb-6">
        {categories.map((cat, i) => (
          <button
            key={cat}
            className={`px-4 py-2 rounded-2xl text-sm font-body font-medium whitespace-nowrap transition-all ${
              i === 0
                ? "bg-gold-gradient text-primary-foreground shadow-gold"
                : "bg-secondary text-secondary-foreground hover:bg-surface-hover"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-3">
        {wardrobeItems.map((item) => (
          <div
            key={item.id}
            className="glass-card rounded-2xl p-4 flex flex-col items-center gap-3 animate-scale-in"
          >
            <div
              className="w-full aspect-square rounded-xl flex items-center justify-center"
              style={{ backgroundColor: item.color + "20" }}
            >
              <Shirt className="w-10 h-10" style={{ color: item.color }} />
            </div>
            <div className="text-center">
              <p className="font-body font-medium text-sm text-foreground">
                {item.name}
              </p>
              <p className="text-muted-foreground text-xs font-body">
                {item.category}
              </p>
            </div>
          </div>
        ))}

        {/* Add Item Card */}
        <button className="rounded-2xl border-2 border-dashed border-border p-4 flex flex-col items-center justify-center gap-2 aspect-square hover:border-primary/50 transition-colors">
          <Plus className="w-8 h-8 text-muted-foreground" />
          <p className="text-muted-foreground text-xs font-body">Add Item</p>
        </button>
      </div>

      {/* AI Suggestion */}
      <div className="glass-card rounded-2xl p-5 mt-6 border-primary/20">
        <p className="text-primary text-xs font-body font-semibold mb-1">
          ✨ AI SUGGESTION
        </p>
        <p className="text-foreground text-sm font-body">
          You can create <span className="text-primary font-semibold">3 outfits</span> with your current wardrobe today!
        </p>
        <button className="mt-3 px-4 py-2 rounded-xl bg-primary/10 text-primary text-xs font-body font-semibold hover:bg-primary/20 transition-colors">
          View Combinations
        </button>
      </div>
    </div>
  );
};

export default Wardrobe;
