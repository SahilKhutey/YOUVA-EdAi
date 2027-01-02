"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";

interface NavbarProps {
  onOpenDrawer?: () => void;
}

export default function Navbar({ onOpenDrawer }: NavbarProps) {
  const { user, logout } = useAuth();
  const [publicMenuOpen, setPublicMenuOpen] = useState(false);

  const openSearch = () =>
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }));

  return (
    <nav className="bg-card/95 backdrop-blur border-b border-border h-[64px] flex items-center w-full z-50 relative">
      <div className="w-full mx-auto px-4 h-full flex items-center justify-between gap-3">
        {/* Left: Mobile Drawer Trigger (when inside MainLayout) + Brand */}
        <div className="flex items-center gap-2.5 min-w-0 md:min-w-[224px]">
          {onOpenDrawer && (
            <button
              type="button"
              onClick={onOpenDrawer}
              className="md:hidden p-2 -ml-1 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <span className="text-primary-foreground font-bold text-base">Y</span>
            </div>
            <span className="text-lg font-semibold text-foreground tracking-tight">
              Youva EdAi
            </span>
          </Link>
        </div>

        {/* Center Search Trigger */}
        {user && (
          <div className="hidden md:flex flex-1 max-w-[640px] px-4">
            <button
              type="button"
              onClick={openSearch}
              className="w-full flex items-center gap-3 rounded-full px-4 py-2 clay-input text-left"
            >
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground text-sm flex-1 truncate">
                Search pages or commands...
              </span>
              <kbd className="text-[10px] font-mono bg-card border border-border rounded px-1.5 py-0.5 text-muted-foreground">
                ⌘K
              </kbd>
            </button>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={openSearch}
                className="md:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </button>
              <NotificationBell />
              <ThemeToggle />
              <Link
                href="/dashboard/profile"
                title="View Profile"
                className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm hover:bg-primary/20 transition-colors"
              >
                {(user.name || user.email)?.[0]?.toUpperCase() || "U"}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="hidden sm:inline-flex text-sm font-medium text-destructive hover:text-destructive/80 transition-colors px-2 py-1"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2"
                >
                  Log in
                </Link>
                <Link
                  href="/auth/register"
                  className="text-sm font-medium bg-primary text-primary-foreground px-4 py-2 rounded-full hover:bg-primary/90 transition-colors"
                >
                  Sign up
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setPublicMenuOpen((v) => !v)}
                className="sm:hidden p-2 -mr-1 text-muted-foreground hover:text-foreground"
                aria-label="Toggle menu"
              >
                {publicMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu for signed-out public landing page */}
      {!user && publicMenuOpen && (
        <div className="absolute top-[64px] left-0 w-full bg-card border-b border-border p-4 sm:hidden shadow-lg flex flex-col gap-2">
          <Link
            onClick={() => setPublicMenuOpen(false)}
            href="#features"
            className="text-sm font-medium text-muted-foreground hover:text-foreground px-4 py-2 rounded-lg hover:bg-muted"
          >
            Features
          </Link>
          <div className="h-px bg-border my-1" />
          <Link
            onClick={() => setPublicMenuOpen(false)}
            href="/auth/login"
            className="text-sm font-medium text-foreground px-4 py-2 rounded-lg hover:bg-muted"
          >
            Log in
          </Link>
          <Link
            onClick={() => setPublicMenuOpen(false)}
            href="/auth/register"
            className="text-sm font-medium bg-primary text-primary-foreground px-4 py-2.5 text-center rounded-xl"
          >
            Sign up
          </Link>
        </div>
      )}
    </nav>
  );
}
