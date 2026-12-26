import { useMemo, useRef, useState } from 'react';
import { Check, Pin } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryId, CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import type { DomainSnapshot } from '@/components/EditionTicker';
import { ThreeBannerSlot } from '@/components/three/ThreeBannerSlot';
import {
  CategoryIcon,
  ExternalLinkIcon,
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
} from '@/components/Icons';
import { TiltCard } from '@/components/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn, sanitizeExternalUrl, splitLeadSentence } from '@/lib/utils';

interface LeadStoryHeroProps {
  leadStory: NewsItem;
  leadCategory: CategoryMeta;
  domainSnapshots: DomainSnapshot[];
  readIds: string[];
  readProgress: number;
  threeEnabled: boolean;
  onToggleThree: () => void;
  activeAudioCategory?: CategoryId | null;
  speechSupported: boolean;
  isDigestActive: boolean;
  isSpeechPlaying: boolean;
  onOpenArticle: (story: NewsItem) => void;
  onListenDigest: () => void;
}

export function LeadStoryHero({
  leadStory,
  leadCategory,
  domainSnapshots,
  readIds,
  readProgress,
  threeEnabled,
  onToggleThree,
  activeAudioCategory = null,
  speechSupported,
  isDigestActive,
  isSpeechPlaying,
  onOpenArticle,
  onListenDigest,
}: LeadStoryHeroProps) {
  const heroCardRef = useRef<HTMLDivElement | null>(null);
  const [previewCategory, setPreviewCategory] = useState<CategoryId | null>(null);

  const previewMeta = useMemo(
    () =>
      previewCategory
        ? domainSnapshots.find((entry) => entry.category.id === previewCategory)?.category ??
          null
        : null,
    [domainSnapshots, previewCategory],
  );

  const displayedCategory: CategoryId =
    previewCategory ??
    (isDigestActive && isSpeechPlaying && activeAudioCategory
      ? activeAudioCategory
      : leadStory.category);

  const leadTakeaways = useMemo(() => {
    const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
    const normSummary = normalize(leadStory.summary);
    return leadStory.keyTakeaways.filter((point) => normalize(point) !== normSummary);
  }, [leadStory]);

  const leadSummaryParts = useMemo(
    () => splitLeadSentence(leadStory.summary),
    [leadStory.summary],
  );

  const safeLeadUrl = sanitizeExternalUrl(leadStory.sourceUrl);
  const isLeadRead = readIds.includes(leadStory.id);

  return (
    <motion.section
      key="hero-section"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="mb-8 grid gap-5 sm:mb-10 lg:grid-cols-12 lg:gap-6"
    >
      {/* Lead Story Card */}
      <TiltCard maxTilt={4.5} accentColor={displayedCategory} className="lg:col-span-7">
        <Card ref={heroCardRef} className="group relative flex h-full flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]',
              leadCategory.borderAccentClass,
            )}
          />
          <ThreeBannerSlot
            category={displayedCategory}
            variant="hero"
            enabled={threeEnabled}
            onToggleEnabled={onToggleThree}
            isAudioActive={isDigestActive && isSpeechPlaying}
            readProgress={readProgress}
            previewLabel={previewMeta?.shortLabel ?? null}
            pointerTargetRef={heroCardRef}
          />
          <div className="flex flex-1 flex-col justify-between p-6 pt-5 sm:p-8 sm:pt-6">
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <Badge
                variant="category"
                className={cn('px-2.5 py-0.5 text-[11px]', leadCategory.badgeClass)}
              >
                <CategoryIcon category={leadStory.category} className="h-3 w-3" />
                {leadCategory.label}
              </Badge>
              <Badge
                variant="secondary"
                className="font-mono-label py-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase"
              >
                {leadStory.impactLabel}
              </Badge>
              {leadStory.weightage === 'high' && (
                <Badge
                  variant="outline"
                  className="border-amber-200/90 bg-amber-50/90 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                  title="Pinned for 24 hours due to high impact"
                >
                  <Pin className="h-2.5 w-2.5" />
                  24h Pin
                </Badge>
              )}
              {isLeadRead && (
                <Badge
                  variant="outline"
                  className="border-emerald-200/90 bg-emerald-50/90 py-0.5 text-[10px] text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  <Check className="h-2.5 w-2.5" />
                  Read
                </Badge>
              )}
              {leadStory.publishedAt && (
                <span className="font-mono-label text-[11px] text-stone-600 dark:text-slate-400">
                  {leadStory.publishedAt}
                </span>
              )}
            </div>

            <h1
              title={leadStory.title}
              className="font-editorial mb-3.5 line-clamp-3 text-2xl font-bold leading-[1.18] tracking-[-0.02em] text-stone-950 sm:text-[1.75rem] lg:text-[2rem] dark:text-white"
            >
              {leadStory.title}
            </h1>

            <p className="mb-6 max-w-[62ch] text-[15px] leading-[1.65] text-stone-700 sm:text-base dark:text-slate-300">
              {leadSummaryParts.lead ? (
                <>
                  <strong className="font-semibold text-stone-950 dark:text-white">
                    {leadSummaryParts.lead}
                  </strong>{' '}
                  {leadSummaryParts.rest}
                </>
              ) : (
                leadStory.summary
              )}
            </p>

            {leadTakeaways.length > 0 && (
              <div className="mb-6 border-l-2 border-stone-300 pl-4 dark:border-slate-700">
                <div className="font-mono-label mb-2 text-[10px] font-semibold tracking-[0.1em] text-stone-600 uppercase dark:text-slate-400">
                  Key Takeaways
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                  {leadTakeaways.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ax-border)] pt-4">
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              Courtesy:{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {leadStory.sourceName}
              </span>{' '}
              · <span className="font-mono-label">{leadStory.readTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="default" onClick={() => onOpenArticle(leadStory)}>
                Read Full Brief
              </Button>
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
                  Source
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
          </div>
        </Card>
      </TiltCard>

      {/* 6-Domain Snapshot Index */}
      <Card className="flex flex-col p-5 sm:p-6 lg:col-span-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ax-border)] pb-4">
          <div>
            <h2 className="font-editorial text-lg font-bold tracking-tight text-stone-950 dark:text-white">
              6-Domain Snapshot
            </h2>
            <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-400">
              Top signal from each beat at a glance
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
                  ? 'Pause Brief'
                  : 'Resume Brief'
                : 'Listen to 6-Beat Brief'}
            </Button>
          ) : (
            <Badge
              variant="secondary"
              className="font-mono-label rounded-lg px-2 py-1 text-[10px]"
            >
              6 Beats
            </Badge>
          )}
        </div>

        <ol className="flex flex-1 flex-col justify-between divide-y divide-[var(--ax-border)]">
          {domainSnapshots.map(({ category, story }, idx) => (
            <li key={category.id} className="flex flex-1 items-center">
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
                className="group flex w-full cursor-pointer items-start gap-3 py-3 text-left transition-colors focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none lg:py-2"
              >
                <span className="font-mono-label mt-0.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      <span className={cn('h-1.5 w-1.5 rounded-full', category.dotClass)} />
                      {category.label}
                    </span>
                    <span
                      title={`Courtesy: ${story.sourceName}`}
                      className="font-mono-label inline-flex shrink-0 items-center gap-1 text-[10px] text-zinc-600 dark:text-zinc-400"
                    >
                      {readIds.includes(story.id) && (
                        <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                      )}
                      {story.sourceName}
                    </span>
                  </div>
                  <p className="font-editorial line-clamp-2 text-[15px] font-bold leading-snug text-zinc-950 group-hover:text-indigo-700 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                    {story.title}
                  </p>
                </div>
              </motion.button>
            </li>
          ))}
        </ol>
      </Card>
    </motion.section>
  );
}
