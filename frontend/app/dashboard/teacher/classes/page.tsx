"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import MainLayout from "@/app/components/MainLayout";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import {
  Users,
  Plus,
  UserPlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  BookOpen,
  Trash2,
  UserMinus,
} from "lucide-react";

interface EnrolledStudent {
  id: string;
  name: string | null;
  email: string;
}

interface TeacherClass {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string | null;
  enrollments: { student: EnrolledStudent }[];
}

function getApiErr(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(" ");
  return msg || fallback;
}

export default function TeacherClassesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [className, setClassName] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const [gradeLevel, setGradeLevel] = useState("");
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [enrollInputs, setEnrollInputs] = useState<Record<string, string>>({});
  const [enrollStatus, setEnrollStatus] = useState<
    Record<string, { busy: boolean; type?: "ok" | "err"; text?: string }>
  >({});

  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";

  const fetchClasses = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get("/teacher/classes");
      setClasses(res.data || []);
    } catch (err: unknown) {
      setError(getApiErr(err, "Failed to load classes."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login");
      return;
    }
    if (user && isStaff) {
      fetchClasses();
    } else if (!authLoading && user && !isStaff) {
      setLoading(false);
    }
  }, [authLoading, user, isStaff, router, fetchClasses]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim() || !subject.trim()) return;
    setCreating(true);
    setCreateMessage(null);
    try {
      await api.post("/teacher/classes", {
        name: className.trim(),
        subject: subject.trim(),
        ...(gradeLevel.trim() ? { gradeLevel: gradeLevel.trim() } : {}),
      });
      setClassName("");
      setGradeLevel("");
      setCreateMessage({ type: "ok", text: "Class created." });
      await fetchClasses();
    } catch (err: unknown) {
      setCreateMessage({
        type: "err",
        text: getApiErr(err, "Failed to create class."),
      });
    } finally {
      setCreating(false);
    }
  };

  const handleEnroll = async (e: React.FormEvent, classId: string) => {
    e.preventDefault();
    const raw = (enrollInputs[classId] || "").trim();
    if (!raw) return;

    const emails = raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (emails.length === 0) return;

    setEnrollStatus((p) => ({ ...p, [classId]: { busy: true } }));
    try {
      await api.post(`/teacher/classes/${classId}/enroll`, { emails });
      setEnrollInputs((p) => ({ ...p, [classId]: "" }));
      setEnrollStatus((p) => ({
        ...p,
        [classId]: {
          busy: false,
          type: "ok",
          text: `Enrolled ${emails.length} student account${emails.length === 1 ? "" : "s"}.`,
        },
      }));
      await fetchClasses();
    } catch (err: unknown) {
      setEnrollStatus((p) => ({
        ...p,
        [classId]: {
          busy: false,
          type: "err",
          text: getApiErr(
            err,
            "Could not enroll students. Confirm each email belongs to an existing student account.",
          ),
        },
      }));
    }
  };

  const handleRemoveStudent = async (classId: string, studentId: string, studentName: string) => {
    if (!window.confirm(`Remove ${studentName} from this class?`)) return;
    setEnrollStatus((p) => ({ ...p, [classId]: { busy: true } }));
    try {
      await api.delete(`/teacher/classes/${classId}/students/${studentId}`);
      setEnrollStatus((p) => ({
        ...p,
        [classId]: { busy: false, type: "ok", text: `Removed ${studentName} from class.` },
      }));
      await fetchClasses();
    } catch (err: unknown) {
      setEnrollStatus((p) => ({
        ...p,
        [classId]: {
          busy: false,
          type: "err",
          text: getApiErr(err, "Failed to remove student."),
        },
      }));
    }
  };

  const handleDeleteClass = async (classId: string, name: string) => {
    if (!window.confirm(`Delete class "${name}"? Student accounts and quiz history are kept.`)) return;
    setError(null);
    try {
      await api.delete(`/teacher/classes/${classId}`);
      await fetchClasses();
    } catch (err: unknown) {
      setError(getApiErr(err, "Failed to delete class."));
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-xl">
              <Users className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Classes &amp; Roster
              </h1>
              <p className="text-sm text-muted-foreground">
                Create a class and enroll student accounts so they appear in your analytics and consent controls.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/teacher/analytics"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            Analytics Hub
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {!authLoading && user && !isStaff ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">This page is only available to teachers and administrators.</p>
          </div>
        ) : (
          <>
            {/* Create class card */}
            <form
              onSubmit={handleCreateClass}
              className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-foreground">Create Class</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="className" className="block text-xs font-medium text-foreground mb-1">
                    Class Name *
                  </label>
                  <input
                    id="className"
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="e.g. Grade 8 Math - Group A"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label htmlFor="classSubject" className="block text-xs font-medium text-foreground mb-1">
                    Subject *
                  </label>
                  <input
                    id="classSubject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Mathematics"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label htmlFor="classGrade" className="block text-xs font-medium text-foreground mb-1">
                    Grade Level (optional)
                  </label>
                  <input
                    id="classGrade"
                    type="text"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {createMessage ? (
                  <p
                    role="status"
                    className={`text-xs font-medium flex items-center gap-1.5 ${
                      createMessage.type === "ok"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive"
                    }`}
                  >
                    {createMessage.type === "ok" ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    {createMessage.text}
                  </p>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={creating || !className.trim() || !subject.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Class
                </button>
              </div>
            </form>

            {error && (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-2.5 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm">Loading classes...</p>
              </div>
            ) : classes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-base font-semibold text-foreground">No classes yet</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Create your first class above, then enroll student accounts by email.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {classes.map((cls) => {
                  const st = enrollStatus[cls.id];
                  return (
                    <div
                      key={cls.id}
                      className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm"
                    >
                      <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
                        <div>
                          <h3 className="text-base font-semibold text-foreground">{cls.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {cls.subject}
                            {cls.gradeLevel ? ` · Grade ${cls.gradeLevel}` : ""} ·{" "}
                            {cls.enrollments.length} student{cls.enrollments.length === 1 ? "" : "s"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteClass(cls.id, cls.name)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-destructive/30 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete Class
                        </button>
                      </div>

                      <div className="p-6 space-y-5">
                        {/* Enroll form */}
                        <form onSubmit={(e) => handleEnroll(e, cls.id)} className="space-y-2">
                          <label className="block text-xs font-medium text-foreground">
                            Enroll existing student accounts by email (comma or newline separated)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={enrollInputs[cls.id] || ""}
                              onChange={(e) =>
                                setEnrollInputs((p) => ({ ...p, [cls.id]: e.target.value }))
                              }
                              placeholder="student1@school.example, student2@school.example"
                              className="flex-1 px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                            <button
                              type="submit"
                              disabled={st?.busy || !(enrollInputs[cls.id] || "").trim()}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0"
                            >
                              {st?.busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <UserPlus className="h-3.5 w-3.5" />
                              )}
                              Enroll Students
                            </button>
                          </div>
                          {st?.text && (
                            <p
                              role="status"
                              className={`text-xs font-medium ${
                                st.type === "ok"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-destructive"
                              }`}
                            >
                              {st.text}
                            </p>
                          )}
                        </form>

                        {/* Enrolled list */}
                        {cls.enrollments.length === 0 ? (
                          <p className="text-xs text-muted-foreground">
                            No students enrolled in this class yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                            {cls.enrollments.map(({ student }) => (
                              <div
                                key={student.id}
                                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">
                                    {student.name || "Student"}
                                  </p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {student.email}
                                  </p>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <Link
                                    href={`/dashboard/teacher/analytics/student/${student.id}`}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                  >
                                    Manage Student
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveStudent(cls.id, student.id, student.name || student.email)
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive transition-colors"
                                    title="Remove student from class"
                                  >
                                    <UserMinus className="h-3.5 w-3.5" />
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
}
