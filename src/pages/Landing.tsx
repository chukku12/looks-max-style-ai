import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import heroImage from "@/assets/hero-fashion.jpg";
import { Sparkles, Swords, Bot, Shirt, Ruler, Camera, MessageCircle, Code2, Coins, ShieldCheck } from "lucide-react";

const features = [
  { icon: Sparkles, name: "Virtual Try-On", status: "Available", desc: "Shoppers see products on their own saved photo." },
  { icon: Swords, name: "Outfit Battle", status: "Available", desc: "Two products compared head-to-head on the shopper." },
  { icon: Bot, name: "AI Stylist", status: "Coming Soon", desc: "Personal styling chat trained on your catalog." },
  { icon: Shirt, name: "Complete the Look", status: "Coming Soon", desc: "Auto-build outfits around any product." },
  { icon: Ruler, name: "Size Recommendation", status: "Coming Soon", desc: "Predict the right size from a photo." },
  { icon: Camera, name: "AI Outfit Generator", status: "Coming Soon", desc: "On-model imagery from your catalog." },
  { icon: MessageCircle, name: "Fashion AI Chat", status: "Coming Soon", desc: "Conversational shopping assistant." },
];

const Landing = () => (
  <div className="min-h-screen bg-background">
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="font-display text-lg">
          Fashion<span className="text-gold-gradient"> AI</span>
        </span>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/try-on-profile">Try-On Profile</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/dashboard">Merchant Login</Link>
          </Button>
        </nav>
      </div>
    </header>

    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2">
      <div className="space-y-6">
        <span className="inline-block rounded-full border border-primary/40 px-3 py-1 text-xs text-primary">
          Fashion AI Feature Platform
        </span>
        <h1 className="font-display text-5xl leading-tight">
          Add <span className="text-gold-gradient">AI fashion features</span> to your store in minutes
        </h1>
        <p className="text-muted-foreground">
          Pick the AI features you need, drop in one script, and pay only for the AI you actually use. Virtual Try-On
          and Outfit Battle are live today — more features ship into the same integration.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link to="/dashboard">Start free with 250 credits</Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <Link to="/dashboard/marketplace">Browse features</Link>
          </Button>
        </div>
      </div>
      <img
        src={heroImage}
        alt="Fashion AI virtual try-on preview"
        className="rounded-2xl border border-border/60 object-cover shadow-card"
        loading="lazy"
      />
    </section>

    <section className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="mb-6 font-display text-3xl">The feature marketplace</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, name, status, desc }) => (
          <Card key={name} className="space-y-3 p-6">
            <Icon className="h-5 w-5 text-primary" />
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg">{name}</h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  status === "Available" ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"
                }`}
              >
                {status}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </Card>
        ))}
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Code2, title: "One integration", desc: "Embed script, REST API, webhooks and mobile SDK endpoints." },
          { icon: Coins, title: "Usage-based credits", desc: "Enable features free; credits are spent only on AI runs." },
          { icon: ShieldCheck, title: "Shopper photos stay with us", desc: "Try-On Profiles live on the platform, isolated per store." },
        ].map(({ icon: Icon, title, desc }) => (
          <Card key={title} className="space-y-2 p-6">
            <Icon className="h-5 w-5 text-primary" />
            <h3 className="font-display text-lg">{title}</h3>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </Card>
        ))}
      </div>
    </section>

    <footer className="border-t border-border/50 px-4 py-8 text-center text-xs text-muted-foreground">
      Fashion AI Feature Platform · Virtual Try-On &amp; Outfit Battle for fashion eCommerce
    </footer>
  </div>
);

export default Landing;
