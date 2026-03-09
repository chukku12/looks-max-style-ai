import { useLocation, useNavigate } from "react-router-dom";
import { Scan, Shirt, MessageCircle, LayoutGrid, Swords } from "lucide-react";

const tabs = [
  { path: "/analyze", icon: Scan, label: "Analyze" },
  { path: "/outfits", icon: Shirt, label: "Outfits" },
  { path: "/chat", icon: MessageCircle, label: "Chat" },
  { path: "/wardrobe", icon: LayoutGrid, label: "Wardrobe" },
  { path: "/outfit-battle", icon: Swords, label: "Battle" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-border/50 pb-safe">
      <div className="flex items-center justify-around py-2 px-2 max-w-lg mx-auto">
        {tabs.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-300 ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
              <span className="text-[10px] font-medium font-body">{label}</span>
              {isActive && (
                <div className="w-1 h-1 rounded-full bg-primary mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
