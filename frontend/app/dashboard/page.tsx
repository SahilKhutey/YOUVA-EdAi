"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import MainLayout from "@/app/components/MainLayout";
import ProgressCard from "@/app/components/dashboard/ProgressCard";
import Heatmap from "@/app/components/dashboard/Heatmap";
import UpcomingTests from "@/app/components/dashboard/UpcomingTests";
import AIRecommendations from "@/app/components/dashboard/AIRecommendations";
import RevisionWidget from "@/app/components/dashboard/RevisionWidget";
import StreakBanner from "@/app/components/dashboard/StreakBanner";
import AchievementShowcase from "@/app/components/dashboard/AchievementShowcase";
import GoalProgressWidget from "@/app/components/dashboard/GoalProgressWidget";
import AnnouncementBanner from "@/app/components/dashboard/AnnouncementBanner";
import SmartSchedule from "@/app/components/dashboard/SmartSchedule";
import { ShieldAlert, BookOpen, FileText } from "lucide-react";

import api from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import { aiMentorEnabled } from "@/lib/practice-errors.mjs";

interface ConsentStatus {
  enforcementEnabled: boolean;
  active: boolean;
  signedAt: string | null;
  formVersion: string | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [gamificationStats, setGamificationStats] = useState(null);
  const [weakTopics, setWeakTopics] = useState([]);
  const [upcomingTests, setUpcomingTests] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [consent, setConsent] = useState<ConsentStatus | null>(null);
  const aiOn = aiMentorEnabled(process.env.NEXT_PUBLIC_ENABLE_AI_MENTOR);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        const [statsRes, gamificationRes, weakRes, testsRes, recsRes, consentRes] =
          await Promise.allSettled([
            api.get("/analytics/dashboard-stats"),
            api.get("/gamification/stats"),
            api.get("/analytics/weak-topics"),
            api.get("/analytics/upcoming-tests"),
            api.get("/analytics/recommendations"),
            user.role === "STUDENT" ? api.get<ConsentStatus>("/consent/me") : Promise.resolve(null),
          ]);

        if (cancelled) return;
        if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
        if (gamificationRes.status === "fulfilled") setGamificationStats(gamificationRes.value.data);
        if (weakRes.status === "fulfilled") setWeakTopics(weakRes.value.data || []);
        if (testsRes.status === "fulfilled") setUpcomingTests(testsRes.value.data || []);
        if (recsRes.status === "fulfilled") setRecommendations(recsRes.value.data || []);
        if (consentRes.status === "fulfilled" && consentRes.value) setConsent(consentRes.value.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchDashboardData();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <MainLayout>
      <div className="p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-hover w-fit">
              Welcome back, {user?.name || (user?.role === "TEACHER" || user?.role === "ADMIN" ? "Teacher" : "Student")}!
            </h1>
            <p className="text-muted-foreground">
              Here is your daily learning overview.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/subjects"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Browse Subjects
            </Link>
            <Link
              href="/dashboard/mock-tests"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
            >
              <FileText className="h-4 w-4 text-primary" />
              Practice Quizzes
            </Link>
          </div>
        </div>

        {/* Consent Status Notice for Students */}
        {user?.role === "STUDENT" && consent?.enforcementEnabled && !consent.active && (
          <div
            role="status"
            className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-amber-800 dark:text-amber-200"
          >
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Parent / Guardian consent is needed before starting a quiz</p>
              <p className="text-xs opacity-90 mt-0.5">
                Please ask your teacher to record your signed consent form so adaptive practice unlocks for your account.
              </p>
            </div>
          </div>
        )}

        {/* ── Streak + Level Banner (loads independently) ── */}
        <StreakBanner />

        {/* ── Teacher Announcements ── */}
        <AnnouncementBanner />

        {loading ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            Loading dashboard...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* ── Left Column — span 8 ── */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <ProgressCard stats={stats} gamificationStats={gamificationStats} />
              <Heatmap topics={weakTopics} />
            </div>

            {/* ── Right Column — span 4 ── */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <SmartSchedule />
              <AchievementShowcase />
              <GoalProgressWidget />
              <RevisionWidget />
              {upcomingTests.length > 0 && <UpcomingTests tests={upcomingTests} />}
              {aiOn && recommendations.length > 0 && (
                <AIRecommendations recommendations={recommendations} />
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
