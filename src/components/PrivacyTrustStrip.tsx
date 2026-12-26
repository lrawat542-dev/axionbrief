import { BookOpenCheck, HardDrive, ShieldCheck } from 'lucide-react';
import { UI_COPY, type Language } from '@/i18n';

const PILLAR_ICONS = [ShieldCheck, HardDrive, BookOpenCheck] as const;

export function PrivacyTrustStrip({ lang }: { lang: Language }) {
  const t = UI_COPY[lang];
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-trust-heading"
      className="ax-glass-panel mt-10 scroll-mt-24 rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)] p-6 shadow-[var(--ax-shadow-card)] sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-700 uppercase dark:text-indigo-400">
          {t.privacyEyebrow}
        </p>
        <h2
          id="privacy-trust-heading"
          className="font-editorial mt-1.5 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-white"
        >
          {t.privacyHeading}
        </h2>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {t.privacyPillars.map(({ title, description }, idx) => {
          const Icon = PILLAR_ICONS[idx];
          return (
            <div
              key={idx}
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
          );
        })}
      </div>
    </section>
  );
}
