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
import OAuthConsent from "./pages/OAuthConsent";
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
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile-setup" element={<ProfileSetup />} />
          <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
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
