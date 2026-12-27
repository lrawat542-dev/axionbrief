import { Check, Pin } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  formatLocalizedReadTime,
  formatLocalizedShortDate,
  formatRelativeAge,
  getLocalizedCategory,
  getLocalizedStory,
  type Language,
} from '@/i18n';
import { BookmarkIcon, CategoryIcon } from '@/components/Icons';
import { SignalBadge } from '@/components/SignalBadge';
import { TiltCard } from '@/components/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { computeSignalScore } from '@/lib/signalScore';
import { cn } from '@/lib/utils';

interface StoryCardProps {
  item: NewsItem;
  category: CategoryMeta;
  index: number;
  isSaved: boolean;
  isRead: boolean;
  isFeatured?: boolean;
  topSignalStoryId?: string;
  referenceMs?: number;
  lang: Language;
  onOpen: (story: NewsItem) => void;
  onToggleSave: (story: NewsItem) => void;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

export function StoryCard({
  item,
  category,
  index,
  isSaved,
  isRead,
  isFeatured = false,
  topSignalStoryId,
  referenceMs,
  lang,
  onOpen,
  onToggleSave,
}: StoryCardProps) {
  const t = UI_COPY[lang];
  const localizedCat = getLocalizedCategory(category, lang);
  const localizedStory = getLocalizedStory(item, lang);
  const isTranslated = lang === 'hi' && Boolean(item.hi?.title);
  const publishedMs = item.publishedAtIso ? Date.parse(item.publishedAtIso) : NaN;
  const isOlderThan48h =
    typeof referenceMs === 'number' &&
    Number.isFinite(publishedMs) &&
    referenceMs - publishedMs > FORTY_EIGHT_HOURS_MS;
  const relativeAge = formatRelativeAge(item.publishedAtIso, referenceMs, lang);
  const signal = computeSignalScore(item, referenceMs);
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 12, scale: 0.99 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        opacity: { duration: 0.24, delay: Math.min(index * 0.025, 0.18) },
        y: { duration: 0.24, delay: Math.min(index * 0.025, 0.18), ease: 'easeOut' },
        layout: { type: 'spring', stiffness: 320, damping: 32 },
      }}
      className="h-full min-w-0 max-w-full"
    >
      <TiltCard maxTilt={6} accentColor={item.category}>
        <Card
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, a')) return;
            onOpen(item);
          }}
          className={cn(
            'group relative flex h-full cursor-pointer flex-col overflow-hidden transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--ax-border-strong)] hover:shadow-md motion-reduce:hover:translate-y-0',
            isRead && 'opacity-[0.94]',
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]',
              category.borderAccentClass,
            )}
          />

          <div className="flex min-w-0 flex-1 flex-col justify-between p-5 pt-[24px] sm:p-6 sm:pt-[26px]">
          <div className="min-w-0">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="font-mono-label text-[10px] font-semibold tracking-[0.06em] text-stone-500 dark:text-slate-400"
                >
                  {String((index % 3) + 1).padStart(2, '0')}
                </span>
                <Badge
                  variant="category"
                  className={cn('px-2 py-0.5 text-[11px]', category.badgeClass)}
                >
                  <CategoryIcon category={item.category} className="h-3 w-3" />
                  {localizedCat.shortLabel}
                </Badge>
                {isFeatured && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                    {t.featuredAbove}
                  </span>
                )}
                {isRead && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    title={t.read}
                  >
                    <Check className="h-2.5 w-2.5" />
                    {t.read}
                  </span>
                )}
                {isTranslated && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200">
                    {t.translatedFromEnglish}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {item.weightage === 'high' && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-md border border-indigo-200/90 bg-indigo-50/90 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                    title="High-impact story pinned for 24 hours"
                  >
                    <Pin className="h-2.5 w-2.5" />
                    {t.pin24h}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-pressed={isSaved}
                  onClick={() => onToggleSave(item)}
                  aria-label={isSaved ? t.removeBookmark : t.saveArticle}
                  className={cn(
                    isSaved
                      ? 'text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-500/15'
                      : 'text-stone-600 dark:text-slate-400',
                  )}
                >
                  <BookmarkIcon filled={isSaved} className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <SignalBadge
                score={signal.score}
                labelKey={signal.labelKey}
                isTopSignal={item.id === topSignalStoryId}
                lang={lang}
                compact
              />
            </div>

            <h3
              data-story-card-heading
              className="font-editorial mb-2 min-w-0 [overflow-wrap:anywhere] text-[1.06rem] font-bold leading-[1.3] tracking-[-0.015em] text-stone-950 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300"
            >
              <button
                type="button"
                title={localizedStory.title}
                onClick={() => onOpen(item)}
                className="line-clamp-3 cursor-pointer text-left [overflow-wrap:anywhere] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none"
              >
                {localizedStory.title}
              </button>
            </h3>
            <p className="line-clamp-3 [overflow-wrap:anywhere] text-sm leading-[1.6] text-stone-700 dark:text-slate-300">
              {localizedStory.summary}
            </p>
          </div>

          <div className="mt-5 flex min-w-0 flex-col gap-2 border-t border-[var(--ax-border)] pt-3.5 text-xs">
            <div className="flex min-w-0 items-center justify-between gap-2 text-zinc-600 dark:text-zinc-400">
              <span
                title={`${t.courtesy} ${item.sourceName}${item.author ? ` · ${t.byAuthor} ${item.author}` : ''}`}
                className="min-w-0 flex-1 truncate"
              >
                {t.courtesy}{' '}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {item.sourceName}
                </span>
                {item.author ? ` · ${item.author}` : ''}
              </span>
              {(item.publishedAt || relativeAge) ? (
                <span
                  className={cn(
                    'font-mono-label shrink-0 whitespace-nowrap text-[11px]',
                    isOlderThan48h
                      ? 'rounded-md border border-slate-300/80 bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800 dark:border-slate-600/60 dark:bg-slate-800 dark:text-slate-200'
                      : 'text-zinc-600 dark:text-zinc-400',
                  )}
                >
                  {item.publishedAt ? formatLocalizedShortDate(item.publishedAt, lang) : ''}
                  {item.publishedAt && relativeAge ? ' · ' : ''}
                  {relativeAge}
                </span>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[11px] text-stone-600 dark:text-slate-400">
                {formatLocalizedReadTime(item.readTime, lang)}
              </span>
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="shrink-0 cursor-pointer text-xs font-semibold text-indigo-700 transition-transform hover:underline active:scale-[0.98] focus-visible:underline focus-visible:outline-none dark:text-indigo-400"
              >
                {t.briefArrow}
              </button>
            </div>
          </div>
          </div>
        </Card>
      </TiltCard>
    </motion.div>
  );
}
