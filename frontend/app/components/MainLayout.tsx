"use client";

import { useState, useCallback } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import MobileDrawer from "./MobileDrawer";
import MobileBottomNav from "./MobileBottomNav";
import StudyBuddyWidget from "./StudyBuddyWidget";
import { aiMentorEnabled } from "@/lib/practice-errors.mjs";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: React.ReactNode;
  showSidebar?: boolean;
  className?: string;
}

export default function MainLayout({
  children,
  showSidebar = true,
  className,
}: MainLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navbar (fixed 64px) */}
      <div className="h-[64px] fixed top-0 w-full z-50">
        <Navbar onOpenDrawer={showSidebar ? openDrawer : undefined} />
      </div>

      {/* Mobile slide-out drawer */}
      {showSidebar && <MobileDrawer open={drawerOpen} onClose={closeDrawer} />}

      {/* Content area */}
      <div className="pt-[64px] min-h-screen">
        {showSidebar && <Sidebar />}

        <main
          className={cn(
            "flex-1 transition-all duration-200 min-h-[calc(100vh-64px)] p-3 sm:p-5 lg:p-6 pb-24 md:pb-6",
            showSidebar ? "md:ml-[240px]" : "",
            className,
          )}
        >
          <div className="bg-card rounded-2xl border border-border shadow-sm min-h-full">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      {showSidebar && <MobileBottomNav />}

      {/* Study Buddy floating widget (off by default) */}
      {aiMentorEnabled(process.env.NEXT_PUBLIC_ENABLE_AI_MENTOR) && <StudyBuddyWidget />}
    </div>
  );
}
