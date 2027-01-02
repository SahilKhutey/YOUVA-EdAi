'use client';

import { useState } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { PageHeader } from '@/components/ui/page-header';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, Sparkles, Files, Layers, Cog, Play, FileText, Settings2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface WorksheetQuestion {
    id: string;
    order: number;
    type: string;
    points: number;
    content: string;
    options?: string | null;
    correctAnswer?: string;
    explanation?: string;
}

interface Worksheet {
    id: string;
    title: string;
    difficulty: string;
    questions: WorksheetQuestion[];
}

export default function WorksheetBuilderPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [worksheet, setWorksheet] = useState<Worksheet | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        topic: '',
        difficulty: 'INTERMEDIATE',
        numberOfQuestions: 5,
        questionTypes: ['MCQ', 'SHORT_ANSWER']
    });

    const typesAvailable = ['MCQ', 'SHORT_ANSWER', 'PROBLEM_SOLVING', 'REASONING'];

    const toggleType = (type: string) => {
        setFormData(prev => ({
            ...prev,
            questionTypes: prev.questionTypes.includes(type)
                ? prev.questionTypes.filter(t => t !== type)
                : [...prev.questionTypes, type]
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const res = await api.post<Worksheet>('/classroom/worksheet/generate', formData);
            if (res.data?.id) {
                setWorksheet(res.data);
            } else {
                setError('No worksheet was returned.');
            }
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to generate worksheet. Ensure backend AI service is enabled.'));
        } finally {
            setLoading(false);
        }
    };

    const handlePublish = async () => {
        if (!worksheet) return;
        setLoading(true);
        setError(null);
        try {
            await api.put(`/classroom/worksheet/${worksheet.id}/publish`);
            router.push('/dashboard/teacher/classes');
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to publish worksheet.'));
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return (
            <MainLayout>
                <div className="p-10 text-center"><Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" /></div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
        <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
            <PageHeader
                title="Worksheet Builder"
                description="Generate optional draft worksheets when AI features are enabled."
                icon={Files}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Classes', href: '/dashboard/teacher/classes' },
                    { label: 'Worksheet Builder' },
                ]}
            />

            {error && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            <AnimatePresence mode="wait">
                {!worksheet ? (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="bg-card rounded-2xl border border-border shadow-sm p-6 sm:p-8"
                    >
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <FileText className="w-4 h-4 text-primary" /> Topic / Concept
                                    </label>
                                    <input type="text" required placeholder="e.g. Balancing Chemical Equations" value={formData.topic} onChange={e => setFormData({ ...formData, topic: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none" />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <Layers className="w-4 h-4 text-primary" /> Difficulty
                                    </label>
                                    <select value={formData.difficulty} onChange={e => setFormData({ ...formData, difficulty: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none">
                                        <option value="BEGINNER">Beginner</option>
                                        <option value="INTERMEDIATE">Intermediate</option>
                                        <option value="ADVANCED">Advanced</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <Settings2 className="w-4 h-4 text-primary" /> Number of Questions
                                    </label>
                                    <input type="number" min="1" max="50" value={formData.numberOfQuestions} onChange={e => setFormData({ ...formData, numberOfQuestions: parseInt(e.target.value) || 5 })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                    <Cog className="w-4 h-4 text-primary" /> Include Question Types
                                </label>
                                <div className="flex flex-wrap gap-2.5">
                                    {typesAvailable.map(type => (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() => toggleType(type)}
                                            className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                                                formData.questionTypes.includes(type)
                                                    ? 'border-primary bg-primary/10 text-primary'
                                                    : 'border-border text-muted-foreground hover:text-foreground bg-card'
                                            }`}
                                        >
                                            {type.replace('_', ' ')}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-4 border-t border-border flex justify-end">
                                <button type="submit" disabled={loading} className="bg-primary text-primary-foreground px-8 py-3 rounded-xl font-semibold inline-flex items-center gap-2 hover:bg-primary/90 disabled:opacity-50">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                    {loading ? 'Generating Worksheet...' : 'Generate Worksheet'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                ) : (
                    <motion.div key="preview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="bg-card rounded-2xl border border-border shadow-sm p-6 flex flex-wrap gap-4 justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-bold text-foreground">{worksheet.title}</h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    {worksheet.difficulty} · {worksheet.questions.length} Questions
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setWorksheet(null)} className="px-5 py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted font-medium">Discard</button>
                                <button type="button" onClick={handlePublish} disabled={loading} className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold inline-flex items-center gap-2">
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                                    Publish Worksheet
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {worksheet.questions.map((q) => {
                                let options: string[] = [];
                                try {
                                    if (q.options) options = JSON.parse(q.options);
                                } catch {
                                    options = [];
                                }
                                return (
                                    <div key={q.id} className="bg-card rounded-2xl border border-border shadow-sm p-6 space-y-4">
                                        <div className="flex justify-between items-center gap-2">
                                            <span className="bg-primary/10 text-primary font-semibold px-3 py-1 rounded-lg text-xs">
                                                Question {q.order} · {q.type.replace('_', ' ')}
                                            </span>
                                            <span className="text-muted-foreground font-semibold text-xs bg-muted px-2.5 py-1 rounded-lg">
                                                {q.points} pts
                                            </span>
                                        </div>
                                        <p className="font-semibold text-base text-foreground">{q.content}</p>

                                        {options.length > 0 && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                                {options.map((opt, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`p-3 rounded-xl border text-sm font-medium ${
                                                            opt === q.correctAnswer
                                                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                                : 'border-border bg-muted/30 text-foreground'
                                                        }`}
                                                    >
                                                        {String.fromCharCode(65 + idx)}. {opt}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {q.explanation && (
                                            <div className="bg-amber-500/10 rounded-xl p-4 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-sm">
                                                <p className="font-semibold mb-1">Explanation / Rubric</p>
                                                <p className="opacity-90">{q.explanation}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
        </MainLayout>
    );
}
