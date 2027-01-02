'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import dynamic from 'next/dynamic';
import api from '@/lib/axios';
import { Loader2, MonitorPlay, ChevronRight, CheckCircle2, FileText, Layers, LogOut } from 'lucide-react';
import VideoCall from '@/components/classroom/VideoCall';
import FeedbackModal from '@/components/shared/FeedbackModal';

const SharedWhiteboard = dynamic(() => import('@/components/classroom/SharedWhiteboard'), { ssr: false });

interface LessonStep {
    id: string;
    order: number;
    type: string;
    title: string;
    content?: string;
}

interface ClassroomSessionData {
    teacherId: string;
    currentStep: number;
    lessonPlan?: {
        subject: string;
        topicName: string;
        steps: LessonStep[];
    };
}

export default function ClassroomWorkspace() {
    const { user } = useAuth();
    const params = useParams();
    const router = useRouter();
    const sessionId = params.sessionId as string;

    const [socket, setSocket] = useState<Socket | null>(null);
    const [sessionData, setSessionData] = useState<ClassroomSessionData | null>(null);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        api.get<ClassroomSessionData>(`/classroom/session/${sessionId}`)
            .then((res) => {
                if (!cancelled) setSessionData(res.data);
            })
            .catch(() => {
                if (!cancelled) setSessionData(null);
            });

        // The server only accepts connections that carry the login token, and only for sessions you take part in.
        const newSocket = io(`${process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001'}`, {
            auth: { token: typeof window !== 'undefined' ? localStorage.getItem('token') : null },
        });

        newSocket.on('connect', () => {
            if (!cancelled) setSocket(newSocket);
            newSocket.emit('join-room', { sessionId });
        });

        return () => {
            cancelled = true;
            newSocket.disconnect();
        };
    }, [sessionId]);

    // Listen for step changes from teacher (must run before any early return)
    useEffect(() => {
        if (!socket) return;
        const handler = (stepIndex: number) => {
            setSessionData((prev) => (prev ? { ...prev, currentStep: stepIndex } : prev));
        };
        socket.on('change-step', handler);
        return () => { socket.off('change-step', handler); };
    }, [socket]);

    if (!user || !sessionData) return <div className="h-screen flex items-center justify-center bg-background"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    const isTeacher = user.id === sessionData.teacherId;
    const steps = sessionData.lessonPlan?.steps || [];
    const currentStepIndex = sessionData.currentStep - 1;
    const currentStepData = steps[currentStepIndex];

    const handleNextStep = () => {
        if (!socket) return;
        const nextIdx = currentStepIndex + 2; // +1 since it's 1-based index in DB
        if (nextIdx <= steps.length) {
            socket.emit('change-step', { sessionId, stepIndex: nextIdx });
            setSessionData({ ...sessionData, currentStep: nextIdx });
        }
    };

    return (
        <div className="flex h-screen bg-background overflow-hidden text-foreground">
            {/* Left Sidebar - Learning Flow */}
            <div className="w-[340px] bg-card border-r border-border flex flex-col z-10 shadow-sm">
                <div className="p-6 border-b border-border bg-primary/5 shrink-0">
                    <h2 className="font-bold text-xl text-foreground flex items-center gap-2">
                        <MonitorPlay className="w-6 h-6 text-primary" />
                        Live Classroom
                    </h2>
                    <p className="text-sm font-medium text-muted-foreground mt-2 line-clamp-2">{sessionData.lessonPlan?.subject}: {sessionData.lessonPlan?.topicName}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {steps.map((step: LessonStep, idx: number) => {
                        const isActive = idx === currentStepIndex;
                        const isPast = idx < currentStepIndex;
                        return (
                            <div key={step.id} className={`relative flex gap-4 ${isActive ? 'opacity-100' : isPast ? 'opacity-60' : 'opacity-40 hover:opacity-100 transition-opacity'}`}>
                                <div className="flex flex-col items-center">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm z-10 transition-colors ${isActive ? 'bg-primary text-primary-foreground ring-4 ring-primary/20 shadow-sm' : isPast ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                                        {isPast ? <CheckCircle2 className="w-4 h-4" /> : step.order}
                                    </div>
                                    {idx !== steps.length - 1 && <div className={`w-0.5 h-full absolute top-8 left-4 -z-0 ${isPast ? 'bg-emerald-500' : 'bg-border'}`}></div>}
                                </div>
                                <div className={`flex-1 pb-6 ${isActive ? 'pt-1' : 'pt-2'}`}>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">{step.type}</span>
                                    <h4 className={`font-bold leading-tight ${isActive ? 'text-primary text-base' : 'text-foreground text-sm'}`}>{step.title}</h4>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {isTeacher && (
                    <div className="p-6 border-t border-border bg-card shrink-0">
                        <button type="button" onClick={handleNextStep} disabled={currentStepIndex >= steps.length - 1} className="w-full bg-primary text-primary-foreground font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50">
                            Next Stage <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                )}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
                {/* Top Info Bar */}
                <div className="bg-card rounded-2xl shadow-sm border border-border py-5 px-6 flex justify-between items-center shrink-0">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <span className="bg-primary/10 text-primary text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wider uppercase border border-primary/20">{currentStepData?.type || 'Waiting'}</span>
                            <span className="text-sm font-medium text-muted-foreground">Step {currentStepData?.order || 0} of {steps.length}</span>
                        </div>
                        <h2 className="text-2xl font-bold text-foreground tracking-tight">{currentStepData?.title || 'Waiting for Teacher to Start...'}</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        {isTeacher && (
                            <span className="hidden md:inline-flex text-xs font-semibold text-muted-foreground bg-muted px-3 py-2 rounded-xl border border-border">
                                You are leading this session
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => setIsFeedbackOpen(true)}
                            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors ${isTeacher ? 'text-destructive bg-destructive/10 hover:bg-destructive/20' : 'text-foreground bg-muted hover:bg-muted/80'}`}
                        >
                            <LogOut className="w-4 h-4" /> {isTeacher ? 'End Session' : 'Leave Class'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 flex min-h-0 gap-6">
                    {/* Whiteboard */}
                    <div className="flex-[2_2_0%] rounded-2xl shadow-sm border border-border overflow-hidden relative group bg-card">
                        <SharedWhiteboard socket={socket} sessionId={sessionId} />
                    </div>

                    {/* Video and Content */}
                    <div className="flex-1 flex flex-col gap-6 min-w-[340px]">
                        <div className="h-72 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-border bg-slate-900 relative">
                            <VideoCall socket={socket} sessionId={sessionId} isTeacher={isTeacher} />
                        </div>

                        <div className="flex-1 bg-card rounded-2xl shadow-sm border border-border p-6 overflow-y-auto relative">
                            <div className="sticky top-0 bg-card/90 backdrop-blur-md pb-4 border-b border-border mb-4 z-10 flex items-center justify-between">
                                <h3 className="font-bold text-foreground flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-primary" /> Context &amp; Materials
                                </h3>
                            </div>
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                                {currentStepData?.content ? (
                                    <p className="whitespace-pre-wrap">{currentStepData.content}</p>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground mt-12">
                                        <Layers className="w-12 h-12 mb-4 opacity-40 text-primary" />
                                        <p className="font-semibold text-foreground">No supplementary content for this stage.</p>
                                        <p className="text-xs text-muted-foreground mt-1">Focus on the whiteboard and live discussion.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <FeedbackModal
                isOpen={isFeedbackOpen}
                onClose={() => router.push(isTeacher ? '/dashboard/teacher/analytics' : '/dashboard')}
                sessionId={sessionId}
                context={isTeacher ? 'POST_SESSION_TEACHER' : 'POST_SESSION_STUDENT'}
                title={isTeacher ? "Session Complete" : "How was class?"}
                subtitle={isTeacher ? "Share quick feedback about this live session." : "Rate your learning experience."}
            />
        </div>
    );
}
