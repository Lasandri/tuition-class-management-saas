import Link from "next/link";

const features = [
  {
    title: "Student Management",
    desc: "Add, search and organize your students with attendance and payment history in one place — no more notebooks.",
    icon: "🧑‍🎓",
  },
  {
    title: "Class & Schedule Management",
    desc: "Create multiple classes, subjects and recurring schedules. Assign students in a few clicks.",
    icon: "🗓️",
  },
  {
    title: "Attendance Tracking",
    desc: "Mark present/absent/late in seconds. Automatic attendance percentage and monthly reports.",
    icon: "✅",
  },
  {
    title: "Payment Tracking",
    desc: "Know exactly who has paid, who hasn't, and your monthly income at a glance.",
    icon: "💰",
  },
  {
    title: "Announcements & Notifications",
    desc: "Send updates to a class or all students instantly — they get notified in their own portal.",
    icon: "📣",
  },
  {
    title: "Reports & Exports",
    desc: "Generate attendance and revenue reports, export your student list to CSV anytime.",
    icon: "📊",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="text-xl font-bold text-indigo-600">TuitionMate</div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-indigo-600">Features</a>
            <Link href="/pricing" className="hover:text-indigo-600">Pricing</Link>
            <a href="#faq" className="hover:text-indigo-600">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-indigo-600">Log in</Link>
            <Link href="/register" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Run your tuition class like a pro — without the spreadsheets.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          TuitionMate is a simple, affordable platform for Sri Lankan tuition teachers and classes to manage
          students, attendance, payments and announcements — all in one place.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link href="/register" className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
            Get Started Free
          </Link>
          <Link href="/pricing" className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            View Pricing
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-400">No credit card required · Free plan available · 14-day trial on paid plans</p>
      </section>

      <section id="features" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Everything you need to manage your class</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-bold text-slate-900">Built for Sri Lankan tuition teachers</h2>
          <p className="mt-4 text-slate-600">
            Whether you teach one small class or run a large institute with multiple teachers, TuitionMate scales
            with you — starting free, upgrading only when you need to.
          </p>
        </div>
      </section>

      <section id="faq" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Frequently asked questions</h2>
          <div className="mt-10 space-y-6">
            <div>
              <h3 className="font-semibold text-slate-900">Is my student data private?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Yes. Every teacher&apos;s students, classes and payments are completely isolated — no other teacher can
                ever see your data.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Can I try it for free?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Yes, the Free plan supports up to 20 students forever, and paid plans include a 14-day trial.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">How do I pay for a subscription?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Currently via direct bank transfer with manual verification (usually within 24 hours). Online card
                payments are coming soon.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} TuitionMate. Made for Sri Lanka 🇱🇰</p>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-indigo-600">Pricing</Link>
            <Link href="/login" className="hover:text-indigo-600">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
