"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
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
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  User,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { forumEnabled } from "@/lib/features.mjs";
import { aiMentorEnabled } from "@/lib/practice-errors.mjs";
import { getSearchItems } from "@/lib/navigation.mjs";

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

function highlight(text: string, query: string) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-primary/20 text-primary rounded px-0.5">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function GlobalSearch() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";
  const allItems = useMemo(
    () =>
      getSearchItems({
        isStaff,
        aiOn: aiMentorEnabled(process.env.NEXT_PUBLIC_ENABLE_AI_MENTOR),
        forumOn: forumEnabled(process.env.NEXT_PUBLIC_ENABLE_FORUM),
      }),
    [isStaff],
  );

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [close]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  const results = query.trim()
    ? allItems.filter(
        (item) =>
          item.name.toLowerCase().includes(query.toLowerCase()) ||
          item.description?.toLowerCase().includes(query.toLowerCase()),
      )
    : allItems;

  const grouped = results.reduce<Record<string, typeof allItems>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const navigate = (href: string) => {
    router.push(href);
    close();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (results[selectedIdx]) navigate(results[selectedIdx].href);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-start justify-center pt-[14vh] bg-black/50 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            onKeyDown={handleKey}
            placeholder="Search pages and tools..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/60 text-sm outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 h-5 bg-muted border border-border rounded text-[10px] font-mono text-muted-foreground">
            Esc
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto py-2">
          {Object.keys(grouped).length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              No results for &ldquo;{query}&rdquo;
            </p>
          )}
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="mb-1">
              <p className="px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                {cat}
              </p>
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] || BookOpen;
                const globalIdx = results.indexOf(item);
                const isSelected = globalIdx === selectedIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.href)}
                    onMouseEnter={() => setSelectedIdx(globalIdx)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                      isSelected ? "bg-primary/10" : "hover:bg-muted/50",
                    )}
                  >
                    <div
                      className={cn(
                        "p-1.5 rounded-lg shrink-0",
                        isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{highlight(item.name, query)}</p>
                      {item.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {highlight(item.description, query)}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <kbd className="shrink-0 text-[10px] px-1.5 py-0.5 bg-muted border border-border rounded font-mono text-muted-foreground">
                        ↵
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 px-4 py-2.5 border-t border-border text-[10px] text-muted-foreground">
          <span>
            <kbd className="font-mono">↑↓</kbd> navigate
          </span>
          <span>
            <kbd className="font-mono">↵</kbd> open
          </span>
          <span>
            <kbd className="font-mono">Esc</kbd> close
          </span>
          <span className="ml-auto">
            <kbd className="font-mono">⌘K</kbd> toggle
          </span>
        </div>
      </div>
    </div>
  );
}
