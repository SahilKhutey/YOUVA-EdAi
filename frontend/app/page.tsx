import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import FeaturesSection from "./components/FeaturesSection";

export default function Home() {
  return (
    <div className="bg-background text-foreground min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
      </main>

      {/* Footer */}
      <footer className="bg-card py-10 flex items-center justify-center border-t border-border">
        <p className="text-sm text-muted-foreground">© 2026 Youva EdAi. All rights reserved.</p>
      </footer>
    </div>
  );
}
