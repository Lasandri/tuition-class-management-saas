import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";

const navItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/admin/users", label: "Users", icon: "👥" },
  { href: "/admin/subscriptions", label: "Subscription Payments", icon: "💳" },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "super_admin") redirect("/login");

  return (
    <DashboardShell navItems={navItems} userName={user.fullName} roleLabel="Super Admin">
      {children}
    </DashboardShell>
  );
}
