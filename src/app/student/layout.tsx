import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";

const navItems: NavItem[] = [
  { href: "/student/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/student/classes", label: "My Classes", icon: "🗓️" },
  { href: "/student/attendance", label: "Attendance", icon: "✅" },
  { href: "/student/payments", label: "Payments", icon: "💰" },
  { href: "/student/announcements", label: "Announcements", icon: "📣" },
  { href: "/student/profile", label: "Profile", icon: "⚙️" },
];

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "student") redirect("/login");

  return (
    <DashboardShell navItems={navItems} userName={user.fullName} roleLabel="Student Portal">
      {children}
    </DashboardShell>
  );
}
