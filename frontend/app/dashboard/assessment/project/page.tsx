"use client";

import { useState } from "react";
import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import api from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/api-error.mjs";
import { AlertCircle, CheckCircle2, FileText, UploadCloud, BrainCircuit, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

interface EvaluationResult {
    gradingResult: {
        logicScore: number;
        originalityScore: number;
        overallValidation: number;
        feedback: string;
    };
    mintedCredentialUrl?: string;
}

export default function ProjectAssessmentPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [submission, setSubmission] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<EvaluationResult | null>(null);

    const projectDetails = {
        title: "Sample Project Evaluation",
        prompt: "Write a short essay explaining a topic of your choice with clear reasoning and examples.",
        rubric: "Logic (40%), Originality (40%), Technical Accuracy (20%)",
        topicId: "physics-quantum-1",
    };

    const handleSubmit = async () => {
        if (!submission.trim()) return;
        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const assignRes = await api.post("/assessment-intelligence/assign", {
                userId: user?.id,
                topicId: projectDetails.topicId,
                prompt: projectDetails.prompt,
                gradingRubric: projectDetails.rubric,
            });
            const evalRes = await api.post(`/assessment-intelligence/evaluate/${assignRes.data.id}`, {
                submissionContent: submission,
            });
            setResult(evalRes.data);
        } catch (err) {
            setError(getApiErrorMessage(err, "Project evaluation is not available in this environment."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <MainLayout>
            <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
                <PageHeader
                    title="Project Assessment"
                    description="Optional AI-assisted evaluation. Parked outside the current MVP pilot."
                    icon={BrainCircuit}
                    breadcrumbs={[
                        { label: "Dashboard", href: "/dashboard" },
                        { label: "Project Assessment" },
                    ]}
                />

                {error && (
                    <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {error}
                    </div>
                )}

                <div className="clay-card p-6 md:p-8 space-y-6">
                    <div className="flex items-start gap-4 pb-6 border-b border-border">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-foreground">{projectDetails.title}</h2>
                            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                                {projectDetails.prompt}
                            </p>
                            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-semibold">
                                <BrainCircuit className="w-4 h-4" />
                                Rubric: {projectDetails.rubric}
                            </div>
                        </div>
                    </div>

                    {!result ? (
                        <div className="space-y-4">
                            <label className="block text-sm font-semibold text-foreground">Your Submission</label>
                            <textarea
                                value={submission}
                                onChange={(e) => setSubmission(e.target.value)}
                                placeholder="Paste your response here..."
                                className="w-full min-h-[260px] p-4 rounded-xl text-sm outline-none resize-y clay-input"
                            />

                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loading || !submission.trim()}
                                className="w-full sm:w-auto px-8 py-3 rounded-xl clay-btn font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Evaluating...
                                    </>
                                ) : (
                                    <>
                                        <UploadCloud className="w-5 h-5" />
                                        Submit for Evaluation
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="p-6 rounded-2xl bg-muted/40 border border-border space-y-6">
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                                <h3 className="text-2xl font-bold text-foreground">Evaluation Complete</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-card border border-border p-4 rounded-xl">
                                    <p className="text-xs font-bold text-muted-foreground uppercase">Logic Score</p>
                                    <p className="text-3xl font-bold text-foreground mt-1">
                                        {Math.round(result.gradingResult.logicScore * 100)}%
                                    </p>
                                </div>
                                <div className="bg-card border border-border p-4 rounded-xl">
                                    <p className="text-xs font-bold text-muted-foreground uppercase">Originality</p>
                                    <p className="text-3xl font-bold text-foreground mt-1">
                                        {Math.round(result.gradingResult.originalityScore * 100)}%
                                    </p>
                                </div>
                                <div className="bg-primary text-primary-foreground p-4 rounded-xl">
                                    <p className="text-xs font-bold opacity-80 uppercase">Overall</p>
                                    <p className="text-3xl font-bold mt-1">
                                        {Math.round(result.gradingResult.overallValidation * 100)}%
                                    </p>
                                </div>
                            </div>

                            <div className="bg-card border border-border p-5 rounded-xl text-sm text-foreground leading-relaxed">
                                <span className="font-bold block mb-1">Feedback:</span>
                                {result.gradingResult.feedback}
                            </div>

                            {result.mintedCredentialUrl && (
                                <button
                                    type="button"
                                    onClick={() => router.push("/dashboard/credentials")}
                                    className="px-4 py-2 rounded-xl border border-border bg-card text-foreground text-sm font-semibold hover:bg-muted"
                                >
                                    View Credentials
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </MainLayout>
    );
}
