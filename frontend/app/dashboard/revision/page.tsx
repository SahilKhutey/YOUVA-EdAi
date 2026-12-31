"use client";

import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { RefreshCw, Zap, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { useRouter } from "next/navigation";

interface RevisionSuggestion {
  topicId: string;
  title: string;
  masteryScore: number;
  lastReviewed: string | null;
  reason: string;
}

export default function RevisionPage() {
  const [suggestions, setSuggestions] = useState<RevisionSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingSession, setStartingSession] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await api.get("/revision/suggestions");
        setSuggestions(res.data);
      } catch (err) {
        console.error("Failed to fetch revision suggestions", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSuggestions();
  }, []);

  const startRevision = async () => {
    if (startingSession) return;
    setStartingSession(true);
    try {
      const res = await api.post("/revision/start");
      const { sessionId, questions } = res.data;

      // Store questions for the session page to pick up
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          `revision_session_${sessionId}`,
          JSON.stringify(questions),
        );
      }

      router.push(`/dashboard/revision/${sessionId}`);
    } catch (err) {
      console.error("Failed to start revision", err);
      setStartingSession(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto p-6 sm:p-8 space-y-6">
        <PageHeader
          title="Smart Revision"
          description="Review topics prioritized by lower mastery and time since last practice."
          icon={RefreshCw}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Revision" },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Focus Area */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-card rounded-2xl shadow-sm border border-border p-6 sm:p-8 relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-xl font-bold text-foreground mb-4">
                  Today&apos;s Focus
                </h2>

                {loading ? (
                  <div className="space-y-4 animate-pulse">
                    <div className="h-16 bg-muted rounded-xl w-full"></div>
                    <div className="h-16 bg-muted rounded-xl w-full"></div>
                    <div className="h-16 bg-muted rounded-xl w-full"></div>
                  </div>
                ) : suggestions.length > 0 ? (
                  <div className="space-y-3 mb-8">
                    {suggestions.map((item, idx) => (
                      <div
                        key={item.topicId}
                        className="bg-muted/40 border border-border hover:border-primary/30 p-4 rounded-xl transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center font-bold text-muted-foreground text-sm">
                            {idx + 1}
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">
                              {item.title}
                            </h3>
                            <p className="text-xs text-muted-foreground flex items-center gap-2">
                              <span
                                className={
                                  item.reason === "Low Mastery"
                                    ? "text-destructive"
                                    : "text-amber-600 dark:text-amber-400"
                                }
                              >
                                {item.reason}
                              </span>
                              • Last reviewed:{" "}
                              {item.lastReviewed
                                ? new Date(
                                    item.lastReviewed,
                                  ).toLocaleDateString()
                                : "Never"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-foreground">
                            {item.masteryScore}%
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Mastery
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={RefreshCw}
                    title="No urgent revision needed today"
                    description="Complete practice quizzes to surface topics that need spaced review."
                    className="mb-6"
                  />
                )}

                <button
                  onClick={startRevision}
                  disabled={
                    loading || suggestions.length === 0 || startingSession
                  }
                  className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all transform active:scale-[0.99] ${
                    loading || suggestions.length === 0
                      ? "bg-muted text-muted-foreground cursor-not-allowed"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/25"
                  }`}
                >
                  {startingSession ? (
                    <span className="animate-pulse">Preparing Session...</span>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 fill-current" />
                      Start Daily Revision Session
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>

          {/* Summary Sidebar */}
          <div className="space-y-6">
            <div className="bg-card rounded-2xl shadow-sm border border-border p-6">
              <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                Revision Queue
              </h3>
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{suggestions.length}</strong>{" "}
                topic{suggestions.length === 1 ? "" : "s"} currently queued for review.
              </p>
            </div>

            <div className="bg-primary rounded-2xl shadow-sm p-6 text-primary-foreground">
              <h3 className="font-bold text-lg mb-2">How scheduling works</h3>
              <p className="text-primary-foreground/90 text-sm leading-relaxed">
                Topics with lower mastery scores or longer gaps since your last quiz appear first in your daily review queue.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
