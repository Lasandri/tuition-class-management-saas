import Link from "next/link";
import { db } from "@/db";
import { subscriptionPlans } from "@/db/schema";
import { PLAN_CODES } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const plans = await db.select().from(subscriptionPlans);
  const ordered = PLAN_CODES.map((code) => plans.find((p) => p.code === code)).filter(Boolean) as typeof plans;

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-xl font-bold text-indigo-600">TuitionMate</Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-indigo-600">Log in</Link>
            <Link href="/register" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="text-center text-4xl font-bold text-slate-900">Simple, transparent pricing</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
          Prices in Sri Lankan Rupees (LKR). Start free, upgrade anytime as your class grows. All paid plans include a
          14-day free trial.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-4">
          {ordered.map((plan) => {
            const features = JSON.parse(plan.features) as string[];
            const popular = plan.code === "pro";
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-6 ${popular ? "border-indigo-600 shadow-lg" : "border-slate-200"}`}
              >
                {popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                    Most Popular
                  </span>
                )}
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                <p className="mt-2">
                  <span className="text-3xl font-bold text-slate-900">
                    {Number(plan.priceMonthlyLkr) === 0 ? "Free" : `Rs ${Number(plan.priceMonthlyLkr).toLocaleString()}`}
                  </span>
                  {Number(plan.priceMonthlyLkr) > 0 && <span className="text-sm text-slate-500"> /month</span>}
                </p>
                {Number(plan.priceYearlyLkr) > 0 && (
                  <p className="text-xs text-slate-500">or Rs {Number(plan.priceYearlyLkr).toLocaleString()}/year</p>
                )}
                <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
                  {features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold ${
                    popular ? "bg-indigo-600 text-white hover:bg-indigo-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {Number(plan.priceMonthlyLkr) === 0 ? "Start Free" : "Start Trial"}
                </Link>
              </div>
            );
          })}
        </div>

        <div className="mx-auto mt-16 max-w-2xl text-center text-sm text-slate-500">
          <p>
            Payments are currently processed via bank transfer with manual verification (usually within 24 hours).
            Need an Institute plan with multiple teachers? <Link href="/register" className="text-indigo-600 underline">Contact us</Link> after signing up.
          </p>
        </div>
      </section>
    </div>
  );
}
