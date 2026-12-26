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
  topSignalScore?: number;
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
  topSignalScore,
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
      <div className="border-b border-white/10 bg-[#0b1020] text-slate-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-[11px] sm:px-6 sm:text-xs lg:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="inline-flex h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
            <span className="font-mono-label font-medium tracking-[0.06em] text-white uppercase">
              {formatLocalizedDateLabel(dateLabel, lang)}
            </span>
            <span className="hidden text-slate-500 sm:inline">/</span>
            <span className="font-mono-label hidden tracking-wide text-slate-300 sm:inline">
              {formatLocalizedEdition(editionNumber, lang)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-label text-[11px] text-slate-300">
            <span>
              {formatLocalizedUpdatedAt(updatedAt, lang)} · {t.briefsCountLabel(totalBriefs)}
            </span>
            {typeof topSignalScore === 'number' && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums',
                  topSignalScore >= 8.5
                    ? 'border-amber-400/45 bg-amber-400/12 text-amber-200'
                    : 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    topSignalScore >= 8.5 ? 'bg-amber-300' : 'bg-indigo-300',
                  )}
                />
                {t.topSignalLabel} {topSignalScore.toFixed(1)}
              </span>
            )}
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
