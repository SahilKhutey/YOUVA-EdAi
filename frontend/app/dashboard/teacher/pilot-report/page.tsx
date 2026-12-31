"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MainLayout from "@/app/components/MainLayout";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import {
  AlertCircle,
  ClipboardCheck,
  Download,
  Loader2,
  Printer,
} from "lucide-react";

interface SubjectOption {
  id: string;
  name: string;
  topics: { id: string; title: string }[];
}

interface PilotReport {
  generatedAt: string;
  topic: { id: string; title: string; subjectName: string };
  totals: {
    enrolledStudents: number;
    studentsWithSession: number;
    studentsCompleted: number;
    sessionsStarted: number;
    sessionsCompleted: number;
    completionRate: number | null;
    answersRecorded: number;
    improvedCount: number;
    improvedEligible: number;
    improvedShare: number | null;
    overrideCount: number;
    overrideStudents: number;
    overrideTeachers: number;
    studentsWithoutConsent: number;
    bankQuestionCount: number;
  };
  students: {
    pseudonym: string;
    name: string;
    sessions: number;
    avgScore: number;
    firstScore: number;
    lastScore: number;
    delta: number;
    minutes: number;
  }[];
  items: {
    id: string;
    content: string;
    difficulty: number;
    attempts: number;
    pctCorrect: number | null;
    distribution: Record<string, number>;
    flags: string[];
  }[];
}

const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 100)}%`);

export default function PilotReportPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";

  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [report, setReport] = useState<PilotReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login");
      return;
    }
    if (!user || !isStaff) return;
    let cancelled = false;
    api
      .get<SubjectOption[]>("/subjects")
      .then((res) => {
        if (cancelled) return;
        const list = res.data || [];
        setSubjects(list);
        const firstTopic = list.flatMap((s) => s.topics)[0]?.id || "";
        setSelectedTopicId((prev) => prev || firstTopic);
        if (!firstTopic) setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Failed to load subjects.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isStaff, router]);

  useEffect(() => {
    if (!user || !isStaff || !selectedTopicId) return;
    let cancelled = false;
    api
      .get<PilotReport>(`/teacher-analytics/pilot-report/${selectedTopicId}`)
      .then((res) => {
        if (!cancelled) {
          setError(null);
          setReport(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Failed to load pilot report for this topic.");
          setReport(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, isStaff, selectedTopicId]);

  const handleDownloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pilot-report-${report.topic.title.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allTopics = subjects.flatMap((s) =>
    s.topics.map((t) => ({ id: t.id, title: t.title, subjectName: s.name })),
  );

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-xl">
              <ClipboardCheck className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Pilot Report &amp; Item Flags
              </h1>
              <p className="text-sm text-muted-foreground">
                Live session numbers, completion rates, student progress, and answer-key checks for your enrolled students.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="px-3 py-2 text-sm rounded-xl border border-border bg-card text-foreground"
            >
              {allTopics.length === 0 && <option value="">No topics available</option>}
              {allTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.subjectName} / {t.title}
                </option>
              ))}
            </select>
            {report && (
              <>
                <button
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold hover:bg-muted"
                >
                  <Download className="h-4 w-4 text-primary" />
                  Export JSON
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold hover:bg-muted"
                >
                  <Printer className="h-4 w-4 text-primary" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>

        {!authLoading && user && !isStaff ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">This page is only available to teachers and administrators.</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            Building report from database...
          </div>
        ) : !report ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            Create a topic and add reviewed questions in Question Bank to generate a pilot report.
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-xs text-muted-foreground">
              Generated {new Date(report.generatedAt).toLocaleString()} for{" "}
              <strong className="text-foreground">
                {report.topic.subjectName} / {report.topic.title}
              </strong>
              . Small cohorts should be read qualitatively alongside session notes.
            </p>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Enrolled Students", value: report.totals.enrolledStudents },
                {
                  label: "Sessions Completed",
                  value: `${report.totals.sessionsCompleted} / ${report.totals.sessionsStarted} (${pct(report.totals.completionRate)})`,
                },
                {
                  label: "Improved (2+ sessions)",
                  value: `${report.totals.improvedCount} / ${report.totals.improvedEligible} (${pct(report.totals.improvedShare)})`,
                },
                { label: "Difficulty Overrides", value: report.totals.overrideCount },
                { label: "Reviewed Bank Items", value: report.totals.bankQuestionCount },
                { label: "Answers Recorded", value: report.totals.answersRecorded },
                { label: "Students w/o Consent", value: report.totals.studentsWithoutConsent },
                { label: "Active Students", value: report.totals.studentsWithSession },
              ].map((stat) => (
                <div key={stat.label} className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold text-foreground mt-1">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Per-student table */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-border">
                <h2 className="text-base font-semibold text-foreground">Per-Student Progress</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 text-left">ID</th>
                      <th className="px-5 py-3 text-left">Student</th>
                      <th className="px-5 py-3 text-right">Sessions</th>
                      <th className="px-5 py-3 text-right">Avg</th>
                      <th className="px-5 py-3 text-right">First</th>
                      <th className="px-5 py-3 text-right">Last</th>
                      <th className="px-5 py-3 text-right">Change</th>
                      <th className="px-5 py-3 text-right">Minutes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.students.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-8 text-center text-muted-foreground text-xs">
                          No completed student sessions yet for this topic.
                        </td>
                      </tr>
                    ) : (
                      report.students.map((st) => (
                        <tr key={st.pseudonym}>
                          <td className="px-5 py-3 font-mono text-xs">{st.pseudonym}</td>
                          <td className="px-5 py-3 font-medium text-foreground">{st.name}</td>
                          <td className="px-5 py-3 text-right">{st.sessions}</td>
                          <td className="px-5 py-3 text-right">{st.avgScore}%</td>
                          <td className="px-5 py-3 text-right">{st.firstScore}%</td>
                          <td className="px-5 py-3 text-right">{st.lastScore}%</td>
                          <td
                            className={`px-5 py-3 text-right font-semibold ${
                              st.delta > 0
                                ? "text-emerald-600"
                                : st.delta < 0
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {st.delta >= 0 ? `+${st.delta}` : st.delta}%
                          </td>
                          <td className="px-5 py-3 text-right">{st.minutes}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Item analysis table */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-border">
                <h2 className="text-base font-semibold text-foreground">
                  Question Analysis (flagged items first)
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Flags activate at 5+ attempts. <code>check_answer_key</code> means most students picked the same non-keyed option.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 text-left">Question</th>
                      <th className="px-5 py-3 text-right">Difficulty</th>
                      <th className="px-5 py-3 text-right">Attempts</th>
                      <th className="px-5 py-3 text-right">% Correct</th>
                      <th className="px-5 py-3 text-left">Flags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.items.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground text-xs">
                          No reviewed bank questions in this topic yet.
                        </td>
                      </tr>
                    ) : (
                      report.items.map((it) => (
                        <tr key={it.id}>
                          <td className="px-5 py-3 max-w-md">{it.content}</td>
                          <td className="px-5 py-3 text-right">{it.difficulty.toFixed(2)}</td>
                          <td className="px-5 py-3 text-right">{it.attempts}</td>
                          <td className="px-5 py-3 text-right">{pct(it.pctCorrect)}</td>
                          <td className="px-5 py-3">
                            {it.flags.length === 0 ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {it.flags.map((f) => (
                                  <span
                                    key={f}
                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  >
                                    {f}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
