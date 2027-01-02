"use client";

import { useEffect, useCallback, useState } from "react";
import { useRouter } from "next/navigation";

export interface Shortcut {
  keys: string[];
  description: string;
  category: string;
}

export const SHORTCUTS: Shortcut[] = [
  { keys: ["G", "D"], description: "Go to Dashboard", category: "Navigation" },
  { keys: ["G", "L"], description: "Go to My Subjects", category: "Navigation" },
  { keys: ["G", "M"], description: "Go to Practice Quizzes", category: "Navigation" },
  { keys: ["G", "H"], description: "Go to Recent Sessions", category: "Navigation" },
  { keys: ["G", "A"], description: "Go to My Analytics", category: "Navigation" },
  { keys: ["G", "G"], description: "Go to Goals", category: "Navigation" },
  { keys: ["G", "S"], description: "Go to Schedule", category: "Navigation" },
  { keys: ["G", "R"], description: "Go to Leaderboard", category: "Navigation" },
  { keys: ["G", "P"], description: "Go to Profile", category: "Navigation" },
  { keys: ["?"], description: "Show this shortcuts panel", category: "General" },
  { keys: ["⌘", "K"], description: "Open quick search", category: "General" },
  { keys: ["Esc"], description: "Close any modal/panel", category: "General" },
];

const NAV_MAP: Record<string, string> = {
  D: "/dashboard",
  L: "/dashboard/subjects",
  M: "/dashboard/mock-tests",
  H: "/dashboard/sessions",
  A: "/dashboard/analytics",
  G: "/dashboard/goals",
  S: "/dashboard/schedule",
  R: "/dashboard/leaderboard",
  P: "/dashboard/profile",
};

export function useKeyboardShortcuts(onOpenPanel: () => void) {
  const router = useRouter();
  const [awaitingG, setAwaitingG] = useState(false);

  const handler = useCallback(
    (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const editable = (e.target as HTMLElement)?.isContentEditable;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || editable) return;

      const key = e.key.toUpperCase();

      if (e.key === "?") {
        e.preventDefault();
        onOpenPanel();
        setAwaitingG(false);
        return;
      }

      if (e.key === "Escape") {
        setAwaitingG(false);
        return;
      }

      if (awaitingG) {
        setAwaitingG(false);
        const path = NAV_MAP[key];
        if (path) {
          e.preventDefault();
          router.push(path);
        }
        return;
      }

      if (key === "G" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setAwaitingG(true);
        setTimeout(() => setAwaitingG(false), 1500);
      }
    },
    [awaitingG, onOpenPanel, router],
  );

  useEffect(() => {
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler]);

  return { awaitingG };
}
