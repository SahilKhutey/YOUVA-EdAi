"use client";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { demoLoginsEnabled } from "@/lib/features.mjs";
import ThemeToggle from "@/app/components/ThemeToggle";

export default function RegisterPage() {
  const { register, login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const showDemos = demoLoginsEnabled(process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      await register(email, password, name, gradeLevel);
    } catch (err: unknown) {
      const response = (err as { response?: { status?: number; data?: { message?: string | string[] } } })?.response;
      const status = response?.status;
      const serverMsg = response?.data?.message;
      if (!response) {
        setError("Cannot reach the server. Please check your connection and try again.");
      } else if (status === 429) {
        setError("Too many registration attempts. Please wait a minute and try again.");
      } else if (Array.isArray(serverMsg)) {
        setError(serverMsg.join(" "));
      } else {
        setError(serverMsg || "Registration failed. Please check your details and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-background font-sans text-foreground">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex w-1/2 bg-card relative flex-col justify-between p-16 border-r border-border">
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 mb-12 group">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <Sparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors">
              Youva EdAi
            </span>
          </Link>

          <div className="max-w-md space-y-6">
            <h1 className="text-5xl font-semibold tracking-tight text-foreground leading-[1.1]">
              Start practicing <br />
              <span className="text-primary">at your own pace</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Create a student account to practice teacher-reviewed questions with clear
              explanations and consent-aware privacy controls.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-sm text-muted-foreground">
          <span>© 2026 Youva EdAi</span>
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <Link href="/#features" className="hover:text-primary transition-colors">
            Features
          </Link>
        </div>
      </div>

      {/* Right Side - Register Form */}
      <div className="relative w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-8 bg-background">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <Link href="/" className="lg:hidden text-xs font-medium text-muted-foreground hover:text-foreground">
            Home
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-[400px] max-w-full space-y-7 p-8 sm:p-10 clay-card">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-foreground">
              Create account
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              to get started with Youva EdAi
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-destructive/10 text-destructive text-sm font-medium border border-destructive/30"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-xs font-medium text-foreground mb-1.5">
                  Full name (optional)
                </label>
                <input
                  id="name"
                  type="text"
                  maxLength={100}
                  autoComplete="name"
                  className="w-full h-12 px-4 clay-input text-sm focus:outline-none"
                  placeholder="Alex Student"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-medium text-foreground mb-1.5">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="w-full h-12 px-4 clay-input text-sm focus:outline-none"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-foreground mb-1.5">
                  Password (8+ characters)
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  className="w-full h-12 px-4 clay-input text-sm focus:outline-none"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="gradeLevel" className="block text-xs font-medium text-foreground mb-1.5">
                  Grade level (optional)
                </label>
                <input
                  id="gradeLevel"
                  type="text"
                  maxLength={20}
                  className="w-full h-12 px-4 clay-input text-sm focus:outline-none"
                  placeholder="e.g. 8"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Public sign-up creates student accounts only. Teacher and admin accounts are created by the administrator.
              </p>
            </div>

            <div className="flex flex-col gap-4 pt-2">
              <div className="flex justify-between items-center w-full gap-3">
                <Link
                  href="/auth/login"
                  className="text-sm font-medium text-primary hover:underline py-2 px-1"
                >
                  Sign in instead
                </Link>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center px-7 py-2.5 h-11 clay-btn text-sm font-semibold focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>
              </div>

              {showDemos && (
                <>
                  <div className="relative mt-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border"></div>
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-card px-2 text-muted-foreground">Or try a demo</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-1">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={async () => {
                        try {
                          setLoading(true);
                          await login("student@test.com", "password123");
                        } catch {
                          setError("Demo account login failed.");
                          setLoading(false);
                        }
                      }}
                      className="flex items-center justify-center h-10 px-4 rounded-xl border border-border bg-muted text-sm font-medium text-foreground hover:bg-muted/80"
                    >
                      Demo Student
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={async () => {
                        try {
                          setLoading(true);
                          await login("teacher@test.com", "password123");
                        } catch {
                          setError("Demo account login failed.");
                          setLoading(false);
                        }
                      }}
                      className="flex items-center justify-center h-10 px-4 rounded-xl border border-border bg-muted text-sm font-medium text-foreground hover:bg-muted/80"
                    >
                      Demo Teacher
                    </button>
                  </div>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
