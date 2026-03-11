import { Outlet, useNavigate, Navigate } from "react-router-dom";
import { User, Loader2 } from "lucide-react";
import BottomNav from "./BottomNav";
import { useAuth } from "@/hooks/useAuth";

const AppLayout = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-background max-w-lg mx-auto relative">
      <div className="fixed top-0 left-0 right-0 z-50 max-w-lg mx-auto flex justify-end p-3">
        <button
          onClick={() => navigate("/profile")}
          className="w-9 h-9 rounded-full bg-card/80 backdrop-blur-sm border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <User className="w-5 h-5" />
        </button>
      </div>
      <div className="pb-20">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
};

export default AppLayout;
