"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getApiErrorMessage } from "@/lib/api-error.mjs";
import {
  AlertCircle,
  Loader2,
  Megaphone,
  Pin,
  PinOff,
  PlusCircle,
  Trash2,
  X,
} from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
  author: { name: string | null };
}

export default function TeacherAnnouncementsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api
      .get<Announcement[]>("/announcements")
      .then((res) => {
        if (!cancelled) setItems(res.data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, "Failed to load announcements."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<Announcement>("/announcements", {
        title: title.trim(),
        body: body.trim(),
        isPinned,
      });
      setItems((prev) => [res.data, ...prev]);
      setTitle("");
      setBody("");
      setIsPinned(false);
      setShowForm(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to publish announcement."));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/announcements/${deleteTarget.id}`);
      setItems((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete announcement."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto p-6 sm:p-8 space-y-6">
        <PageHeader
          title="Announcements"
          description="Share updates and reminders with students."
          icon={Megaphone}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Analytics Hub", href: "/dashboard/teacher/analytics" },
            { label: "Announcements" },
          ]}
          actions={
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              {showForm ? <X className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
              {showForm ? "Cancel" : "New Announcement"}
            </button>
          }
        />

        {error && (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleCreate} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">New Announcement</h2>
            <div>
              <label htmlFor="ann-title" className="text-xs font-medium text-foreground mb-1 block">
                Title *
              </label>
              <input
                id="ann-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>

            <div>
              <label htmlFor="ann-body" className="text-xs font-medium text-foreground mb-1 block">
                Message *
              </label>
              <textarea
                id="ann-body"
                required
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your announcement here..."
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded"
                />
                <Pin className="h-4 w-4 text-primary" />
                Pin to top
              </label>
              <button
                type="submit"
                disabled={submitting || !title.trim() || !body.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Megaphone className="h-4 w-4" />}
                Publish
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No announcements yet"
            description="Publish a notice to share updates, quiz schedules, or reminders with your class."
          />
        ) : (
          <div className="space-y-3">
            {items.map((a) => (
              <div
                key={a.id}
                className={`bg-card border rounded-2xl p-5 shadow-sm ${
                  a.isPinned ? "border-primary/40 bg-primary/5" : "border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl shrink-0 ${a.isPinned ? "bg-primary/10" : "bg-muted"}`}>
                    {a.isPinned ? (
                      <Pin className="h-4 w-4 text-primary" />
                    ) : (
                      <PinOff className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-foreground">{a.title}</p>
                      {a.isPinned && <StatusBadge tone="info">Pinned</StatusBadge>}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {a.body}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(a)}
                    title="Delete announcement"
                    aria-label={`Delete announcement ${a.title}`}
                    className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete announcement?"
        description={`"${deleteTarget?.title ?? ""}" will be removed for all students.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </MainLayout>
  );
}
