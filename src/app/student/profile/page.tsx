"use client";

import { useEffect, useState, FormEvent } from "react";
import { Button, Input, Label, Card, Alert } from "@/components/ui";

type Profile = {
  fullName: string;
  studentCode: string;
  grade: string | null;
  school: string | null;
  phone: string | null;
  email: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  accountEmail: string;
};

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwMessage, setPwMessage] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/student/profile").then((r) => r.json()).then((d) => {
      setProfile(d);
      setPhone(d.phone ?? "");
    });
  }, []);

  async function savePhone(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/student/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    if (res.ok) setMessage("Phone number updated.");
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwMessage(null);
    setPwError(null);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pwForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwError(data.error ?? "Failed to change password");
      return;
    }
    setPwMessage("Password changed successfully.");
    setPwForm({ currentPassword: "", newPassword: "" });
  }

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>

      <Card>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs uppercase text-slate-400">Full name</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.fullName}</dd></div>
          <div><dt className="text-xs uppercase text-slate-400">Student code</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.studentCode}</dd></div>
          <div><dt className="text-xs uppercase text-slate-400">Grade</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.grade ?? "-"}</dd></div>
          <div><dt className="text-xs uppercase text-slate-400">School</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.school ?? "-"}</dd></div>
          <div><dt className="text-xs uppercase text-slate-400">Login email</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.accountEmail}</dd></div>
          <div><dt className="text-xs uppercase text-slate-400">Guardian</dt><dd className="mt-0.5 text-sm text-slate-800">{profile.guardianName ?? "-"}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-slate-400">To update other details, please contact your teacher.</p>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Update Contact Number</h2>
        {message && <div className="mt-2"><Alert kind="success">{message}</Alert></div>}
        <form onSubmit={savePhone} className="mt-3 flex max-w-xs gap-2">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XXXXXXXX" />
          <Button type="submit">Save</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Change Password</h2>
        {pwMessage && <div className="mt-2"><Alert kind="success">{pwMessage}</Alert></div>}
        {pwError && <div className="mt-2"><Alert kind="error">{pwError}</Alert></div>}
        <form onSubmit={changePassword} className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><Label>Current password</Label><Input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} /></div>
          <div><Label>New password</Label><Input type="password" required value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} /></div>
          <div className="sm:col-span-2"><Button type="submit">Update Password</Button></div>
        </form>
      </Card>
    </div>
  );
}
