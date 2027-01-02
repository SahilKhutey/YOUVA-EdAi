"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { demoLoginsEnabled } from "@/lib/features.mjs";
import ThemeToggle from "@/app/components/ThemeToggle";

function LoginForm() {
  const { login } = useAuth();
  const searchParams = useSearchParams();
  const sessionExpired = searchParams.get("expired") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const showDemos = demoLoginsEnabled(process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      const response = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
      const status = response?.status;
      const serverMsg = response?.data?.message;
      if (!response) {
        setError("Cannot reach the server. Please check your connection and try again.");
      } else if (status === 429) {
        setError("Too many login attempts. Please wait a minute and try again.");
      } else if (typeof serverMsg === "string" && serverMsg.toLowerCase().includes("locked")) {
        setError("Account is temporarily locked due to repeated failed attempts. Please try again later.");
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError("");
    setIsLoading(true);
    try {
      await login(demoEmail, "password123");
    } catch {
      setError("Demo account login failed. Please sign in with your assigned account.");
    } finally {
      setIsLoading(false);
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

          <div className="w-[448px] max-w-full space-y-6">
            <h1 className="text-5xl font-semibold tracking-tight text-foreground leading-[1.1]">
              Adaptive practice <br />
              <span className="text-primary">guided by teachers</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Sign in to continue teacher-reviewed practice quizzes, track topic mastery,
              and stay connected with your class.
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

      {/* Right Side - Login Form */}
      <div className="relative w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-8 bg-background">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <Link href="/" className="lg:hidden text-xs font-medium text-muted-foreground hover:text-foreground">
            Home
          </Link>
          <ThemeToggle />
        </div>

        <div className="w-[400px] max-w-full space-y-7 p-8 sm:p-10 clay-card">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-foreground">Sign in</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              to continue to Youva EdAi
            </p>
          </div>

          {sessionExpired && !error && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-200 text-sm font-medium border border-amber-500/30"
            >
              Your session expired. Please sign in again.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-destructive/10 text-destructive text-sm font-medium border border-destructive/30"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-4">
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
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="w-full h-12 px-4 clay-input text-sm focus:outline-none"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Forgot your password? Ask your teacher or administrator to reset your account.
            </p>

            <div className="flex flex-col gap-4 pt-2">
              <div className="flex justify-between items-center w-full gap-3">
                <Link
                  href="/auth/register"
                  className="text-sm font-medium text-primary hover:underline py-2 px-1"
                >
                  Create account
                </Link>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex items-center justify-center px-7 py-2.5 h-11 clay-btn text-sm font-semibold focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Signing in..." : "Sign in"}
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
                      disabled={isLoading}
                      onClick={() => handleDemoLogin("student@test.com")}
                      className="flex items-center justify-center h-10 px-4 rounded-xl border border-border bg-muted text-sm font-medium text-foreground hover:bg-muted/80 disabled:opacity-70"
                    >
                      Demo Student
                    </button>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleDemoLogin("teacher@test.com")}
                      className="flex items-center justify-center h-10 px-4 rounded-xl border border-border bg-muted text-sm font-medium text-foreground hover:bg-muted/80 disabled:opacity-70"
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

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
