import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Headphones,
  Link2,
  Pause,
  Play,
} from 'lucide-react';
import type { CategoryId, CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import { partitionUpcomingEvents, type UpcomingEvent } from '@/data/upcomingEvents';
import {
  UI_COPY,
  formatCountdown,
  getLocalizedCategory,
  getLocalizedStory,
  type Language,
} from '@/i18n';
import { extractEntities } from '@/intelligence/textAnalysis';
import { computeSignalScore } from '@/lib/signalScore';
import { cn, sanitizeExternalUrl } from '@/lib/utils';
import { CategoryIcon } from '@/components/Icons';
import { SignalBadge } from '@/components/SignalBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export interface TomorrowViewProps {
  items: NewsItem[];
  categories: CategoryMeta[];
  topSignalStoryId?: string;
  referenceMs?: number;
  lang: Language;
  speechSupported: boolean;
  isDigestActive: boolean;
  isSpeechPlaying: boolean;
  onBackToToday: () => void;
  onOpenStory: (story: NewsItem) => void;
  onSelectCategory: (category: CategoryId) => void;
  onListenDigest: () => void;
}

function formatIstEventTime(iso: string, lang: Language): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  try {
    return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(ms)) + ' IST';
  } catch {
    return iso;
  }
}

export function TomorrowView({
  items,
  categories,
  topSignalStoryId,
  referenceMs,
  lang,
  speechSupported,
  isDigestActive,
  isSpeechPlaying,
  onBackToToday,
  onOpenStory,
  onSelectCategory,
  onListenDigest,
}: TomorrowViewProps) {
  const t = UI_COPY[lang];
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => {
      window.clearInterval(intervalId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])) as Record<CategoryId, CategoryMeta>,
    [categories],
  );

  const scoredStories = useMemo(
    () =>
      items
        .map((item) => ({ item, signal: computeSignalScore(item, referenceMs) }))
        .sort(
          (a, b) =>
            b.signal.score - a.signal.score ||
            (Date.parse(b.item.publishedAtIso ?? '') || 0) -
              (Date.parse(a.item.publishedAtIso ?? '') || 0),
        ),
    [items, referenceMs],
  );

  const topThree = useMemo(() => scoredStories.slice(0, 3), [scoredStories]);
  const { tomorrowEvents, comingUpEvents } = useMemo(
    () => partitionUpcomingEvents(nowMs),
    [nowMs],
  );

  const renderEventCard = (ev: UpcomingEvent) => {
    const cat = categoryMap[ev.beat];
    const locCat = getLocalizedCategory(cat, lang);
    const safeUrl = sanitizeExternalUrl(ev.sourceUrl);
    const title = lang === 'hi' && ev.hiTitle ? ev.hiTitle : ev.title;
    const why =
      lang === 'hi' && ev.hiWhyItMatters ? ev.hiWhyItMatters : ev.whyItMatters;
    const countdown = formatCountdown(ev.startsAt, nowMs, lang);
    return (
      <div key={ev.id} className="relative pl-8 sm:pl-9">
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-6 left-[9px] h-3 w-3 rounded-full border-2 border-[var(--ax-canvas)] shadow-xs sm:left-[11px]',
            cat.dotClass,
          )}
        />
        <Card className="relative flex min-w-0 flex-col justify-between overflow-hidden p-5 pt-[23px] transition-[border-color,box-shadow] hover:border-[var(--ax-border-strong)]">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 h-[3px]',
              cat.borderAccentClass,
            )}
          />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="category"
                  className={cn('px-2 py-0.5 text-[11px]', cat.badgeClass)}
                >
                  <CategoryIcon category={ev.beat} className="h-3 w-3" />
                  {locCat.shortLabel}
                </Badge>
                {ev.status === 'expected' && (
                  <Badge
                    variant="outline"
                    className="border-amber-300/90 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
                  >
                    {t.tomorrowExpected}
                  </Badge>
                )}
              </div>

              <p className="font-mono-label text-[11px] text-stone-600 dark:text-slate-400">
                {formatIstEventTime(ev.startsAt, lang)}
              </p>
              <h3 className="font-editorial mt-1.5 [overflow-wrap:anywhere] text-lg font-bold leading-snug text-stone-950 dark:text-white">
                {title}
              </h3>
              <p className="mt-1.5 max-w-[65ch] [overflow-wrap:anywhere] text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                {why}
              </p>
            </div>

            {countdown && (
              <div className="shrink-0 rounded-xl border border-indigo-400/25 bg-[#0b1020] px-4 py-2.5 text-left text-white shadow-sm sm:min-w-[128px] sm:text-right dark:border-indigo-400/35 dark:bg-indigo-950/90">
                <div className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.12em] text-indigo-300 uppercase">
                  <Clock className="h-3 w-3" />
                  T−
                </div>
                <div className="font-mono-label mt-0.5 text-xl font-bold tracking-tight tabular-nums text-white sm:text-2xl">
                  {countdown}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--ax-border)] pt-3 text-xs">
            <span className="min-w-0 truncate text-stone-600 dark:text-slate-400">
              {ev.sourceName}
            </span>
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-indigo-700 hover:underline focus-visible:underline focus-visible:outline-none dark:text-indigo-400"
              >
                {t.source}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </Card>
      </div>
    );
  };

  const watchlist = useMemo(() => {
    const seen = new Set<string>();
    const entries: Array<{ beat: CategoryId; topic: string; count: number }> = [];
    const pool = scoredStories.slice(0, 8);
    for (const { item } of pool) {
      const ents = extractEntities(item, 2);
      const topic = ents[0];
      if (!topic) continue;
      const key = `${item.category}::${topic.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        beat: item.category,
        topic,
        count: pool.filter((e) => e.item.category === item.category).length,
      });
      if (entries.length >= 6) break;
    }
    return entries;
  }, [scoredStories]);

  const handleCopyTomorrowLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/tomorrow`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <section aria-labelledby="tomorrow-heading" className="min-w-0 space-y-6">
      {/* Header */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono-label text-[11px] font-semibold tracking-[0.12em] text-indigo-700 uppercase dark:text-indigo-400">
              {t.tomorrowEyebrow}
            </p>
            <h1
              id="tomorrow-heading"
              className="font-editorial mt-1 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-white"
            >
              {t.tomorrowTitle}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-slate-300">
              {t.tomorrowSubtitle}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyTomorrowLink}>
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  {t.linkCopied}
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  {t.copyLink}
                </>
              )}
            </Button>
            <Button variant="default" size="sm" onClick={onBackToToday}>
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.tomorrowBackToToday}
            </Button>
          </div>
        </div>
      </Card>

      {/* Top Signal Today */}
      <section aria-labelledby="tomorrow-top-heading" className="space-y-3">
        <h2
          id="tomorrow-top-heading"
          className="font-editorial text-xl font-bold tracking-tight text-stone-950 dark:text-white"
        >
          {t.tomorrowTopSignalHeading}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {topThree.map(({ item, signal }, idx) => {
            const cat = categoryMap[item.category];
            const locCat = getLocalizedCategory(cat, lang);
            const locStory = getLocalizedStory(item, lang);
            return (
              <Card
                key={item.id}
                className="relative flex min-w-0 flex-col justify-between overflow-hidden p-5 pt-[24px] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--ax-border-strong)] motion-reduce:hover:translate-y-0"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 top-0 h-[3px]',
                    cat.borderAccentClass,
                  )}
                />
                <div className="min-w-0">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className="font-editorial text-2xl font-bold leading-none tabular-nums text-stone-300 dark:text-slate-600"
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Badge
                        variant="category"
                        className={cn('px-2 py-0.5 text-[11px]', cat.badgeClass)}
                      >
                        <CategoryIcon category={item.category} className="h-3 w-3" />
                        {locCat.shortLabel}
                      </Badge>
                      <SignalBadge
                        score={signal.score}
                        labelKey={signal.labelKey}
                        isTopSignal={item.id === topSignalStoryId}
                        lang={lang}
                        compact
                      />
                    </div>
                  </div>
                  <h3 className="font-editorial [overflow-wrap:anywhere] text-base font-bold leading-snug text-stone-950 dark:text-white">
                    <a
                      href={`#/story/${encodeURIComponent(item.id)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenStory(item);
                      }}
                      className="hover:text-indigo-700 focus-visible:underline focus-visible:outline-none dark:hover:text-indigo-300"
                    >
                      {locStory.title}
                    </a>
                  </h3>
                  <p className="mt-2 line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                    {locStory.summary}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--ax-border)] pt-3 text-xs">
                  <span className="min-w-0 truncate text-stone-600 dark:text-slate-400">
                    {t.courtesy}{' '}
                    <span className="font-semibold text-stone-900 dark:text-slate-100">
                      {item.sourceName}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenStory(item)}
                    className="shrink-0 cursor-pointer font-semibold text-indigo-700 hover:underline focus-visible:underline focus-visible:outline-none dark:text-indigo-400"
                  >
                    {t.openBrief}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Scheduled Tomorrow */}
      <section aria-labelledby="tomorrow-scheduled-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
          <h2
            id="tomorrow-scheduled-heading"
            className="font-editorial text-xl font-bold tracking-tight text-stone-950 dark:text-white"
          >
            {t.tomorrowScheduledHeading}
          </h2>
        </div>

        {tomorrowEvents.length === 0 ? (
          <Card className="border-dashed p-6 text-center text-sm text-stone-600 dark:text-slate-300">
            {t.tomorrowEmptyEvents}
          </Card>
        ) : (
          <div className="relative space-y-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-7 bottom-7 left-[14px] w-px bg-[var(--ax-border)] sm:left-[16px]"
            />
            {tomorrowEvents.map(renderEventCard)}
          </div>
        )}
      </section>

      {/* Coming Up (future events beyond tomorrow's IST calendar date) */}
      {comingUpEvents.length > 0 && (
        <section aria-labelledby="tomorrow-coming-up-heading" className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4.5 w-4.5 text-stone-600 dark:text-slate-400" />
            <h2
              id="tomorrow-coming-up-heading"
              className="font-editorial text-xl font-bold tracking-tight text-stone-950 dark:text-white"
            >
              {t.tomorrowComingUpHeading}
            </h2>
          </div>
          <div className="relative space-y-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-7 bottom-7 left-[14px] w-px bg-[var(--ax-border)] sm:left-[16px]"
            />
            {comingUpEvents.map(renderEventCard)}
          </div>
        </section>
      )}

      {/* Watchlist & Audio CTA */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Compass className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-editorial text-lg font-bold tracking-tight text-stone-950 dark:text-white">
              {t.tomorrowWatchlistHeading}
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-600 dark:text-slate-400">
            {t.tomorrowWatchlistSubtitle}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {watchlist.map((entry) => {
              const cat = categoryMap[entry.beat];
              const locCat = getLocalizedCategory(cat, lang);
              return (
                <a
                  key={`${entry.beat}-${entry.topic}`}
                  href={`#/category/${entry.beat}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectCategory(entry.beat);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:border-[var(--ax-border-strong)] hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-slate-200 dark:hover:text-indigo-300"
                >
                  <span
                    aria-hidden="true"
                    className={cn('h-1.5 w-1.5 shrink-0 rounded-full', cat.dotClass)}
                  />
                  <span>{locCat.shortLabel}</span>
                  <span className="text-stone-400 dark:text-slate-500">·</span>
                  <span>{entry.topic}</span>
                </a>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
          <div>
            <p className="font-mono-label text-[10px] font-semibold tracking-[0.12em] text-indigo-700 uppercase dark:text-indigo-400">
              {t.audioEyebrow}
            </p>
            <h2 className="font-editorial mt-1 text-lg font-bold tracking-tight text-stone-950 dark:text-white">
              {t.tomorrowAudioCta}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-slate-400">
              {t.audioSubtitle}
            </p>
          </div>
          {speechSupported && (
            <div className="mt-4">
              <Button
                variant="default"
                onClick={onListenDigest}
                aria-pressed={isDigestActive && isSpeechPlaying}
              >
                {isDigestActive ? (
                  isSpeechPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )
                ) : (
                  <Headphones className="h-4 w-4" />
                )}
                {isDigestActive
                  ? isSpeechPlaying
                    ? t.pauseBrief
                    : t.resumeBrief
                  : t.tomorrowAudioCta}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
