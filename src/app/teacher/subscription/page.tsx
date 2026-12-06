"use client";

import { useEffect, useState } from "react";
import { Button, Card, Badge, Alert, Spinner } from "@/components/ui";

type Plan = {
  id: string;
  code: string;
  name: string;
  priceMonthlyLkr: string;
  priceYearlyLkr: string;
  maxStudents: number;
  maxClasses: number;
  features: string[];
};

type Subscription = {
  status: string;
  billingCycle: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  plan: Plan;
};

export default function SubscriptionPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function load() {
    fetch("/api/subscription/plans").then((r) => r.json()).then(setPlans);
    fetch("/api/subscription").then((r) => r.json()).then((d) => setSubscription(d.subscription));
  }

  useEffect(() => {
    load();
  }, []);

  async function requestUpgrade(planCode: string) {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode, billingCycle: "monthly" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit request");
        return;
      }
      setMessage(`Request submitted! ${data.instructions}`);
    } finally {
      setLoading(false);
    }
  }

  async function cancelSubscription() {
    if (!confirm("Cancel your subscription? It will remain active until the current period ends.")) return;
    const res = await fetch("/api/subscription/cancel", { method: "POST" });
    if (res.ok) {
      setMessage("Your subscription will be canceled at the end of the billing period.");
      load();
    }
  }

  if (!plans.length) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Subscription</h1>

      {message && <Alert kind="success">{message}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      {subscription && (
        <Card>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Current Plan: {subscription.plan.name}</h2>
            <Badge color={subscription.status === "active" || subscription.status === "trialing" ? "green" : "red"}>{subscription.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Renews/expires on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
            {subscription.cancelAtPeriodEnd && " (will move to Free plan after this date)"}
          </p>
          {subscription.plan.code !== "free" && !subscription.cancelAtPeriodEnd && (
            <Button variant="secondary" className="mt-3" onClick={cancelSubscription}>Cancel Subscription</Button>
          )}
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <Card key={p.id}>
            <h3 className="font-semibold text-slate-900">{p.name}</h3>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {Number(p.priceMonthlyLkr) === 0 ? "Free" : `Rs ${Number(p.priceMonthlyLkr).toLocaleString()}`}
              {Number(p.priceMonthlyLkr) > 0 && <span className="text-sm font-normal text-slate-500">/mo</span>}
            </p>
            <ul className="mt-3 space-y-1 text-xs text-slate-600">
              {p.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
            {subscription?.plan.code !== p.code && Number(p.priceMonthlyLkr) > 0 && (
              <Button className="mt-4 w-full" disabled={loading} onClick={() => requestUpgrade(p.code)}>
                Request Upgrade
              </Button>
            )}
            {subscription?.plan.code === p.code && (
              <p className="mt-4 text-center text-sm font-medium text-emerald-600">Current Plan</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
