"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

export default function ThemeToggle({ className }: { className?: string }) {
    const { theme, toggle } = useTheme();
    const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

    return (
        <button
            type="button"
            onClick={toggle}
            title={label}
            aria-label={label}
            className={cn(
                "relative h-9 w-9 flex items-center justify-center rounded-xl",
                "bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground",
                "transition-all duration-200",
                className,
            )}
        >
            <Sun
                aria-hidden="true"
                className="h-4 w-4 absolute transition-all duration-300 opacity-0 rotate-90 scale-50 dark:opacity-100 dark:rotate-0 dark:scale-100"
            />
            <Moon
                aria-hidden="true"
                className="h-4 w-4 absolute transition-all duration-300 opacity-100 rotate-0 scale-100 dark:opacity-0 dark:-rotate-90 dark:scale-50"
            />
        </button>
    );
}
