'use client';

import { useState } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { PageHeader } from '@/components/ui/page-header';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, BookOpen, Clock, Target, Play, Sparkles, LayoutDashboard, BrainCog, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface LessonStep {
    id: string;
    order: number;
    type: string;
    title: string;
    durationMinutes: number;
    content: string;
}

interface LessonPlan {
    id: string;
    subject: string;
    topicName: string;
    learningObjective: string;
    steps: LessonStep[];
}

export default function LessonBuilderPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [lessonPlan, setLessonPlan] = useState<LessonPlan | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        subject: '',
        topicName: '',
        studentLevel: 'TEEN',
        learningObjective: '',
        durationMinutes: 45,
        preferredMethod: 'Interactive Visuals'
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setNotice(null);
        try {
            const res = await api.post<LessonPlan>('/classroom/lesson-plan/generate', formData);
            if (res.data?.id) {
                setLessonPlan(res.data);
            } else {
                setError('No lesson plan was returned.');
            }
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to generate lesson plan. Ensure backend AI service is enabled.'));
        } finally {
            setLoading(false);
        }
    };

    const handlePublish = async () => {
        if (!lessonPlan) return;
        setLoading(true);
        setError(null);
        try {
            await api.put(`/classroom/lesson-plan/${lessonPlan.id}/publish`);
            setNotice('Lesson plan published.');
            router.push('/dashboard/teacher/classes');
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to publish lesson plan.'));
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
                title="AI Lesson Builder"
                description="Generate optional structured lesson plans for live classrooms."
                icon={Sparkles}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Classes', href: '/dashboard/teacher/classes' },
                    { label: 'Lesson Builder' },
                ]}
            />

            {error && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}
            {notice && (
                <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
                    {notice}
                </div>
            )}

            <AnimatePresence mode="wait">
                {!lessonPlan ? (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="bg-card rounded-2xl border border-border shadow-sm p-6 sm:p-8"
                    >
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <BookOpen className="w-4 h-4 text-primary" /> Subject
                                    </label>
                                    <input type="text" required placeholder="e.g. Physics" value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground focus:ring-2 focus:ring-primary/20 outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <LayoutDashboard className="w-4 h-4 text-primary" /> Topic
                                    </label>
                                    <input type="text" required placeholder="e.g. Newton's Laws" value={formData.topicName} onChange={e => setFormData({ ...formData, topicName: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground focus:ring-2 focus:ring-primary/20 outline-none" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-foreground">Student Level</label>
                                    <select value={formData.studentLevel} onChange={e => setFormData({ ...formData, studentLevel: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none">
                                        <option value="CHILD">Child (Ages 7-12)</option>
                                        <option value="TEEN">Teen (Ages 13-17)</option>
                                        <option value="ADULT">Adult</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <Clock className="w-4 h-4 text-primary" /> Duration (Mins)
                                    </label>
                                    <input type="number" min="15" max="180" value={formData.durationMinutes} onChange={e => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 45 })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                        <BrainCog className="w-4 h-4 text-primary" /> Preferred Method
                                    </label>
                                    <select value={formData.preferredMethod} onChange={e => setFormData({ ...formData, preferredMethod: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground outline-none">
                                        <option value="Interactive Visuals">Interactive Visuals</option>
                                        <option value="Socratic Questioning">Socratic Questioning</option>
                                        <option value="Problem Based">Problem Based</option>
                                        <option value="Theory First">Theory First</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                    <Target className="w-4 h-4 text-primary" /> Learning Objective
                                </label>
                                <textarea required rows={3} placeholder="Master the 3 laws of motion and solve basic problems..." value={formData.learningObjective} onChange={e => setFormData({ ...formData, learningObjective: e.target.value })} className="w-full p-3 rounded-xl border border-border bg-muted/40 text-foreground focus:ring-2 focus:ring-primary/20 outline-none resize-none" />
                            </div>

                            <div className="pt-4 border-t border-border flex justify-end">
                                <button type="submit" disabled={loading} className="bg-primary text-primary-foreground px-8 py-3 rounded-xl font-semibold inline-flex items-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                    {loading ? 'Generating Lesson...' : 'Generate Lesson Plan'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                ) : (
                    <motion.div key="preview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="bg-card rounded-2xl border border-border shadow-sm p-6 flex flex-wrap gap-4 justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-bold text-foreground">{lessonPlan.subject}: {lessonPlan.topicName}</h2>
                                <p className="text-muted-foreground mt-1 text-sm">{lessonPlan.learningObjective}</p>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setLessonPlan(null)} className="px-5 py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted font-medium">Discard</button>
                                <button type="button" onClick={handlePublish} disabled={loading} className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold inline-flex items-center gap-2">
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                                    Publish Lesson Plan
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {lessonPlan.steps.map((step) => (
                                <div key={step.id} className="bg-card rounded-2xl border border-border shadow-sm p-6 space-y-3">
                                    <div className="flex flex-wrap justify-between items-start gap-2">
                                        <div>
                                            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                                                Step {step.order} · {step.type}
                                            </span>
                                            <h3 className="text-lg font-bold mt-2 text-foreground">{step.title}</h3>
                                        </div>
                                        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 bg-muted px-2.5 py-1 rounded-lg">
                                            <Clock className="w-3.5 h-3.5" /> {step.durationMinutes} min
                                        </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{step.content}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
        </MainLayout>
    );
}
