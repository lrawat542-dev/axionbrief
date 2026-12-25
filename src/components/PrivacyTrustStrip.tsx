import { BookOpenCheck, HardDrive, ShieldCheck } from 'lucide-react';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Zero Tracking & Ads',
    description:
      "No cookies, no ad scripts, and no login wall between you and today's briefing.",
  },
  {
    icon: HardDrive,
    title: 'Stays on Your Device',
    description:
      'Bookmarks, read progress, and appearance settings remain strictly inside your browser.',
  },
  {
    icon: BookOpenCheck,
    title: 'Open-License Sources',
    description:
      'Every brief credits public-domain, Open Government, or Creative Commons publishers with direct source links.',
  },
] as const;

export function PrivacyTrustStrip() {
  return (
    <section
      aria-labelledby="privacy-trust-heading"
      className="ax-glass-panel mt-10 rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)] p-6 shadow-[var(--ax-shadow-card)] sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-700 uppercase dark:text-indigo-400">
          Privacy by Design
        </p>
        <h2
          id="privacy-trust-heading"
          className="font-editorial mt-1.5 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-white"
        >
          Independent intelligence. Zero tracking.
        </h2>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {PILLARS.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4"
          >
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <h3 className="mt-3 text-sm font-bold tracking-tight text-stone-950 dark:text-white">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-700 sm:text-[13px] dark:text-slate-300">
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
