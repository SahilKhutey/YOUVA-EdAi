import { Loader2 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="w-full min-h-[60vh] flex items-center justify-center p-8">
      <div className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center gap-4 shadow-sm max-w-sm w-full">
        <div className="p-3 bg-primary/10 rounded-full">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
        <div className="space-y-1 text-center">
          <h2 className="text-lg font-semibold text-foreground">Loading workspace</h2>
          <p className="text-sm text-muted-foreground">Fetching your latest progress...</p>
        </div>
      </div>
    </div>
  );
}
