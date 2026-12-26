import { ArrowUp, CalendarClock, Mail, Scale, ShieldCheck, User } from 'lucide-react';
import type { CategoryId, CategoryMeta } from '@/data/dailyBriefing';
import { UI_COPY, getLocalizedCategory, type Language } from '@/i18n';
import type { InfoModalTab } from '@/components/InfoModal';
import { AxionLogo } from '@/components/Icons';
import { cn } from '@/lib/utils';

interface SiteFooterProps {
  categories: CategoryMeta[];
  editionLine?: string;
  extraBottomPadding: boolean;
  lang: Language;
  onSelectCategory: (category: CategoryId) => void;
  onOpenInfo: (tab: InfoModalTab) => void;
  onOpenTomorrow: () => void;
}

export function SiteFooter({
  categories,
  editionLine,
  extraBottomPadding,
  lang,
  onSelectCategory,
  onOpenInfo,
  onOpenTomorrow,
}: SiteFooterProps) {
  const t = UI_COPY[lang];
  return (
    <footer
      className={cn(
        'mt-16 border-t border-white/10 bg-[#070a12] text-slate-200',
        extraBottomPadding ? 'pb-40 md:pb-24' : 'pb-24 md:pb-12',
      )}
    >
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-violet-500 via-indigo-500 via-sky-500 to-amber-500 opacity-75"
      />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          {/* Column 1: Colophon Brand & Status */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <AxionLogo className="h-9 w-9 shrink-0 shadow-sm" />
              <span className="font-editorial text-2xl font-bold tracking-tight text-white">
                AxionBrief
              </span>
            </div>
            <p className="font-editorial mt-3 text-base text-amber-200/95">
              {t.footerTagline}
            </p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-300">
              {t.footerDesc}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-200">
              <span
                aria-hidden="true"
                className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)] animate-pulse motion-reduce:animate-none"
              />
              <span className="font-mono-label tracking-tight">
                {t.footerStatus(categories.length * 3)}
              </span>
            </div>
          </div>

          {/* Column 2: News Beats */}
          <div className="md:col-span-4">
            <h2 className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-300 uppercase">
              {t.footerBeatsHeading}
            </h2>
            <ul className="mt-3.5 space-y-2">
              {categories.map((cat) => {
                const localizedCat = getLocalizedCategory(cat, lang);
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group inline-flex cursor-pointer items-center gap-2.5 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full transition-transform group-hover:scale-125',
                          cat.dotClass,
                        )}
                      />
                      <span>{localizedCat.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 3: Publication */}
          <div className="md:col-span-3">
            <h2 className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-300 uppercase">
              {t.footerPubHeading}
            </h2>
            <ul className="mt-3.5 space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('about')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                >
                  <User className="h-3.5 w-3.5 text-indigo-300" />
                  <span>{t.aboutMe}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('copyright')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                >
                  <Scale className="h-3.5 w-3.5 text-indigo-300" />
                  <span>{t.copyrightOpenFeeds}</span>
                </button>
              </li>
              <li>
                <a
                  href="#/tomorrow"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenTomorrow();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-indigo-300" />
                  <span>{t.tomorrow}</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('privacy')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-300" />
                  <span>{t.privacy}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('contact')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none"
                >
                  <Mail className="h-3.5 w-3.5 text-indigo-300" />
                  <span>{t.contactUs}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-300 sm:flex-row sm:items-center">
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <div className="font-medium text-slate-200">© 2026 AxionBrief · Lokesh Rawat</div>
            <button
              type="button"
              onClick={() => {
                const reduceMotion =
                  typeof window !== 'undefined' &&
                  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
              }}
              aria-label={t.backToTop}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-indigo-300/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none md:hidden"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{t.backToTop}</span>
            </button>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div className="text-slate-300">{t.footerPrivacyLine}</div>
            {editionLine && (
              <div className="font-mono-label text-[11px] text-slate-400">
                {editionLine}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
