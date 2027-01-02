"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import api from "@/lib/axios";
import MainLayout from "@/app/components/MainLayout";
import {
  User,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Monitor,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  LogOut,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "profile" | "appearance" | "security";

interface ConsentStatus {
  enforcementEnabled: boolean;
  active: boolean;
  signedAt: string | null;
  formVersion: string | null;
}

function formatError(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(" ");
  return msg || fallback;
}

export default function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [consent, setConsent] = useState<ConsentStatus | null>(null);

  const [name, setName] = useState(user?.name || "");
  const [gradeLevel, setGradeLevel] = useState(user?.gradeLevel || "");
  const [cognitiveLevel, setCognitiveLevel] = useState(user?.cognitiveLevel || "TEEN");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!user || user.role !== "STUDENT") return;
    let cancelled = false;
    api
      .get<ConsentStatus>("/consent/me")
      .then((res) => {
        if (!cancelled) setConsent(res.data);
      })
      .catch(() => {
        if (!cancelled) setConsent(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await api.patch("/users/profile", {
        name: name.trim(),
        gradeLevel: gradeLevel.trim(),
        cognitiveLevel,
      });
      await refreshUser();
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setMessage({ type: "error", text: formatError(err, "Failed to update profile.") });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8 || newPassword.length > 72) {
      setMessage({ type: "error", text: "Password must be between 8 and 72 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      await api.patch("/users/profile", { password: newPassword });
      setMessage({ type: "success", text: "Password updated successfully." });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setMessage({ type: "error", text: formatError(err, "Failed to update password.") });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-primary/10 rounded-2xl">
          <SettingsIcon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground text-sm">Manage your account preferences and security.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Navigation Sidebar */}
        <div className="w-full md:w-64 space-y-1">
          {[
            { id: "profile", label: "Profile", icon: User },
            { id: "appearance", label: "Appearance", icon: Moon },
            { id: "security", label: "Security & Consent", icon: Shield },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setMessage(null);
                setActiveTab(tab.id as Tab);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
          <div className="pt-4 mt-4 border-t border-border">
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-all text-left"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-card border border-border rounded-3xl p-6 md:p-8 shadow-sm h-fit">
          {message && (
            <div
              role={message.type === "error" ? "alert" : "status"}
              className={cn(
                "flex items-center gap-3 p-4 rounded-2xl mb-6 text-sm",
                message.type === "success"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              {message.text}
            </div>
          )}

          {activeTab === "profile" && (
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-semibold">Full Name</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={user?.name || "Your display name"}
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-semibold">Email Address</label>
                  <input
                    type="email"
                    value={user?.email || ""}
                    disabled
                    className="flex h-11 w-full rounded-xl border border-input bg-muted px-4 py-2 text-sm cursor-not-allowed"
                  />
                  <p className="text-[11px] text-muted-foreground">Email cannot be changed.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <label className="text-sm font-semibold">Grade Level</label>
                    <select
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">Select Grade</option>
                      {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                        <option key={g} value={g.toString()}>
                          Grade {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-semibold">Level</label>
                    <select
                      value={cognitiveLevel}
                      onChange={(e) => setCognitiveLevel(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="CHILD">Child (Simplified)</option>
                      <option value="TEEN">Teen (Standard)</option>
                      <option value="ADULT">Adult (Advanced)</option>
                    </select>
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 h-11 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Changes
              </button>
            </form>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Theme</h3>
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => setTheme("light")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border transition-all",
                    theme === "light" ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted",
                  )}
                >
                  <Sun className={cn("h-6 w-6", theme === "light" ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-xs font-medium">Light</span>
                </button>
                <button
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border transition-all",
                    theme === "dark" ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted",
                  )}
                >
                  <Moon className={cn("h-6 w-6", theme === "dark" ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-xs font-medium">Dark</span>
                </button>
                <button
                  onClick={() => setTheme("system")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border transition-all",
                    theme === "system" ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted",
                  )}
                >
                  <Monitor className={cn("h-6 w-6", theme === "system" ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-xs font-medium">System</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-8">
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Change Password
                </h3>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">New Password (8–72 characters)</label>
                    <input
                      type="password"
                      minLength={8}
                      maxLength={72}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium">Confirm New Password</label>
                    <input
                      type="password"
                      minLength={8}
                      maxLength={72}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading || !newPassword}
                  className="w-full flex items-center justify-center gap-2 h-11 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                  Update Password
                </button>
              </form>

              <div className="pt-6 border-t border-border space-y-3">
                <p className="text-sm font-semibold">Account Role &amp; Status</p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold">
                    Role: {user?.role || "—"}
                  </span>
                  {user?.role === "STUDENT" && consent && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold",
                        consent.active
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                      )}
                    >
                      {consent.active ? (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Consent Active{consent.formVersion ? ` (${consent.formVersion})` : ""}
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Consent Needed
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
