'use client';

import { useState, useEffect } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, CheckCircle2, XCircle, Sparkles, ChevronLeft, Award, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface SubmissionAnswer {
    id: string;
    isCorrect: boolean;
    pointsAwarded: number;
    studentAnswer: string;
    feedback?: string | null;
    question: {
        content: string;
        type: string;
        points: number;
        correctAnswer?: string | null;
        explanation?: string | null;
    };
}

interface SubmissionResult {
    score?: number | null;
    answers: SubmissionAnswer[];
}

export default function WorksheetResultPage() {
    const { user } = useAuth();
    const params = useParams();
    const router = useRouter();
    const submissionId = params.submissionId as string;

    const [loading, setLoading] = useState(true);
    const [submission, setSubmission] = useState<SubmissionResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        api.get<SubmissionResult>(`/classroom/worksheet/submission/${submissionId}`)
            .then((res) => {
                if (!cancelled) setSubmission(res.data);
            })
            .catch((err) => {
                if (!cancelled) setError(getApiErrorMessage(err, 'Worksheet result could not be loaded.'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [user, submissionId]);

    const score = submission?.score ?? 0;
    const isPass = score >= 70;

    return (
        <MainLayout>
        <div className="max-w-4xl mx-auto p-6 sm:p-8 space-y-6">
            <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="font-medium text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
            >
                <ChevronLeft className="w-4 h-4" /> Back to Dashboard
            </button>

            {loading ? (
                <div className="min-h-[40vh] flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            ) : !submission ? (
                <EmptyState
                    icon={FileText}
                    title="Results not found"
                    description={error || 'This worksheet submission could not be found.'}
                />
            ) : (
                <>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`rounded-2xl border shadow-sm p-8 text-center ${
                            isPass
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-900 dark:text-emerald-100'
                                : 'bg-amber-500/15 border-amber-500/30 text-amber-900 dark:text-amber-100'
                        }`}
                    >
                        <Award className="w-14 h-14 mx-auto mb-3 opacity-90" />
                        <h1 className="text-4xl font-extrabold mb-1">{score.toFixed(0)}%</h1>
                        <p className="text-sm opacity-90">
                            {isPass ? 'Strong work on this worksheet.' : 'Review the explanations below and try again.'}
                        </p>
                    </motion.div>

                    <h2 className="text-xl font-bold text-foreground">Detailed Feedback</h2>

                    <div className="space-y-4">
                        {submission.answers.map((ans, i) => {
                            const q = ans.question;
                            const correct = ans.isCorrect;

                            return (
                                <div
                                    key={ans.id}
                                    className={`bg-card rounded-2xl border shadow-sm p-6 space-y-4 ${
                                        correct ? 'border-emerald-500/30' : 'border-destructive/30'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-2">
                                        <span className={`font-semibold text-sm flex items-center gap-2 ${correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                                            {correct ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                                            Question {i + 1}
                                        </span>
                                        <span className="text-xs font-semibold bg-muted text-muted-foreground px-2.5 py-1 rounded-lg">
                                            {ans.pointsAwarded} / {q.points} pts
                                        </span>
                                    </div>

                                    <p className="text-base font-semibold text-foreground">{q.content}</p>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-muted/40 rounded-xl p-4 border border-border">
                                            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Your Answer</p>
                                            <p className="text-sm font-medium text-foreground">{ans.studentAnswer}</p>
                                        </div>
                                        {!correct && (
                                            <div className="bg-emerald-500/10 rounded-xl p-4 border border-emerald-500/25">
                                                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider mb-1">Expected Answer</p>
                                                <p className="text-sm font-medium text-foreground">{q.correctAnswer || q.explanation}</p>
                                            </div>
                                        )}
                                    </div>

                                    {ans.feedback && (
                                        <div className="bg-primary/5 rounded-xl p-4 border border-primary/20 flex gap-3 text-foreground">
                                            <Sparkles className="w-5 h-5 mt-0.5 text-primary shrink-0" />
                                            <div className="text-sm">
                                                <p className="font-semibold mb-0.5">Feedback</p>
                                                <p className="text-muted-foreground">{ans.feedback}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
        </MainLayout>
    );
}
