import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";

const navItems: NavItem[] = [
  { href: "/teacher/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/teacher/students", label: "Students", icon: "🧑‍🎓" },
  { href: "/teacher/classes", label: "Classes", icon: "🗓️" },
  { href: "/teacher/attendance", label: "Attendance", icon: "✅" },
  { href: "/teacher/payments", label: "Payments", icon: "💰" },
  { href: "/teacher/reports", label: "Reports", icon: "📊" },
  { href: "/teacher/announcements", label: "Announcements", icon: "📣" },
  { href: "/teacher/notifications", label: "Notifications", icon: "🔔" },
  { href: "/teacher/subscription", label: "Subscription", icon: "💳" },
  { href: "/teacher/profile", label: "Profile", icon: "⚙️" },
];

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "teacher") redirect("/login");

  return (
    <DashboardShell navItems={navItems} userName={user.fullName} roleLabel="Teacher Dashboard">
      {children}
    </DashboardShell>
  );
}
