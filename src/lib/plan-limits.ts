// Central place describing what each subscription plan unlocks.
// The backend is the single source of truth for these limits — the
// frontend must never decide access on its own.

export const PLAN_CODES = ["free", "basic", "pro", "institute"] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const DEFAULT_PLANS: Record<
  PlanCode,
  {
    name: string;
    priceMonthlyLkr: number;
    priceYearlyLkr: number;
    maxStudents: number;
    maxClasses: number;
    features: string[];
  }
> = {
  free: {
    name: "Free",
    priceMonthlyLkr: 0,
    priceYearlyLkr: 0,
    maxStudents: 20,
    maxClasses: 2,
    features: ["Up to 20 students", "1-2 classes", "Basic attendance", "Basic student records"],
  },
  basic: {
    name: "Basic",
    priceMonthlyLkr: 1500,
    priceYearlyLkr: 15000,
    maxStudents: 100,
    maxClasses: 10,
    features: [
      "Up to 100 students",
      "Up to 10 classes",
      "Attendance tracking",
      "Payment tracking",
      "Basic reports",
    ],
  },
  pro: {
    name: "Pro",
    priceMonthlyLkr: 3500,
    priceYearlyLkr: 35000,
    maxStudents: 500,
    maxClasses: 50,
    features: [
      "Up to 500 students",
      "Unlimited classes (up to 50)",
      "Advanced reports & exports",
      "Announcements & notifications",
      "Priority support",
    ],
  },
  institute: {
    name: "Institute",
    priceMonthlyLkr: 9000,
    priceYearlyLkr: 90000,
    maxStudents: 5000,
    maxClasses: 500,
    features: [
      "Up to 5,000 students",
      "Multiple teachers/staff (coming soon)",
      "Organization-level reports",
      "Priority support",
    ],
  },
};

export const TRIAL_DAYS = 14;
