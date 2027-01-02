import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import InstallPrompt from "@/app/components/InstallPrompt";
import ShortcutsModal from "@/app/components/ShortcutsModal";
import AchievementToast from "@/app/components/AchievementToast";
import GlobalSearch from "@/app/components/GlobalSearch";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Youva EdAi - Adaptive Practice Platform",
  description:
    "Teacher-guided adaptive practice using reviewed questions, instant feedback, and consent-gated progress tracking.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Youva EdAi",
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Youva EdAi - Adaptive Practice Platform",
    description:
      "Teacher-guided adaptive practice with reviewed questions and privacy-first consent controls.",
    siteName: "Youva EdAi",
    locale: "en_US",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "production" && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('/sw.js').catch(function(err) {
      console.warn('SW registration failed:', err);
    });
  });
}`,
            }}
          />
        )}
      </head>
      <body className={`${inter.variable} antialiased font-sans`}>
        <ThemeProvider>
          <AuthProvider>
            <TooltipProvider>
              {children}
              <InstallPrompt />
              <ShortcutsModal />
              <AchievementToast />
              <GlobalSearch />
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
