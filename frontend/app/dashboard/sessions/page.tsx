"use client";

import MainLayout from "@/app/components/MainLayout";
import { Clock, PlayCircle, BookOpen, AlertCircle, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";

interface PracticeHistoryItem {
  id: string;
  topicId?: string;
  topicTitle: string;
  subjectName: string;
  score: number;
  accuracy: number;
  durationMinutes: number;
  date: string;
}

export default function RecentSessionsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<PracticeHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<PracticeHistoryItem[]>("/analytics/recent-sessions")
      .then((res) => {
        if (!cancelled) setSessions(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load recent practice sessions.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MainLayout>
      <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Recent Sessions</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Review your completed adaptive practice quizzes and jump back in.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            Loading history...
          </div>
        ) : sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center space-y-3">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground">
              No completed practice sessions yet.
            </p>
            <button
              onClick={() => router.push("/dashboard/subjects")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
            >
              Browse Subjects
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="bg-card rounded-2xl p-6 shadow-sm border border-border flex flex-col md:flex-row items-center gap-6 hover:shadow-md transition-shadow"
              >
                <div className="md:w-14 md:h-14 w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <BookOpen className="h-6 w-6" />
                </div>

                <div className="flex-1 text-center md:text-left min-w-0">
                  <h3 className="font-semibold text-lg text-foreground truncate">
                    {session.topicTitle}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {session.subjectName} · {new Date(session.date).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    <span>{session.durationMinutes} min</span>
                  </div>
                  <div className="w-28">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Score</span>
                      <span className="font-semibold text-foreground">
                        {Math.round(session.score)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, session.score))}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() =>
                    router.push(
                      session.topicId
                        ? `/dashboard/practice/${session.topicId}`
                        : "/dashboard/subjects",
                    )
                  }
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 shrink-0"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>Practice Again</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
