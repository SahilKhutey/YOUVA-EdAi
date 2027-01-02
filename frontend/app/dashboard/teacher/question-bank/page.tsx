"use client";

import { useCallback, useEffect, useState } from "react";
import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileJson,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

interface TopicSummary {
  id: string;
  title: string;
  description: string | null;
  order: number;
}

interface SubjectItem {
  id: string;
  name: string;
  description: string | null;
  topics: TopicSummary[];
}

interface BankQuestion {
  id: string;
  topicId: string;
  content: string;
  difficulty: number;
  options: string[];
  correctAnswer: string;
  explanation: string;
  answerCount: number;
}

function getApiError(err: unknown, fallback: string): string {
  const res = (err as { response?: { data?: { message?: string | string[]; errors?: string[] } } })
    ?.response?.data;
  if (Array.isArray(res?.errors) && res.errors.length > 0) {
    return `${res.message || fallback} ${res.errors.join(" · ")}`;
  }
  if (Array.isArray(res?.message)) return res.message.join(" ");
  return res?.message || fallback;
}

export default function QuestionBankPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create subject/topic forms
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectDesc, setNewSubjectDesc] = useState("");
  const [newTopicSubjectId, setNewTopicSubjectId] = useState("");
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicDesc, setNewTopicDesc] = useState("");
  const [creatingCurriculum, setCreatingCurriculum] = useState(false);

  // Single question form
  const [content, setContent] = useState("");
  const [options, setOptions] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [correctIdx, setCorrectIdx] = useState(0);
  const [difficulty, setDifficulty] = useState(0.5);
  const [explanation, setExplanation] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [reviewedBy, setReviewedBy] = useState("");
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Bulk JSON import
  const [importJson, setImportJson] = useState("");
  const [importing, setImporting] = useState(false);

  // Delete confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<BankQuestion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubjects = useCallback(async (preferTopicId?: string) => {
    try {
      const res = await api.get<SubjectItem[]>("/subjects");
      const list = res.data || [];
      setSubjects(list);
      setNewTopicSubjectId((prev) => prev || list[0]?.id || "");
      const allTopics = list.flatMap((s) => s.topics);
      setSelectedTopicId((prev) => {
        if (preferTopicId && allTopics.some((t) => t.id === preferTopicId)) return preferTopicId;
        if (prev && allTopics.some((t) => t.id === prev)) return prev;
        return allTopics[0]?.id || "";
      });
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Failed to load subjects.") });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadQuestions = useCallback(async (topicId: string) => {
    if (!topicId) {
      setQuestions([]);
      return;
    }
    setLoadingQuestions(true);
    try {
      const res = await api.get<BankQuestion[]>(`/practice/bank/${topicId}`);
      setQuestions(res.data || []);
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Failed to load topic questions.") });
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user || !isStaff) return;
    let cancelled = false;
    api
      .get<SubjectItem[]>("/subjects")
      .then((res) => {
        if (cancelled) return;
        const list = res.data || [];
        setSubjects(list);
        setNewTopicSubjectId((prev) => prev || list[0]?.id || "");
        const allTopics = list.flatMap((s) => s.topics);
        setSelectedTopicId((prev) =>
          prev && allTopics.some((t) => t.id === prev) ? prev : allTopics[0]?.id || "",
        );
      })
      .catch((err) => {
        if (!cancelled) setNotice({ type: "err", text: getApiError(err, "Failed to load subjects.") });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isStaff]);

  useEffect(() => {
    if (!user || !isStaff || !selectedTopicId) return;
    let cancelled = false;
    api
      .get<BankQuestion[]>(`/practice/bank/${selectedTopicId}`)
      .then((res) => {
        if (!cancelled) setQuestions(res.data || []);
      })
      .catch((err) => {
        if (!cancelled) setNotice({ type: "err", text: getApiError(err, "Failed to load topic questions.") });
      })
      .finally(() => {
        if (!cancelled) setLoadingQuestions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, isStaff, selectedTopicId]);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    setCreatingCurriculum(true);
    setNotice(null);
    try {
      const res = await api.post<SubjectItem>("/subjects", {
        name: newSubjectName.trim(),
        ...(newSubjectDesc.trim() ? { description: newSubjectDesc.trim() } : {}),
      });
      setNewSubjectName("");
      setNewSubjectDesc("");
      setNewTopicSubjectId(res.data.id);
      setNotice({ type: "ok", text: `Created subject "${res.data.name}".` });
      await loadSubjects();
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Could not create subject.") });
    } finally {
      setCreatingCurriculum(false);
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicSubjectId || !newTopicTitle.trim()) return;
    setCreatingCurriculum(true);
    setNotice(null);
    try {
      const res = await api.post<TopicSummary>(`/subjects/${newTopicSubjectId}/topics`, {
        title: newTopicTitle.trim(),
        ...(newTopicDesc.trim() ? { description: newTopicDesc.trim() } : {}),
      });
      setNewTopicTitle("");
      setNewTopicDesc("");
      setNotice({ type: "ok", text: `Created topic "${res.data.title}".` });
      await loadSubjects(res.data.id);
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Could not create topic.") });
    } finally {
      setCreatingCurriculum(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopicId) return;
    setNotice(null);
    const trimmedOpts = options.map((o) => o.trim());
    if (trimmedOpts.some((o) => !o)) {
      setNotice({ type: "err", text: "Please fill in all 4 answer options." });
      return;
    }
    if (!reviewed || !reviewedBy.trim()) {
      setNotice({
        type: "err",
        text: "You must confirm this question has been reviewed and enter the reviewer's name.",
      });
      return;
    }
    setSavingQuestion(true);
    try {
      await api.post(`/practice/bank/${selectedTopicId}`, {
        content: content.trim(),
        options: trimmedOpts,
        correctAnswer: trimmedOpts[correctIdx],
        difficulty: Number(difficulty),
        explanation: explanation.trim(),
        reviewed,
        reviewedBy: reviewedBy.trim(),
      });
      setContent("");
      setOptions(["", "", "", ""]);
      setCorrectIdx(0);
      setExplanation("");
      setReviewed(false);
      setNotice({ type: "ok", text: "Reviewed question added to the bank." });
      await loadQuestions(selectedTopicId);
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Could not save question.") });
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!deleteTarget) return;
    setNotice(null);
    setDeleting(true);
    try {
      await api.delete(`/practice/bank/questions/${deleteTarget.id}`);
      setNotice({ type: "ok", text: "Question removed from bank." });
      setDeleteTarget(null);
      await loadQuestions(selectedTopicId);
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Could not delete question.") });
    } finally {
      setDeleting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportJson(text);
    e.target.value = "";
  };

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJson.trim()) return;
    setNotice(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importJson);
    } catch {
      setNotice({ type: "err", text: "Invalid JSON syntax. Please check the file contents." });
      return;
    }
    setImporting(true);
    try {
      const res = await api.post<{
        topicId: string;
        topicTitle: string;
        subjectName: string;
        created: number;
        skipped: number;
      }>("/practice/bank/import", parsed);
      setImportJson("");
      setNotice({
        type: "ok",
        text: `Imported ${res.data.created} item(s) into "${res.data.subjectName} / ${res.data.topicTitle}" (${res.data.skipped} duplicate(s) skipped).`,
      });
      await loadSubjects(res.data.topicId);
      await loadQuestions(res.data.topicId);
    } catch (err) {
      setNotice({ type: "err", text: getApiError(err, "Item bank import failed.") });
    } finally {
      setImporting(false);
    }
  };

  const allTopics = subjects.flatMap((s) =>
    s.topics.map((t) => ({ id: t.id, title: t.title, subjectName: s.name })),
  );

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-8">
        <PageHeader
          title="Question Bank & Curriculum"
          description="Create subjects and topics, author reviewed questions, or import an item-bank JSON file."
          icon={BookOpen}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Analytics Hub", href: "/dashboard/teacher/analytics" },
            { label: "Question Bank" },
          ]}
        />

        {!authLoading && user && !isStaff ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">This page is only available to teachers and administrators.</p>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            Loading curriculum...
          </div>
        ) : (
          <>
            {notice && (
              <div
                role={notice.type === "err" ? "alert" : "status"}
                className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2 ${
                  notice.type === "ok"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {notice.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{notice.text}</span>
              </div>
            )}

            {/* Subject & Topic Creation */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleCreateSubject}
                className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" /> New Subject
                </h2>
                <input
                  type="text"
                  required
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="e.g. Mathematics"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                />
                <input
                  type="text"
                  value={newSubjectDesc}
                  onChange={(e) => setNewSubjectDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                />
                <button
                  type="submit"
                  disabled={creatingCurriculum || !newSubjectName.trim()}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  Create Subject
                </button>
              </form>

              <form
                onSubmit={handleCreateTopic}
                className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" /> New Topic
                </h2>
                <select
                  value={newTopicSubjectId}
                  onChange={(e) => setNewTopicSubjectId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                >
                  <option value="">Select subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  placeholder="e.g. One-Step Equations"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                />
                <input
                  type="text"
                  value={newTopicDesc}
                  onChange={(e) => setNewTopicDesc(e.target.value)}
                  placeholder="Topic description (optional)"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                />
                <button
                  type="submit"
                  disabled={creatingCurriculum || !newTopicSubjectId || !newTopicTitle.trim()}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  Create Topic
                </button>
              </form>
            </div>

            {/* Active Topic Selector + Questions List */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Reviewed Questions</h2>
                <select
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground min-w-[240px]"
                >
                  {allTopics.length === 0 && <option value="">No topics created yet</option>}
                  {allTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.subjectName} / {t.title}
                    </option>
                  ))}
                </select>
              </div>

              {loadingQuestions ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" /> Loading questions...
                </div>
              ) : questions.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No reviewed questions yet"
                  description="Add a reviewed question below or import a validated item-bank JSON file for this topic."
                />
              ) : (
                <div className="space-y-3">
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-border p-4 bg-muted/10 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-primary">Q{idx + 1}</span>
                          <StatusBadge tone="neutral">
                            Difficulty {q.difficulty.toFixed(2)}
                          </StatusBadge>
                          <span className="text-[11px] text-muted-foreground">
                            {q.answerCount} student answer{q.answerCount === 1 ? "" : "s"}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-foreground">{q.content}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                          {q.options.map((opt) => (
                            <div
                              key={opt}
                              className={`px-2.5 py-1.5 rounded-lg border ${
                                opt === q.correctAnswer
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold"
                                  : "border-border bg-card text-muted-foreground"
                              }`}
                            >
                              {opt}
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          <strong className="text-foreground">Explanation:</strong> {q.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={q.answerCount > 0}
                        onClick={() => setDeleteTarget(q)}
                        title={
                          q.answerCount > 0
                            ? "Questions with recorded student answers cannot be deleted"
                            : "Delete unused question"
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-destructive/30 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Single Question */}
            {selectedTopicId && (
              <form
                onSubmit={handleAddQuestion}
                className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" /> Add Reviewed Question
                </h2>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Question Text *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="e.g. Solve: x + 5 = 12"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={correctIdx === idx}
                        onChange={() => setCorrectIdx(idx)}
                        aria-label={`Mark option ${idx + 1} as correct`}
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => {
                          const next = [...options] as [string, string, string, string];
                          next[idx] = e.target.value;
                          setOptions(next);
                        }}
                        placeholder={`Option ${idx + 1}${correctIdx === idx ? " (Correct)" : ""}`}
                        className="flex-1 px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span>Difficulty</span>
                      <span className="text-primary font-bold">{difficulty.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={difficulty}
                      onChange={(e) => setDifficulty(parseFloat(e.target.value))}
                      className="w-full accent-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Reviewed By (Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewedBy}
                      onChange={(e) => setReviewedBy(e.target.value)}
                      placeholder={user?.name || "Reviewer full name"}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Explanation (shown to students after submission) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Step-by-step explanation..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-muted/30 text-foreground"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reviewed}
                    onChange={(e) => setReviewed(e.target.checked)}
                  />
                  I confirm this question, options, answer key, and explanation have been reviewed for student use.
                </label>

                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  {savingQuestion && <Loader2 className="h-4 w-4 animate-spin" />}
                  Add Question to Bank
                </button>
              </form>
            )}

            {/* Bulk JSON Import */}
            <form
              onSubmit={handleImportJson}
              className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <FileJson className="h-5 w-5 text-primary" /> Bulk JSON Import
                </h2>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-muted/40 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Load .json file
                  <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Paste or upload an item-bank JSON file matching{" "}
                <code>backend/content/item-bank/one-step-equations.SAMPLE.json</code>. Unreviewed items are rejected.
              </p>
              <textarea
                rows={6}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='{ "subject": "Mathematics", "topic": "One-Step Equations", "items": [ ... ] }'
                className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-border bg-muted/30 text-foreground"
              />
              <button
                type="submit"
                disabled={importing || !importJson.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {importing && <Loader2 className="h-4 w-4 animate-spin" />}
                Validate &amp; Import
              </button>
            </form>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete question?"
        description="This permanently removes the unused question from the bank. Questions with recorded student answers are protected."
        confirmLabel="Delete question"
        destructive
        busy={deleting}
        onConfirm={handleDeleteQuestion}
        onCancel={() => setDeleteTarget(null)}
      />
    </MainLayout>
  );
}
