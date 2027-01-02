import { useState, useEffect } from 'react';
import { TrendingUp, Clock, Award } from "lucide-react";
import api from '@/lib/axios';

interface ProgressCardProps {
  stats: {
    completionPercentage: number;
    weeklyStudyHours: number;
    aiConfidenceScore: number;
  } | null;
  gamificationStats?: {
    currentLevel: number;
    totalXp: number;
    currentStreak: number;
  } | null;
}

export default function ProgressCard({
  stats,
  gamificationStats: initialGamificationStats,
}: ProgressCardProps) {
  const [liveStats, setLiveStats] = useState(initialGamificationStats ?? null);

  useEffect(() => {
    if (initialGamificationStats) return;
    let cancelled = false;
    api
      .get('/gamification/stats')
      .then((res) => {
        if (!cancelled) setLiveStats(res.data);
      })
      .catch((e) => {
        console.error('Failed to fetch gamification stats:', e);
      });
    return () => {
      cancelled = true;
    };
  }, [initialGamificationStats]);

  if (!stats) return null;
  const currentStats = initialGamificationStats ?? liveStats;

  return (
    <div className="clay-card p-6 flex flex-col md:flex-row items-center justify-between relative overflow-hidden gap-6 md:gap-8">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10" />

      <div className="flex flex-col md:flex-row gap-8 z-10 w-full">
        {/* Completion % */}
        <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Completion
            </span>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-foreground">
            {stats.completionPercentage}%
          </div>
          <div className="w-full h-2 bg-muted rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-1000"
              style={{ width: `${stats.completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="hidden md:block w-px bg-border/60" />
        <div className="md:hidden h-px w-full bg-border/60" />

        {/* Weekly Hours */}
        <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Clock className="h-4 w-4 text-secondary" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Weekly Hours
            </span>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-foreground">
            {stats.weeklyStudyHours}
            <span className="text-xl text-muted-foreground font-medium">h</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Logged this week
          </p>
        </div>

        <div className="hidden md:block w-px bg-border/60" />
        <div className="md:hidden h-px w-full bg-border/60" />

        {/* Level & XP */}
        <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Award className="h-4 w-4 text-accent" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Level {currentStats?.currentLevel || 1}
            </span>
          </div>
          <div className="text-3xl md:text-4xl font-bold text-foreground">
            {currentStats?.totalXp || 0}{" "}
            <span className="text-xl text-muted-foreground font-medium">
              XP
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-xs font-medium px-2.5 py-0.5 bg-orange-500/10 text-orange-600 dark:text-orange-300 border border-orange-500/20 rounded-full w-fit">
              {currentStats?.currentStreak || 0} Day Streak
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
