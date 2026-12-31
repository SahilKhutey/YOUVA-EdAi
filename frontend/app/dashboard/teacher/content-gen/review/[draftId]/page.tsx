'use client';

import { useState, useEffect } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, CheckCircle, Save, Edit, RefreshCw, AlertCircle } from 'lucide-react';

interface DraftSection {
    title?: string;
    content?: string;
    durationMins?: number;
}

interface DraftItem {
    question?: string;
    options?: string[];
    correctAnswer?: string;
    explanation?: string;
}

interface DraftContent {
    title?: string;
    sections?: DraftSection[];
    items?: DraftItem[];
}

interface DraftRecord {
    id: string;
    type: string;
    content: string;
    bloomsTaxonomyLevel?: string;
    learningObjective?: string;
}

export default function ReviewPanelPage() {
    const { draftId } = useParams();
    const { user } = useAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [draft, setDraft] = useState<DraftRecord | null>(null);
    const [contentObj, setContentObj] = useState<DraftContent | null>(null);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isPublished, setIsPublished] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        api.get<DraftRecord[]>('/content-gen/drafts')
            .then((res) => {
                if (cancelled) return;
                const currentDraft = (res.data || []).find((d) => d.id === draftId) ?? null;
                if (currentDraft) {
                    setDraft(currentDraft);
                    setContentObj(JSON.parse(currentDraft.content));
                }
            })
            .catch((err) => {
                if (!cancelled) setError(getApiErrorMessage(err, 'Failed to load content draft.'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [draftId, user]);

    const handlePublish = async () => {
        setIsPublishing(true);
        setError(null);
        try {
            await api.put(`/content-gen/publish/${draftId}`, { overrides: contentObj });
            setIsPublished(true);
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to publish draft.'));
        } finally {
            setIsPublishing(false);
        }
    };

    return (
        <MainLayout>
        <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
            <PageHeader
                title="Human Review Panel"
                description={draft ? `Review and edit this ${draft.type.replace('_', ' ')} before publishing.` : 'Review generated content drafts before publishing.'}
                icon={Edit}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'AI Content Studio', href: '/dashboard/teacher/content-gen' },
                    { label: 'Review Draft' },
                ]}
                actions={
                    draft && !isPublished ? (
                        <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
                                <Save className="w-3.5 h-3.5" /> Draft
                            </span>
                            <button
                                type="button"
                                onClick={handlePublish}
                                disabled={isPublishing}
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-sm font-semibold transition disabled:opacity-50"
                            >
                                {isPublishing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                Approve &amp; Publish
                            </button>
                        </div>
                    ) : undefined
                }
            />

            {error && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex justify-center items-center min-h-[40vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            ) : isPublished && draft ? (
                <div className="bg-card p-10 rounded-2xl border border-border text-center shadow-sm max-w-md mx-auto">
                    <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-foreground mb-2">Content Published!</h2>
                    <p className="text-muted-foreground mb-6">
                        The {draft.type.toLowerCase().replace('_', ' ')} is now saved as published.
                    </p>
                    <button
                        type="button"
                        onClick={() => router.push('/dashboard/teacher/content-gen')}
                        className="bg-primary text-primary-foreground px-6 py-2.5 rounded-xl font-medium w-full hover:bg-primary/90"
                    >
                        Create More Content
                    </button>
                </div>
            ) : !draft || !contentObj ? (
                <EmptyState
                    icon={Edit}
                    title="Draft not found"
                    description="This content draft does not exist, could not be loaded, or you are not authorized to view it."
                />
            ) : (
                <>
                    <div className="bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 px-4 py-3 rounded-xl text-sm font-medium flex flex-wrap items-center gap-2">
                        <span className="bg-amber-500/20 px-2 py-0.5 rounded text-xs font-semibold">Bloom&apos;s Focus</span>
                        <span>
                            Optimized for <strong>{draft.bloomsTaxonomyLevel}</strong>. Objective: &ldquo;{draft.learningObjective}&rdquo;
                        </span>
                    </div>

                    <div className="bg-card rounded-2xl border border-border shadow-sm p-6 sm:p-8 space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Document Title</label>
                            <input
                                type="text"
                                value={contentObj.title || ''}
                                onChange={e => setContentObj({ ...contentObj, title: e.target.value })}
                                className="w-full text-2xl font-bold bg-transparent text-foreground border-b border-border focus:border-primary outline-none pb-2"
                            />
                        </div>

                        {draft.type === 'LESSON_PLAN' && contentObj.sections && (
                            <div className="space-y-4">
                                {contentObj.sections.map((sec, idx) => (
                                    <div key={idx} className="p-5 border border-border rounded-xl bg-muted/30 space-y-2">
                                        <div className="flex items-center justify-between gap-3">
                                            <input
                                                className="text-lg font-bold bg-transparent text-foreground outline-none flex-1 focus:text-primary"
                                                value={sec.title || ''}
                                                onChange={e => {
                                                    const newArr = [...(contentObj.sections ?? [])];
                                                    newArr[idx] = { ...newArr[idx], title: e.target.value };
                                                    setContentObj({ ...contentObj, sections: newArr });
                                                }}
                                            />
                                            <span className="text-xs font-semibold text-muted-foreground bg-card px-2 py-1 rounded border border-border">
                                                {sec.durationMins || 10} Mins
                                            </span>
                                        </div>
                                        <textarea
                                            className="w-full bg-card text-foreground p-3 rounded-lg border border-border outline-none resize-y min-h-[100px] text-sm leading-relaxed"
                                            value={sec.content || ''}
                                            onChange={e => {
                                                const newArr = [...(contentObj.sections ?? [])];
                                                newArr[idx] = { ...newArr[idx], content: e.target.value };
                                                setContentObj({ ...contentObj, sections: newArr });
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {(draft.type === 'QUIZ' || draft.type === 'WORKSHEET' || draft.type === 'HOMEWORK') && contentObj.items && (
                            <div className="space-y-4">
                                {contentObj.items.map((item, idx) => (
                                    <div key={idx} className="p-5 border border-border rounded-xl bg-muted/30 space-y-4">
                                        <span className="text-xs font-bold uppercase text-primary block tracking-wider">Question {idx + 1}</span>
                                        <textarea
                                            className="w-full text-base font-medium bg-card text-foreground border border-border outline-none resize-none p-3 rounded-lg"
                                            value={item.question || ''}
                                            rows={2}
                                            onChange={e => {
                                                const newArr = [...(contentObj.items ?? [])];
                                                newArr[idx] = { ...newArr[idx], question: e.target.value };
                                                setContentObj({ ...contentObj, items: newArr });
                                            }}
                                        />

                                        {item.options && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {item.options.map((opt, optIdx) => (
                                                    <div key={optIdx} className="flex items-center gap-3">
                                                        <div className={`w-4 h-4 rounded-full border shrink-0 ${opt === item.correctAnswer ? 'bg-emerald-500 border-emerald-500' : 'border-border bg-card'}`} />
                                                        <input
                                                            className="flex-1 bg-card text-foreground border border-border p-2 rounded-lg text-sm outline-none w-full"
                                                            value={opt}
                                                            onChange={e => {
                                                                const newArr = [...(contentObj.items ?? [])];
                                                                const opts = [...(newArr[idx].options ?? [])];
                                                                opts[optIdx] = e.target.value;
                                                                const nextCorrect = opt === item.correctAnswer ? e.target.value : item.correctAnswer;
                                                                newArr[idx] = { ...newArr[idx], options: opts, correctAnswer: nextCorrect };
                                                                setContentObj({ ...contentObj, items: newArr });
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                                            <label className="text-xs font-bold text-primary block mb-1">Explanation / Answer Key Logic</label>
                                            <textarea
                                                className="w-full bg-transparent text-sm text-foreground outline-none resize-y min-h-[60px]"
                                                value={item.explanation || ''}
                                                onChange={e => {
                                                    const newArr = [...(contentObj.items ?? [])];
                                                    newArr[idx] = { ...newArr[idx], explanation: e.target.value };
                                                    setContentObj({ ...contentObj, items: newArr });
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
        </MainLayout>
    );
}
