"use client";

import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";
import api from "@/lib/axios";
import MainLayout from "@/app/components/MainLayout";
import { ShieldCheck, ShieldAlert } from "lucide-react";

interface StatsData {
  currentLevel: number;
  totalXp: number;
  currentStreak: number;
  nextLevelXp: number;
  progressPercentage: number;
}

interface BadgeItem {
  name: string;
  description: string;
  icon: string;
}

interface ConsentStatus {
  enforcementEnabled: boolean;
  active: boolean;
  signedAt: string | null;
  formVersion: string | null;
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [consent, setConsent] = useState<ConsentStatus | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.allSettled([
      api.get<StatsData>("/gamification/stats"),
      api.get<BadgeItem[]>("/gamification/badges"),
      user.role === "STUDENT" ? api.get<ConsentStatus>("/consent/me") : Promise.resolve(null),
    ]).then(([statsRes, badgesRes, consentRes]) => {
      if (cancelled) return;
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (badgesRes.status === "fulfilled") setBadges(badgesRes.value.data || []);
      if (consentRes.status === "fulfilled" && consentRes.value) setConsent(consentRes.value.data);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (password && (password.length < 8 || password.length > 72)) {
      setMessage({ ok: false, text: "Password must be between 8 and 72 characters." });
      return;
    }
    setSaving(true);
    try {
      const payload: { name?: string; password?: string } = {};
      if (name.trim()) payload.name = name.trim();
      if (password) payload.password = password;

      await api.patch("/users/profile", payload);
      await refreshUser();
      setPassword("");
      setMessage({ ok: true, text: "Profile updated successfully." });
    } catch (error) {
      const msg = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setMessage({
        ok: false,
        text: Array.isArray(msg) ? msg.join(" ") : msg || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-foreground">Your Profile</h1>
          {user?.role === "STUDENT" && consent && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                consent.active
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
            >
              {consent.active ? (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Guardian Consent Active
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  Guardian Consent Required
                </>
              )}
            </span>
          )}
        </div>

        <div className="bg-card shadow-sm rounded-2xl p-6 border border-border">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground">
                Email (cannot be changed)
              </label>
              <input
                type="text"
                disabled
                value={user?.email || ""}
                className="mt-1 block w-full rounded-xl border border-input bg-muted text-muted-foreground sm:text-sm px-3 py-2 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground">Display Name</label>
              <input
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-input bg-background text-foreground sm:text-sm px-3 py-2"
                placeholder={user?.name || "Your Name"}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground">
                New Password (optional, 8–72 characters)
              </label>
              <input
                type="password"
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-input bg-background text-foreground sm:text-sm px-3 py-2"
                placeholder="Leave blank to keep current password"
              />
            </div>

            {message && (
              <p
                role={message.ok ? "status" : "alert"}
                className={`text-sm font-medium ${message.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex justify-center rounded-xl bg-primary py-2.5 px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Gamification Section */}
        <div className="bg-card shadow-sm rounded-2xl p-6 border border-border">
          <h2 className="text-2xl font-bold text-foreground mb-6">Your Learning Journey</h2>

          {stats ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-muted p-4 rounded-xl flex flex-col items-center justify-center border border-border">
                <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider mb-1">
                  Current Level
                </span>
                <span className="text-4xl font-black text-primary">{stats.currentLevel}</span>
              </div>
              <div className="bg-muted p-4 rounded-xl flex flex-col items-center justify-center border border-border">
                <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider mb-1">
                  Total XP
                </span>
                <span className="text-4xl font-black text-secondary">{stats.totalXp}</span>
              </div>
              <div className="bg-muted p-4 rounded-xl flex flex-col items-center justify-center border border-border">
                <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider mb-1">
                  Current Streak
                </span>
                <span className="text-4xl font-black text-orange-500">{stats.currentStreak}d</span>
              </div>
            </div>
          ) : (
            <div className="text-muted-foreground text-center py-4">Loading stats...</div>
          )}

          {stats && (
            <div className="mb-8 p-4 bg-muted/50 rounded-xl border border-border">
              <div className="flex justify-between items-end mb-2">
                <div className="text-sm font-medium text-foreground">
                  Progress to Level {stats.currentLevel + 1}
                </div>
                <div className="text-xs text-muted-foreground">
                  {Math.max(0, stats.nextLevelXp - stats.totalXp)} XP needed
                </div>
              </div>
              <div className="w-full bg-border rounded-full h-3">
                <div
                  className="bg-primary h-3 rounded-full transition-all duration-1000"
                  style={{ width: `${stats.progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          <h3 className="text-xl font-bold text-foreground mb-4">Badges Earned</h3>
          {badges.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {badges.map((badge, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center justify-center p-4 bg-muted rounded-xl border border-border text-center"
                >
                  <div className="text-3xl mb-2">
                    {badge.icon === "star"
                      ? "⭐"
                      : badge.icon === "award"
                        ? "🏆"
                        : badge.icon === "flame"
                          ? "🔥"
                          : badge.icon === "flame-hot"
                            ? "☄️"
                            : "🏅"}
                  </div>
                  <div className="font-semibold text-sm text-foreground">{badge.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{badge.description}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-muted-foreground p-4 bg-muted rounded-xl border border-border text-center text-sm">
              You haven&apos;t earned any badges yet. Start practicing to earn some!
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
