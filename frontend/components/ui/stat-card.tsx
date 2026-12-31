import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ElementType;
  toneClass?: string;
  hint?: string;
  className?: string;
  footer?: ReactNode;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  toneClass = "bg-primary/10 text-primary",
  hint,
  className,
  footer,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between gap-2",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground mt-1 truncate">{value}</p>
        </div>
        {Icon && (
          <div className={cn("p-2.5 rounded-xl shrink-0", toneClass)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {footer}
    </div>
  );
}
