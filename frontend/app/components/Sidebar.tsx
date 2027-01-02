"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  BarChart2,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutDashboard,
  Library,
  Megaphone,
  MessageSquare,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  User,
  Users,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { forumEnabled } from "@/lib/features.mjs";
import { aiMentorEnabled } from "@/lib/practice-errors.mjs";
import { getNavSections } from "@/lib/navigation.mjs";
import ThemeToggle from "./ThemeToggle";

const ICON_MAP: Record<string, React.ElementType> = {
  AlertCircle,
  BarChart2,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutDashboard,
  Library,
  Megaphone,
  MessageSquare,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  User,
  Users,
  Wand2,
};

function NavLink({
  href,
  iconName,
  name,
  isActive,
  onNavigate,
}: {
  href: string;
  iconName: string;
  name: string;
  isActive: boolean;
  onNavigate?: () => void;
}) {
  const Icon = ICON_MAP[iconName] || BookOpen;
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 px-4 py-2 rounded-r-full transition-colors mr-3 text-sm",
        isActive
          ? "bg-primary/10 text-primary font-semibold"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground font-medium",
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0",
          isActive ? "text-primary" : "text-muted-foreground",
        )}
        aria-hidden="true"
      />
      <span className="truncate">{name}</span>
    </Link>
  );
}

export default function Sidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";
  const aiOn = aiMentorEnabled(process.env.NEXT_PUBLIC_ENABLE_AI_MENTOR);
  const forumOn = forumEnabled(process.env.NEXT_PUBLIC_ENABLE_FORUM);

  const sections = getNavSections({ isStaff, aiOn, forumOn });

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "w-[240px] bg-card flex-col overflow-y-auto z-40 border-r border-border",
        mobile ? "flex h-full" : "hidden md:flex fixed top-[64px] bottom-0 left-0",
      )}
    >
      <div className="py-4 space-y-5 flex-1">
        {sections.map((section) => (
          <div key={section.id} className="space-y-0.5">
            <p className="px-4 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">
              {section.title}
            </p>
            {section.items.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <NavLink
                  key={item.id}
                  href={item.href}
                  iconName={item.icon}
                  name={item.name}
                  isActive={isActive}
                  onNavigate={onNavigate}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer: Theme toggle + shortcuts hint */}
      <div className="p-4 border-t border-border space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-muted-foreground">Theme</span>
          <ThemeToggle />
        </div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }))}
          className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-muted transition-colors"
        >
          <span className="text-xs text-muted-foreground">Keyboard shortcuts</span>
          <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1 bg-muted border border-border rounded text-[10px] font-mono font-bold text-muted-foreground">
            ?
          </kbd>
        </button>
      </div>
    </aside>
  );
}
