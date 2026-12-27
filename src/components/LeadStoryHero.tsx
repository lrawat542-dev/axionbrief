import { useMemo, useRef, useState } from 'react';
import { Check, Pin } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryId, CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  formatLocalizedReadTime,
  formatLocalizedShortDate,
  formatRelativeAge,
  getLocalizedCategory,
  getLocalizedStory,
  type Language,
} from '@/i18n';
import type { DomainSnapshot } from '@/components/EditionTicker';
import { ThreeBannerSlot } from '@/components/three/ThreeBannerSlot';
import {
  CategoryIcon,
  ExternalLinkIcon,
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
} from '@/components/Icons';
import { SignalBadge } from '@/components/SignalBadge';
import { TiltCard } from '@/components/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { computeSignalScore } from '@/lib/signalScore';
import { cn, sanitizeExternalUrl, splitLeadSentence } from '@/lib/utils';

interface LeadStoryHeroProps {
  leadStory: NewsItem;
  leadCategory: CategoryMeta;
  domainSnapshots: DomainSnapshot[];
  beatCounts?: Partial<Record<CategoryId, number>>;
  topSignalStoryId?: string;
  readIds: string[];
  readProgress: number;
  referenceMs?: number;
  threeEnabled: boolean;
  onToggleThree: () => void;
  activeAudioCategory?: CategoryId | null;
  speechSupported: boolean;
  isDigestActive: boolean;
  isSpeechPlaying: boolean;
  lang: Language;
  onOpenArticle: (story: NewsItem) => void;
  onListenDigest: () => void;
}

export function LeadStoryHero({
  leadStory,
  leadCategory,
  domainSnapshots,
  beatCounts,
  topSignalStoryId,
  readIds,
  readProgress,
  referenceMs,
  threeEnabled,
  onToggleThree,
  activeAudioCategory = null,
  speechSupported,
  isDigestActive,
  isSpeechPlaying,
  lang,
  onOpenArticle,
  onListenDigest,
}: LeadStoryHeroProps) {
  const t = UI_COPY[lang];
  const localizedLead = useMemo(
    () => getLocalizedStory(leadStory, lang),
    [leadStory, lang],
  );
  const localizedLeadCat = useMemo(
    () => getLocalizedCategory(leadCategory, lang),
    [leadCategory, lang],
  );
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const [previewCategory, setPreviewCategory] = useState<CategoryId | null>(null);

  const previewMeta = useMemo(
    () => {
      if (!previewCategory) return null;
      const found = domainSnapshots.find(
        (entry) => entry.category.id === previewCategory,
      )?.category;
      return found ? getLocalizedCategory(found, lang) : null;
    },
    [domainSnapshots, previewCategory, lang],
  );

  const displayedCategory: CategoryId =
    previewCategory ??
    (isDigestActive && isSpeechPlaying && activeAudioCategory
      ? activeAudioCategory
      : leadStory.category);

  const leadTakeaways = useMemo(() => {
    const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
    const normSummary = normalize(localizedLead.summary);
    return localizedLead.keyTakeaways.filter(
      (point) => normalize(point) !== normSummary,
    );
  }, [localizedLead]);

  const leadSummaryParts = useMemo(
    () => splitLeadSentence(localizedLead.summary),
    [localizedLead.summary],
  );

  const safeLeadUrl = sanitizeExternalUrl(leadStory.sourceUrl);
  const safeLeadLicenseUrl = leadStory.licenseUrl
    ? sanitizeExternalUrl(leadStory.licenseUrl)
    : null;
  const isLeadTranslated = lang === 'hi' && Boolean(leadStory.hi?.title);
  const isLeadRead = readIds.includes(leadStory.id);
  const leadRelativeAge = formatRelativeAge(leadStory.publishedAtIso, referenceMs, lang);
  const leadPublishedMs = leadStory.publishedAtIso
    ? Date.parse(leadStory.publishedAtIso)
    : NaN;
  const isLeadOlderThan48h =
    typeof referenceMs === 'number' &&
    Number.isFinite(leadPublishedMs) &&
    referenceMs - leadPublishedMs > 48 * 60 * 60 * 1000;
  const leadSignal = useMemo(
    () => computeSignalScore(leadStory, referenceMs),
    [leadStory, referenceMs],
  );

  return (
    <motion.section
      key="hero-section"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mb-8 flex flex-col gap-6 sm:mb-10"
    >
      {/* Cinematic Full-Width Lead Story Hero Card (content-driven height — zero empty void) */}
      <TiltCard maxTilt={3.5} accentColor={displayedCategory}>
        <Card ref={heroCardRef} className="group relative overflow-hidden border-t-0">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px]',
              leadCategory.borderAccentClass,
            )}
          />
          <div className="relative w-full overflow-hidden">
            <ThreeBannerSlot
              category={displayedCategory}
              variant="hero"
              enabled={threeEnabled}
              onToggleEnabled={onToggleThree}
              isAudioActive={isDigestActive && isSpeechPlaying}
              readProgress={readProgress}
              previewLabel={previewMeta?.shortLabel ?? null}
              pointerTargetRef={heroCardRef}
              lang={lang}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
            />
          </div>
          <div className="p-5 sm:p-7 lg:p-8">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge
                variant="category"
                className={cn('px-2.5 py-0.5 text-[11px]', leadCategory.badgeClass)}
              >
                <CategoryIcon category={leadStory.category} className="h-3 w-3" />
                {localizedLeadCat.label}
              </Badge>
              <SignalBadge
                score={leadSignal.score}
                labelKey={leadSignal.labelKey}
                isTopSignal={leadStory.id === topSignalStoryId}
                lang={lang}
              />
              <Badge
                variant="secondary"
                className="font-mono-label py-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase"
              >
                {localizedLead.impactLabel}
              </Badge>
              {leadStory.weightage === 'high' && (
                <Badge
                  variant="outline"
                  className="border-indigo-200/90 bg-indigo-50/90 py-0.5 text-[10px] font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                  title="Pinned for 24 hours due to high impact"
                >
                  <Pin className="h-2.5 w-2.5" />
                  {t.pin24h}
                </Badge>
              )}
              {isLeadRead && (
                <Badge
                  variant="outline"
                  className="border-emerald-200/90 bg-emerald-50/90 py-0.5 text-[10px] text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  <Check className="h-2.5 w-2.5" />
                  {t.read}
                </Badge>
              )}
              {isLeadTranslated && (
                <Badge
                  variant="outline"
                  className="border-indigo-200/90 bg-indigo-50/90 py-0.5 text-[10px] font-medium text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                >
                  {t.translatedFromEnglish}
                </Badge>
              )}
              {(leadStory.publishedAt || leadRelativeAge) && (
                <span
                  className={cn(
                    'font-mono-label shrink-0 whitespace-nowrap text-[11px]',
                    isLeadOlderThan48h
                      ? 'rounded-md border border-slate-300/80 bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800 dark:border-slate-600/60 dark:bg-slate-800 dark:text-slate-200'
                      : 'text-stone-600 dark:text-slate-400',
                  )}
                >
                  {leadStory.publishedAt
                    ? formatLocalizedShortDate(leadStory.publishedAt, lang)
                    : ''}
                  {leadStory.publishedAt && leadRelativeAge ? ' · ' : ''}
                  {leadRelativeAge}
                </span>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className={cn('min-w-0', leadTakeaways.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12')}>
                <h1
                  className="font-editorial mb-3 [overflow-wrap:anywhere] text-[1.5rem] font-bold leading-[1.18] tracking-[-0.022em] text-stone-950 sm:text-[1.95rem] lg:text-[2.25rem] dark:text-white"
                >
                  {localizedLead.title}
                </h1>

                <p className="max-w-[68ch] [overflow-wrap:anywhere] text-[15px] leading-[1.65] text-stone-700 sm:text-base dark:text-slate-300">
                  {leadSummaryParts.lead ? (
                    <>
                      <strong className="font-semibold text-stone-950 dark:text-white">
                        {leadSummaryParts.lead}
                      </strong>{' '}
                      {leadSummaryParts.rest}
                    </>
                  ) : (
                    localizedLead.summary
                  )}
                </p>
              </div>

              {leadTakeaways.length > 0 && (
                <div className="border-l-2 border-indigo-200 pl-4 lg:col-span-4 dark:border-indigo-500/35">
                  <div className="font-mono-label mb-2 text-[10px] font-semibold tracking-[0.1em] text-stone-600 uppercase dark:text-slate-400">
                    {t.keyTakeaways}
                  </div>
                  <ul className="space-y-1.5 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                    {leadTakeaways.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ax-border)] pt-4">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  {t.courtesy}{' '}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {leadStory.sourceName}
                  </span>
                </span>
                {leadStory.author && (
                  <span>{` · ${t.byAuthor} ${leadStory.author}`}</span>
                )}
                {leadStory.licenseName && safeLeadLicenseUrl ? (
                  <span>
                    {' · '}
                    <a
                      href={safeLeadLicenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-zinc-400 underline-offset-2 hover:text-indigo-700 dark:hover:text-indigo-300"
                    >
                      {leadStory.licenseName}
                    </a>
                  </span>
                ) : leadStory.licenseName ? (
                  <span>{` · ${leadStory.licenseName}`}</span>
                ) : null}
                <span>
                  {' · '}
                  <span className="font-mono-label">
                    {formatLocalizedReadTime(leadStory.readTime, lang)}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="default" onClick={() => onOpenArticle(leadStory)}>
                  {t.readFullBrief}
                </Button>
                {speechSupported && (
                  <Button
                    variant={isDigestActive && isSpeechPlaying ? 'subtle' : 'outline'}
                    aria-pressed={isDigestActive && isSpeechPlaying}
                    onClick={onListenDigest}
                    className="px-3.5 font-medium"
                  >
                    {isDigestActive ? (
                      isSpeechPlaying ? (
                        <PauseIcon className="h-3.5 w-3.5" />
                      ) : (
                        <PlayIcon className="h-3.5 w-3.5" />
                      )
                    ) : (
                      <HeadphonesIcon className="h-3.5 w-3.5" />
                    )}
                    {isDigestActive
                      ? isSpeechPlaying
                        ? t.pause
                        : t.resume
                      : t.listen}
                  </Button>
                )}
                {safeLeadUrl && (
                  <a
                    href={safeLeadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'px-3.5 font-medium',
                    )}
                  >
                    {t.source}
                    <ExternalLinkIcon className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Card>
      </TiltCard>

      {/* 6-Domain Snapshot Command Deck (scroll-snap on mobile, 3x2 grid on desktop) */}
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ax-border)] pb-4">
          <div>
            <h2 className="font-editorial text-lg font-bold tracking-tight text-stone-950 dark:text-white">
              {t.snapshotTitle}
            </h2>
            <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-400">
              {t.snapshotSubtitle}
            </p>
          </div>
          {speechSupported ? (
            <Button
              variant={isDigestActive && isSpeechPlaying ? 'default' : 'outline'}
              size="pill-sm"
              aria-pressed={isDigestActive && isSpeechPlaying}
              onClick={onListenDigest}
              className="shrink-0"
            >
              {isDigestActive ? (
                isSpeechPlaying ? (
                  <PauseIcon className="h-3.5 w-3.5" />
                ) : (
                  <PlayIcon className="h-3.5 w-3.5" />
                )
              ) : (
                <HeadphonesIcon className="h-3.5 w-3.5" />
              )}
              {isDigestActive
                ? isSpeechPlaying
                  ? t.pauseBrief
                  : t.resumeBrief
                : t.listen6Beat}
            </Button>
          ) : (
            <Badge
              variant="secondary"
              className="font-mono-label rounded-lg px-2 py-1 text-[10px]"
            >
              {t.sixBeats}
            </Badge>
          )}
        </div>

        <ol className="no-scrollbar flex flex-row gap-3 overflow-x-auto snap-x snap-mandatory pb-1 md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-3">
          {domainSnapshots.map(({ category, story }, idx) => {
            const localizedCat = getLocalizedCategory(category, lang);
            const localizedStory = getLocalizedStory(story, lang);
            const count = beatCounts?.[category.id];
            const storySignal = computeSignalScore(story, referenceMs);
            return (
              <li
                key={category.id}
                className="flex w-[268px] shrink-0 snap-start items-stretch sm:w-[290px] md:w-auto md:shrink"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onClick={() => onOpenArticle(story)}
                  onMouseEnter={() => setPreviewCategory(category.id)}
                  onMouseLeave={() =>
                    setPreviewCategory((prev) => (prev === category.id ? null : prev))
                  }
                  onFocus={() => setPreviewCategory(category.id)}
                  onBlur={() =>
                    setPreviewCategory((prev) => (prev === category.id ? null : prev))
                  }
                  className="group relative flex w-full cursor-pointer items-start gap-3 overflow-hidden rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-3.5 pl-4 text-left transition-colors hover:border-[var(--ax-border-strong)] hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:hover:bg-[#1a2236]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute inset-y-2.5 left-0 w-[3px] rounded-full',
                      category.borderAccentClass,
                    )}
                  />
                  <span className="font-mono-label mt-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', category.dotClass)} />
                        <span className="truncate">{localizedCat.label}</span>
                        {typeof count === 'number' && (
                          <span className="font-mono-label shrink-0 rounded-full bg-slate-200/80 px-1.5 py-px text-[10px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                            {count}
                          </span>
                        )}
                      </span>
                      <span
                        title={`${t.courtesy} ${story.sourceName}`}
                        className="font-mono-label inline-flex max-w-[44%] shrink-0 items-center gap-1 text-[10px] text-zinc-600 dark:text-zinc-400"
                      >
                        {readIds.includes(story.id) && (
                          <Check className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        )}
                        <span className="truncate">{story.sourceName}</span>
                      </span>
                    </div>
                    <p className="font-editorial line-clamp-2 text-[14.5px] font-bold leading-snug text-zinc-950 group-hover:text-indigo-700 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                      {localizedStory.title}
                    </p>
                    <div className="pt-0.5">
                      <SignalBadge
                        score={storySignal.score}
                        labelKey={storySignal.labelKey}
                        isTopSignal={story.id === topSignalStoryId}
                        lang={lang}
                        compact
                        showMeter={false}
                      />
                    </div>
                  </div>
                </motion.button>
              </li>
            );
          })}
        </ol>
      </Card>
    </motion.section>
  );
}
