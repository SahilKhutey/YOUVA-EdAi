"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="w-full min-h-[60vh] flex items-center justify-center p-6 bg-background">
      <div className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center text-center gap-5 max-w-md w-full shadow-sm">
        <div className="w-14 h-14 bg-destructive/10 text-destructive rounded-2xl flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground">Unable to load this page</h2>
          <p className="text-sm text-muted-foreground">
            An unexpected error occurred while loading your dashboard.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-muted-foreground">Ref: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
          >
            Dashboard Home
          </Link>
        </div>
      </div>
    </div>
  );
}
