import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  formatLocalizedDateLabel,
  formatLocalizedEdition,
  formatLocalizedUpdatedAt,
  getLocalizedCategory,
  getLocalizedStory,
  type Language,
} from '@/i18n';
import { PauseIcon, PlayIcon } from '@/components/Icons';
import { cn } from '@/lib/utils';

export interface DomainSnapshot {
  category: CategoryMeta;
  story: NewsItem;
}

interface EditionTickerProps {
  dateLabel: string;
  editionNumber: string;
  updatedAt: string;
  totalBriefs: number;
  domainSnapshots: DomainSnapshot[];
  tickerPaused: boolean;
  lang: Language;
  onToggleTickerPause: () => void;
  onSelectStory: (story: NewsItem) => void;
}

export function EditionTicker({
  dateLabel,
  editionNumber,
  updatedAt,
  totalBriefs,
  domainSnapshots,
  tickerPaused,
  lang,
  onToggleTickerPause,
  onSelectStory,
}: EditionTickerProps) {
  const t = UI_COPY[lang];
  return (
    <>
      {/* Top Edition Dateline Bar */}
      <div className="border-b border-indigo-300/20 bg-gradient-to-r from-[#0f172a] via-[#1e2952] to-[#0f172a] text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] dark:border-white/10 dark:from-[#0b1120] dark:via-[#172554] dark:to-[#0b1120]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6 sm:text-xs lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
            <span className="font-mono-label font-medium tracking-[0.06em] text-white uppercase">
              {formatLocalizedDateLabel(dateLabel, lang)}
            </span>
            <span className="hidden text-indigo-300/50 sm:inline">/</span>
            <span className="font-mono-label hidden tracking-wide text-slate-200/90 sm:inline">
              {formatLocalizedEdition(editionNumber, lang)}
            </span>
          </div>
          <div className="font-mono-label text-[11px] text-slate-200/90">
            {formatLocalizedUpdatedAt(updatedAt, lang)} · {totalBriefs} {t.briefs}
          </div>
        </div>
      </div>

      {/* Breaking Headlines Ticker */}
      <div className="overflow-hidden border-b border-[var(--ax-border)] bg-[var(--ax-surface-muted)] text-zinc-800 dark:text-zinc-200">
        <div className="mx-auto flex max-w-7xl items-center">
          <div className="font-mono-label z-10 shrink-0 border-r border-[var(--ax-border)] bg-gradient-to-b from-[#1e3a8a] to-[#172554] px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-white uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] sm:px-4 dark:from-indigo-600 dark:to-indigo-700">
            {t.latest}
          </div>
          <div className="ticker-viewport no-scrollbar relative flex-1 overflow-hidden py-1.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#f4f4f5] to-transparent sm:w-12 dark:from-[#18181b]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#f4f4f5] to-transparent sm:w-12 dark:from-[#18181b]"
            />
            <div
              className={cn(
                'animate-ticker gap-8 whitespace-nowrap',
                tickerPaused && 'animate-ticker-paused',
              )}
            >
              {domainSnapshots.map(({ category, story }) => {
                const localizedCat = getLocalizedCategory(category, lang);
                const localizedStory = getLocalizedStory(story, lang);
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => onSelectStory(story)}
                    className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-700 transition hover:text-stone-950 focus-visible:underline focus-visible:outline-none dark:text-slate-200 dark:hover:text-white"
                  >
                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', category.dotClass)} />
                    <span className="font-mono-label text-[10px] font-semibold tracking-[0.08em] text-stone-600 uppercase dark:text-indigo-300">
                      {localizedCat.shortLabel}
                    </span>
                    <span className="font-medium">{localizedStory.title}</span>
                    <span className="ml-4 text-stone-400 dark:text-slate-600">|</span>
                  </button>
                );
              })}
              <div aria-hidden="true" className="ticker-duplicate flex items-center gap-8 whitespace-nowrap">
                {domainSnapshots.map(({ category, story }) => {
                  const localizedCat = getLocalizedCategory(category, lang);
                  const localizedStory = getLocalizedStory(story, lang);
                  return (
                    <button
                      key={`${story.id}-dup`}
                      type="button"
                      tabIndex={-1}
                      onClick={() => onSelectStory(story)}
                      className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-700 transition hover:text-stone-950 dark:text-slate-200 dark:hover:text-white"
                    >
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', category.dotClass)} />
                      <span className="font-mono-label text-[10px] font-semibold tracking-[0.08em] text-stone-600 uppercase dark:text-indigo-300">
                        {localizedCat.shortLabel}
                      </span>
                      <span className="font-medium">{localizedStory.title}</span>
                      <span className="ml-4 text-stone-400 dark:text-slate-600">|</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTickerPause}
            aria-pressed={tickerPaused}
            aria-label={tickerPaused ? t.playTicker : t.pauseTicker}
            title={tickerPaused ? t.playTicker : t.pauseTicker}
            className="z-10 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border-l border-stone-200/90 bg-stone-100 text-stone-700 transition hover:bg-stone-200 hover:text-stone-950 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:w-8 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {tickerPaused ? (
              <PlayIcon className="h-3 w-3" />
            ) : (
              <PauseIcon className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
