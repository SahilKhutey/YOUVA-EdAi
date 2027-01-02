"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  BookOpen,
  Clock,
  FileText,
  LayoutDashboard,
  Library,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { getBottomNavItems } from "@/lib/navigation.mjs";

const ICONS: Record<string, React.ElementType> = {
  BarChart2,
  BookOpen,
  Clock,
  FileText,
  LayoutDashboard,
  Library,
  Settings,
  Users,
};

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";
  const items = getBottomNavItems({ isStaff });

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[64px] bg-card/95 backdrop-blur border-t border-border grid grid-cols-5"
    >
      {items.map((item) => {
        const Icon = ICONS[item.icon] || LayoutDashboard;
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] transition-colors",
              active ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="truncate max-w-[64px]">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
