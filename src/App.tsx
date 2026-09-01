import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Analyze from "./pages/Analyze";
import Outfits from "./pages/Outfits";
import OutfitBattle from "./pages/OutfitBattle";
import Chat from "./pages/Chat";
import Wardrobe from "./pages/Wardrobe";
import Profile from "./pages/Profile";
import Auth from "./pages/Auth";
import Favourites from "./pages/Favourites";
import ResetPassword from "./pages/ResetPassword";
import ProfileSetup from "./pages/ProfileSetup";
import StyleReport from "./pages/StyleReport";
import Landing from "./pages/Landing";
import WidgetApp from "./pages/WidgetApp";
import TryOnProfilePage from "./pages/TryOnProfilePage";
import DashboardLayout from "./components/dashboard/DashboardLayout";
import Overview from "./pages/dashboard/Overview";
import Stores from "./pages/dashboard/Stores";
import Catalog from "./pages/dashboard/Catalog";
import Marketplace from "./pages/dashboard/Marketplace";
import EnabledFeatures from "./pages/dashboard/EnabledFeatures";
import Integration from "./pages/dashboard/Integration";
import Guide from "./pages/dashboard/Guide";
import ApiKeys from "./pages/dashboard/ApiKeys";
import Credits from "./pages/dashboard/Credits";
import Analytics from "./pages/dashboard/Analytics";
import Billing from "./pages/dashboard/Billing";
import Settings from "./pages/dashboard/Settings";

import AppLayout from "./components/AppLayout";
import NotFound from "./pages/NotFound";


const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile-setup" element={<ProfileSetup />} />
          <Route path="/try-on-profile" element={<TryOnProfilePage />} />
          <Route path="/widget" element={<WidgetApp />} />

          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Overview />} />
            <Route path="stores" element={<Stores />} />
            <Route path="catalog" element={<Catalog />} />
            <Route path="marketplace" element={<Marketplace />} />
            <Route path="features" element={<EnabledFeatures />} />
            <Route path="integration" element={<Integration />} />
            <Route path="guide" element={<Guide />} />
            <Route path="api" element={<ApiKeys />} />
            <Route path="credits" element={<Credits />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="billing" element={<Billing />} />
            <Route path="settings" element={<Settings />} />
          </Route>


          
          <Route element={<AppLayout />}>
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/outfits" element={<Outfits />} />
            <Route path="/outfit-battle" element={<OutfitBattle />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/wardrobe" element={<Wardrobe />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/favourites" element={<Favourites />} />
            <Route path="/style-report" element={<StyleReport />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
