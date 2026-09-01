import { NavLink, Outlet, useNavigate, Navigate } from "react-router-dom";
import {
  LayoutDashboard,
  Store,
  PackageSearch,
  Sparkles,
  ToggleRight,
  Code2,
  BookOpen,
  KeyRound,
  Coins,
  BarChart3,
  CreditCard,
  Settings as SettingsIcon,
  Loader2,
  LogOut,
  Menu,
} from "lucide-react";
import { useState } from "react";
import { useMerchant } from "@/hooks/useMerchant";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const nav = [
  { to: "/dashboard", end: true, icon: LayoutDashboard, label: "Overview" },
  { to: "/dashboard/stores", icon: Store, label: "Store Management" },
  { to: "/dashboard/catalog", icon: PackageSearch, label: "Product Catalog" },
  { to: "/dashboard/marketplace", icon: Sparkles, label: "Feature Marketplace" },
  { to: "/dashboard/features", icon: ToggleRight, label: "Enabled Features" },
  { to: "/dashboard/integration", icon: Code2, label: "Product Integration" },
  { to: "/dashboard/guide", icon: BookOpen, label: "Integration Guide" },
  { to: "/dashboard/api", icon: KeyRound, label: "API & SDK" },
  { to: "/dashboard/credits", icon: Coins, label: "Credits & Usage" },
  { to: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/dashboard/billing", icon: CreditCard, label: "Billing" },
  { to: "/dashboard/settings", icon: SettingsIcon, label: "Settings" },
];

const SideNav = ({ onNavigate }: { onNavigate?: () => void }) => (
  <nav className="flex flex-col gap-1 p-3">
    {nav.map(({ to, end, icon: Icon, label }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
            isActive
              ? "bg-primary/10 text-primary font-medium"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`
        }
      >
        <Icon className="h-4 w-4" />
        {label}
      </NavLink>
    ))}
  </nav>
);

const DashboardLayout = () => {
  const { merchant, wallet, activeStore, stores, setActiveStoreId, loading } = useMerchant();
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (loading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?next=/dashboard" replace />;

  const lowCredits = wallet && wallet.balance <= wallet.low_balance_threshold;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-xl">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <div className="p-4 font-display text-lg">Fashion<span className="text-gold-gradient"> AI</span></div>
            <SideNav onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>

        <button onClick={() => navigate("/dashboard")} className="font-display text-lg tracking-tight">
          Fashion<span className="text-gold-gradient"> AI</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          {stores.length > 0 && (
            <select
              value={activeStore?.id ?? ""}
              onChange={(e) => setActiveStoreId(e.target.value)}
              className="hidden rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs sm:block"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <span
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              lowCredits ? "border-destructive/50 text-destructive" : "border-primary/40 text-primary"
            }`}
          >
            {(wallet?.balance ?? 0).toLocaleString()} credits
          </span>
          <Button variant="ghost" size="icon" onClick={() => signOut().then(() => navigate("/"))}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {lowCredits && (
        <div className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-center text-xs text-destructive">
          Low credit balance — AI features will stop working when you hit zero.{" "}
          <button onClick={() => navigate("/dashboard/billing")} className="underline">
            Add credits
          </button>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="hidden w-64 shrink-0 border-r border-border/60 lg:block">
          <div className="sticky top-16">
            <SideNav />
            <div className="px-5 pt-4 text-[11px] text-muted-foreground">
              {merchant?.company_name}
            </div>
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
