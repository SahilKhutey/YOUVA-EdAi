'use client';

import { useState } from 'react';
import MainLayout from '@/app/components/MainLayout';
import { PageHeader } from '@/components/ui/page-header';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error.mjs';
import { Loader2, Wand2, BookOpen, Layers, Clock, Target, AlertCircle } from 'lucide-react';

export default function ContentGenInputPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        customTopic: '',
        type: 'LESSON_PLAN',
        difficulty: 'INTERMEDIATE',
        targetDuration: 45,
        learningObjective: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await api.post('/content-gen/generate', formData);
            if (res.data?.draftId) {
                router.push(`/dashboard/teacher/content-gen/review/${res.data.draftId}`);
            } else {
                setError('No draft ID was returned. Ensure AI features are enabled on the server.');
            }
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to generate content. Ensure AI features are enabled on the server.'));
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
        <div className="max-w-4xl mx-auto p-6 sm:p-8 space-y-6">
            <PageHeader
                title="AI Content Studio"
                description="Generate optional structured draft curriculum items when AI features are enabled."
                icon={Wand2}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Analytics Hub', href: '/dashboard/teacher/analytics' },
                    { label: 'AI Content Studio' },
                ]}
            />

            {error && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            <div className="bg-card rounded-2xl border border-border shadow-sm p-6 md:p-8">
                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* Topic Input */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-muted-foreground" />
                            Target Subject / Topic
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g., Photosynthesis, Python For-Loops..."
                            value={formData.customTopic}
                            onChange={e => setFormData({ ...formData, customTopic: e.target.value })}
                            className="w-full p-3 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Type Selection */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                <Layers className="w-4 h-4 text-muted-foreground" />
                                Content Type
                            </label>
                            <select
                                value={formData.type}
                                onChange={e => setFormData({ ...formData, type: e.target.value })}
                                className="w-full p-3 rounded-lg border border-border bg-muted/40 text-foreground outline-none"
                            >
                                <option value="LESSON_PLAN">Lesson Plan</option>
                                <option value="WORKSHEET">Worksheet</option>
                                <option value="QUIZ">Quiz / Assessment</option>
                                <option value="HOMEWORK">Homework Set</option>
                            </select>
                        </div>

                        {/* Difficulty */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-muted-foreground">Target Difficulty</label>
                            <select
                                value={formData.difficulty}
                                onChange={e => setFormData({ ...formData, difficulty: e.target.value })}
                                className="w-full p-3 rounded-lg border border-border bg-muted/40 text-foreground outline-none"
                            >
                                <option value="BEGINNER">Beginner</option>
                                <option value="INTERMEDIATE">Intermediate</option>
                                <option value="ADVANCED">Advanced</option>
                            </select>
                        </div>

                        {/* Duration */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                Duration (Mins)
                            </label>
                            <input
                                type="number"
                                min="5" max="180"
                                value={formData.targetDuration}
                                onChange={e => setFormData({ ...formData, targetDuration: parseInt(e.target.value) || 45 })}
                                className="w-full p-3 rounded-lg border border-border bg-muted/40 text-foreground outline-none"
                            />
                        </div>
                    </div>

                    {/* Objective Input */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold flex items-center gap-2 text-foreground">
                            <Target className="w-4 h-4 text-muted-foreground" />
                            Specific Learning Objective (Bloom&apos;s Taxonomy Constraints applied automatically)
                        </label>
                        <textarea
                            required
                            rows={3}
                            placeholder="Students will be able to analyze the impact of [X] on [Y]..."
                            value={formData.learningObjective}
                            onChange={e => setFormData({ ...formData, learningObjective: e.target.value })}
                            className="w-full p-3 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                        />
                    </div>

                    <div className="pt-4 border-t border-border flex justify-end">
                        <button
                            type="submit"
                            disabled={loading || !formData.customTopic || !formData.learningObjective}
                            className="bg-primary text-primary-foreground px-8 py-3 rounded-xl font-medium inline-flex items-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                            {loading ? `Generating ${formData.type.replace('_', ' ')}...` : 'Generate Content'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
        </MainLayout>
    );
}
