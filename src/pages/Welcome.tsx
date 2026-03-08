import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-fashion.jpg";
import logo from "@/assets/logo.png";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative flex flex-col overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Fashion"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/30" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen px-6">
        {/* Logo */}
        <div className="pt-16 flex justify-center animate-fade-in">
          <img src={logo} alt="Looks Max" className="w-16 h-16" />
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Text */}
        <div className="space-y-4 animate-fade-up">
          <h1 className="font-display text-5xl font-bold leading-tight">
            Your AI
            <br />
            <span className="text-gold-gradient">Fashion Stylist</span>
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed max-w-xs">
            Unlock your best look with AI-powered style analysis, outfit recommendations, and personalized fashion advice.
          </p>
        </div>

        {/* CTA */}
        <div className="py-10 space-y-3 animate-fade-up" style={{ animationDelay: "0.2s" }}>
          <button
            onClick={() => navigate("/analyze")}
            className="w-full py-4 rounded-2xl bg-gold-gradient text-primary-foreground font-body font-semibold text-base shadow-gold transition-all duration-300 hover:opacity-90 active:scale-[0.98]"
          >
            Get Started
          </button>
          <button
            onClick={() => navigate("/analyze")}
            className="w-full py-4 rounded-2xl border border-border text-foreground font-body font-medium text-sm transition-all hover:bg-secondary"
          >
            I already have an account
          </button>
        </div>
      </div>
    </div>
  );
};

export default Welcome;
