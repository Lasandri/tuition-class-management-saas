"use client";

import { useEffect, useState, useCallback } from "react";
import { Input, Select, Card, Badge, Button, EmptyState, Spinner } from "@/components/ui";

type UserRow = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ pageSize: "50" });
    if (search) params.set("search", search);
    if (role) params.set("role", role);
    const res = await fetch(`/api/admin/users?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setUsers(data.data);
  }, [search, role]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleStatus(u: UserRow) {
    const newStatus = u.status === "active" ? "suspended" : "active";
    if (!confirm(`${newStatus === "suspended" ? "Suspend" : "Restore"} ${u.fullName}?`)) return;
    await fetch(`/api/admin/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Users</h1>

      <Card>
        <div className="flex flex-wrap gap-3">
          <Input placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          <Select value={role} onChange={(e) => setRole(e.target.value)} className="max-w-[180px]">
            <option value="">All roles</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
            <option value="super_admin">Super Admin</option>
          </Select>
        </div>
      </Card>

      {users === null ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{u.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-slate-600">{u.role.replace("_", " ")}</td>
                  <td className="px-4 py-3"><Badge color={u.status === "active" ? "green" : "red"}>{u.status}</Badge></td>
                  <td className="px-4 py-3 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== "super_admin" && (
                      <Button variant={u.status === "active" ? "danger" : "secondary"} onClick={() => toggleStatus(u)}>
                        {u.status === "active" ? "Suspend" : "Restore"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
