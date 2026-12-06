"use client";

import { useEffect, useState, FormEvent } from "react";
import { Button, Input, Textarea, Label, Card, Alert } from "@/components/ui";

type Profile = {
  fullName: string;
  email: string;
  phone: string | null;
  bio: string;
  subjectsTaught: string;
  businessName: string;
  address: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/teacher/me").then((r) => r.json()).then(setProfile);
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/teacher/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save profile");
        return;
      }
      setMessage("Profile updated successfully.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwMessage(null);
    setPwError(null);
    try {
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
    } finally {
      setPwSaving(false);
    }
  }

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Profile & Settings</h1>

      <Card>
        <h2 className="font-semibold text-slate-900">Your Details</h2>
        {message && <div className="mt-3"><Alert kind="success">{message}</Alert></div>}
        {error && <div className="mt-3"><Alert kind="error">{error}</Alert></div>}
        <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label>Full name</Label><Input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} /></div>
          <div><Label>Email</Label><Input value={profile.email} disabled /></div>
          <div><Label>Phone</Label><Input value={profile.phone ?? ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
          <div><Label>Business / Class name</Label><Input value={profile.businessName} onChange={(e) => setProfile({ ...profile, businessName: e.target.value })} /></div>
          <div><Label>Subjects taught</Label><Input value={profile.subjectsTaught} onChange={(e) => setProfile({ ...profile, subjectsTaught: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Address</Label><Input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Bio</Label><Textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></div>
          <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Change Password</h2>
        {pwMessage && <div className="mt-3"><Alert kind="success">{pwMessage}</Alert></div>}
        {pwError && <div className="mt-3"><Alert kind="error">{pwError}</Alert></div>}
        <form onSubmit={changePassword} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label>Current password</Label><Input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} /></div>
          <div><Label>New password</Label><Input type="password" required value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} /></div>
          <div className="sm:col-span-2"><Button type="submit" disabled={pwSaving}>{pwSaving ? "Updating..." : "Update Password"}</Button></div>
        </form>
      </Card>
    </div>
  );
}
