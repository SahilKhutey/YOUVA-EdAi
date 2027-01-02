"use client";

import { useState, useEffect } from "react";
import MainLayout from "@/app/components/MainLayout";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import api from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/api-error.mjs";
import { AlertCircle, Check, CreditCard, Loader2 } from "lucide-react";

interface SubscriptionStatus {
  plan?: string;
  status?: string;
}

export default function SubscriptionPage() {
  const [currentPlan, setCurrentPlan] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get<SubscriptionStatus>("/subscription/status")
      .then((res) => {
        if (!cancelled) setCurrentPlan(res.data);
      })
      .catch(() => {
        if (!cancelled) setCurrentPlan(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpgrade = async () => {
    setError(null);
    setUpgrading(true);
    try {
      const res = await api.post<{ url?: string }>("/subscription/create-checkout-session", {
        plan: "premium",
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setError("Checkout is not configured on this server.");
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Billing is not enabled for this environment."));
    } finally {
      setUpgrading(false);
    }
  };

  const isPro = currentPlan?.plan === "PREMIUM" && currentPlan?.status === "ACTIVE";

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
        <PageHeader
          title="Subscription Plans"
          description="Billing is parked outside the current pilot scope; accounts run on the free tier."
          icon={CreditCard}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Subscription" },
          ]}
        />

        {error && (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="bg-card rounded-2xl shadow-sm border border-border flex flex-col justify-between overflow-hidden">
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-foreground">Free</h3>
                  {!isPro && <StatusBadge tone="info">Current</StatusBadge>}
                </div>
                <p className="text-sm text-muted-foreground mt-1">Pilot learning essentials</p>
                <div className="mt-6 flex items-baseline">
                  <span className="text-4xl font-extrabold text-foreground">$0</span>
                  <span className="text-muted-foreground ml-1">/mo</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-foreground">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Reviewed practice quizzes</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Basic progress tracking</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Consent &amp; privacy controls</li>
                </ul>
              </div>
              <div className="px-6 py-4 bg-muted/40 border-t border-border">
                <button disabled className="w-full bg-primary/10 text-primary font-semibold py-2.5 rounded-xl text-sm cursor-default">
                  {isPro ? "Included" : "Active Plan"}
                </button>
              </div>
            </div>

            <div className="bg-card rounded-2xl shadow-sm border border-primary/40 flex flex-col justify-between overflow-hidden">
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-foreground">Pro</h3>
                  <StatusBadge tone="neutral">Parked for MVP</StatusBadge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Requires Stripe configuration</p>
                <div className="mt-6 flex items-baseline">
                  <span className="text-4xl font-extrabold text-foreground">$9.99</span>
                  <span className="text-muted-foreground ml-1">/mo</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-foreground">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Extended analytics &amp; exports</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Optional AI study features (when enabled)</li>
                </ul>
              </div>
              <div className="px-6 py-4 bg-muted/40 border-t border-border">
                {isPro ? (
                  <button disabled className="w-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold py-2.5 rounded-xl text-sm cursor-default">
                    Active
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={upgrading}
                    onClick={handleUpgrade}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-2.5 rounded-xl text-sm transition disabled:opacity-50"
                  >
                    {upgrading ? "Checking billing..." : "Upgrade to Pro"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
