'use client';

import { useState, useEffect } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, Send, AlertCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface WorksheetQuestion {
    id: string;
    type: string;
    points: number;
    content: string;
    options?: string | null;
}

interface Worksheet {
    id: string;
    title: string;
    questions: WorksheetQuestion[];
}

export default function StudentWorksheetPage() {
    const { user } = useAuth();
    const params = useParams();
    const router = useRouter();
    const worksheetId = params.id as string;

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [worksheet, setWorksheet] = useState<Worksheet | null>(null);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        api.get<Worksheet>(`/classroom/worksheet/${worksheetId}`)
            .then((res) => {
                if (!cancelled) setWorksheet(res.data);
            })
            .catch((err) => {
                if (!cancelled) setError(getApiErrorMessage(err, 'Worksheet could not be loaded.'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [user, worksheetId]);

    const handleAnswerChange = (questionId: string, value: string) => {
        setAnswers(prev => ({ ...prev, [questionId]: value }));
    };

    const handleSubmit = async () => {
        if (!worksheet) return;
        setSubmitting(true);
        setError(null);
        const payload = {
            answers: Object.entries(answers).map(([questionId, studentAnswer]) => ({
                questionId,
                studentAnswer,
            })),
        };
        try {
            const res = await api.post<{ id: string }>(`/classroom/worksheet/${worksheetId}/submit`, payload);
            router.push(`/dashboard/student/worksheet/result/${res.data.id}`);
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to submit worksheet.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <MainLayout>
        <div className="max-w-4xl mx-auto p-6 sm:p-8 pb-32 space-y-6">
            {loading ? (
                <div className="min-h-[40vh] flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            ) : !worksheet ? (
                <EmptyState
                    icon={FileText}
                    title="Worksheet not found"
                    description={error || 'This worksheet could not be found or you do not have access.'}
                />
            ) : (
                <>
                    <div className="text-center space-y-2">
                        <span className="bg-primary/10 text-primary font-semibold px-3.5 py-1 rounded-full text-xs tracking-wider uppercase inline-block">
                            Assigned Worksheet
                        </span>
                        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">{worksheet.title}</h1>
                        <p className="text-muted-foreground text-sm flex justify-center items-center gap-2">
                            <FileText className="w-4 h-4" />
                            {worksheet.questions.length} Questions
                        </p>
                    </div>

                    {error && (
                        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <div className="space-y-6">
                        {worksheet.questions.map((q, i) => {
                            let options: string[] = [];
                            try {
                                if (q.options) options = JSON.parse(q.options);
                            } catch {
                                options = [];
                            }
                            return (
                                <motion.div
                                    key={q.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="bg-card rounded-2xl border border-border shadow-sm p-6 space-y-4"
                                >
                                    <div className="flex justify-between items-center gap-2">
                                        <span className="font-bold text-primary flex items-center gap-2 text-sm">
                                            <span className="bg-primary/10 w-7 h-7 rounded-full flex items-center justify-center">{i + 1}</span>
                                            {q.type.replace('_', ' ')}
                                        </span>
                                        <span className="text-xs font-semibold bg-muted text-muted-foreground px-2.5 py-1 rounded-lg border border-border">
                                            {q.points} pt{q.points > 1 ? 's' : ''}
                                        </span>
                                    </div>

                                    <p className="text-lg font-semibold text-foreground leading-relaxed">{q.content}</p>

                                    {q.type === 'MCQ' && options.length > 0 ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {options.map((opt, idx) => {
                                                const isSelected = answers[q.id] === opt;
                                                return (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => handleAnswerChange(q.id, opt)}
                                                        className={`text-left p-4 rounded-xl border-2 font-medium transition-all ${
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 text-primary'
                                                                : 'border-border hover:border-primary/40 bg-background text-foreground'
                                                        }`}
                                                    >
                                                        <span className="inline-block w-6 font-bold opacity-60">{String.fromCharCode(65 + idx)}.</span> {opt}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <textarea
                                            rows={4}
                                            placeholder="Type your answer here..."
                                            value={answers[q.id] || ''}
                                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                            className="w-full p-4 rounded-xl border border-border bg-background text-foreground outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                                        />
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
                        <div className="text-sm text-muted-foreground flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-500" />
                            Answered {Object.keys(answers).length} / {worksheet.questions.length}
                        </div>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={submitting || Object.keys(answers).length < worksheet.questions.length}
                            className="bg-primary text-primary-foreground px-8 py-3 rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            {submitting ? 'Submitting...' : 'Submit Worksheet'}
                        </button>
                    </div>
                </>
            )}
        </div>
        </MainLayout>
    );
}
