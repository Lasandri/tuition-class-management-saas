import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TuitionMate — Tuition Class Management for Sri Lanka",
  description:
    "TuitionMate helps tuition teachers and classes in Sri Lanka manage students, attendance, payments and announcements in one place.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
