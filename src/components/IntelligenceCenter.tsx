import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Activity,
  Clock,
  ExternalLink,
  Link2,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CategoryId, CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  getLocalizedCategory,
  getLocalizedStory,
  localizeSignalReason,
  localizeStrength,
  localizeTrend,
  type Language,
} from '@/i18n';
import { CategoryIcon } from '@/components/Icons';
import { SignalBadge } from '@/components/SignalBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { askAxionLocal } from '@/intelligence/askAxion';
import { analyzeCrossDomainLinks } from '@/intelligence/crossDomainAnalyzer';
import { scoreAllStories } from '@/intelligence/impactScorer';
import {
  clearIntelligenceStorage,
  recordAndLoadTrends,
} from '@/intelligence/trendStorage';
import type { AskAxionAnswer, TrendSummary } from '@/intelligence/types';
import { cn, sanitizeExternalUrl } from '@/lib/utils';

type TabId = 'signals' | 'cross' | 'ask' | 'trends';

const TAB_ICONS: Record<TabId, typeof Sparkles> = {
  signals: Sparkles,
  cross: Link2,
  ask: MessageSquareText,
  trends: Clock,
};

const TAB_IDS: TabId[] = ['signals', 'cross', 'ask', 'trends'];

export interface IntelligenceCenterProps {
  items: NewsItem[];
  savedItems: NewsItem[];
  categories: CategoryMeta[];
  topSignalStoryId?: string;
  lang: Language;
  editionMeta: {
    dateLabel: string;
    editionNumber: string;
  };
  referenceMs?: number;
  onOpenArticle: (story: NewsItem) => void;
}

export function IntelligenceCenter({
  items,
  savedItems,
  categories,
  topSignalStoryId,
  lang,
  editionMeta,
  referenceMs,
  onOpenArticle,
}: IntelligenceCenterProps) {
  const t = UI_COPY[lang];
  const [activeTab, setActiveTab] = useState<TabId>('signals');
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<AskAxionAnswer[]>([]);
  const [trendSummary, setTrendSummary] = useState<TrendSummary>({
    available: true,
    editionCount: 0,
    maxEditions: 30,
    trends: [],
  });
  const [clearingTrends, setClearingTrends] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const categoryMap = useMemo(
    () =>
      Object.fromEntries(categories.map((cat) => [cat.id, cat])) as Record<
        CategoryId,
        CategoryMeta
      >,
    [categories],
  );

  const connections = useMemo(() => analyzeCrossDomainLinks(items, 8), [items]);
  const signals = useMemo(
    () => scoreAllStories(items, connections, referenceMs),
    [items, connections, referenceMs],
  );
  const topSignals = useMemo(() => signals.slice(0, 6), [signals]);

  useEffect(() => {
    let active = true;
    void recordAndLoadTrends(
      items,
      editionMeta.dateLabel,
      editionMeta.editionNumber,
    ).then((summary) => {
      if (active) setTrendSummary(summary);
    });
    return () => {
      active = false;
    };
  }, [items, editionMeta.dateLabel, editionMeta.editionNumber]);

  const runQuery = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    // Map localized quick prompts to canonical English intent tokens for the local matcher.
    let engineQuery = trimmed;
    if (trimmed === 'आज की शीर्ष 5 खबरें') engineQuery = 'Top 5 today';
    else if (trimmed === 'भारत के लिए क्या अहम है?') engineQuery = 'What matters for India?';
    else if (trimmed === 'एआई और साइबर जुड़ाव') engineQuery = 'AI & Cyber links';
    else if (trimmed === 'मेरे सहेजे गए लेख देखें') engineQuery = 'Check my saved briefs';
    const answer = askAxionLocal({
      query: engineQuery,
      items,
      savedItems,
      signals,
      connections,
      lang,
    });
    setHistory((prev) => [{ ...answer, query: trimmed }, ...prev].slice(0, 6));
    setQuery('');
  };

  const handleAskSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runQuery(query);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx: number;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (currentIdx - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TAB_IDS.length - 1;
    else return;

    event.preventDefault();
    const nextTabId = TAB_IDS[nextIdx];
    setActiveTab(nextTabId);
    tabRefs.current[nextTabId]?.focus();
  };

  const handleClearTrends = async () => {
    setClearingTrends(true);
    setClearedNotice(false);
    const ok = await clearIntelligenceStorage();
    setClearingTrends(false);
    if (ok) {
      setTrendSummary((prev) => ({
        ...prev,
        editionCount: 0,
        trends: [],
      }));
      setClearedNotice(true);
    }
  };

  return (
    <section
      aria-labelledby="intelligence-center-heading"
      className="ax-glass-panel mt-14 overflow-hidden rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)] p-5 shadow-[var(--ax-shadow-card)] sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--ax-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-700 uppercase dark:text-indigo-400">
            {t.intelEyebrow}
          </p>
          <h2
            id="intelligence-center-heading"
            className="font-editorial mt-1.5 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-white"
          >
            {t.intelHeading}
          </h2>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span className="font-mono-label">{t.intelPrivacyBadge}</span>
        </span>
      </div>

      {/* Horizontally Scrollable Accessible Tab Bar */}
      <div
        role="tablist"
        aria-label={t.intelEyebrow}
        className="no-scrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1"
      >
        {TAB_IDS.map((tabId, idx) => {
          const Icon = TAB_ICONS[tabId];
          const isSelected = activeTab === tabId;
          return (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[tabId] = el;
              }}
              id={`intel-tab-${tabId}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`intel-panel-${tabId}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tabId)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:text-sm',
                isSelected
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:bg-indigo-500'
                  : 'border-[var(--ax-border)] bg-[var(--ax-surface-muted)] text-stone-700 hover:border-[var(--ax-border-strong)] hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{t.intelTabs[tabId]}</span>
              {tabId === 'cross' && (
                <span
                  className={cn(
                    'font-mono-label rounded-full px-1.5 py-0.5 text-[10px]',
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-200/80 text-stone-800 dark:bg-white/10 dark:text-slate-200',
                  )}
                >
                  {connections.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="mt-5">
        {/* 1. Top Signals */}
        {activeTab === 'signals' && (
          <div
            id="intel-panel-signals"
            role="tabpanel"
            aria-labelledby="intel-tab-signals"
            className="space-y-4"
          >
            <div className="space-y-2">
              <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                {t.intelSignalsDisclaimer}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-600 dark:text-slate-300">
                <span className="font-mono-label text-[10px] font-semibold tracking-[0.08em] text-stone-500 uppercase dark:text-slate-400">
                  {t.signalLegendTitle}:
                </span>
                {t.signalLegendItems.map((entry) => (
                  <span key={entry.key} className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        entry.key === 'gold' && 'bg-amber-500 dark:bg-amber-400',
                        entry.key === 'highSignal' && 'bg-indigo-600 dark:bg-indigo-400',
                        entry.key === 'worthKnowing' && 'bg-slate-500 dark:bg-slate-400',
                        entry.key === 'routine' && 'bg-stone-400 dark:bg-slate-500',
                        entry.key === 'lowSignal' && 'bg-stone-300 dark:bg-slate-600',
                      )}
                    />
                    <span>{entry.label}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-3.5 md:grid-cols-2">
              {topSignals.map((sig) => {
                const cat = getLocalizedCategory(categoryMap[sig.item.category], lang);
                const locStory = getLocalizedStory(sig.item, lang);
                const safeUrl = sanitizeExternalUrl(sig.item.sourceUrl);
                return (
                  <article
                    key={sig.item.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          variant="category"
                          className={cn('px-2 py-0.5 text-[11px]', cat.badgeClass)}
                        >
                          <CategoryIcon category={sig.item.category} className="h-3 w-3" />
                          {cat.shortLabel}
                        </Badge>
                        <SignalBadge
                          score={sig.score}
                          labelKey={sig.labelKey}
                          isTopSignal={sig.item.id === topSignalStoryId}
                          lang={lang}
                          compact
                        />
                      </div>

                      <h3 className="font-editorial mt-3 line-clamp-2 text-base font-bold leading-snug text-stone-950 dark:text-white">
                        {locStory.title}
                      </h3>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {sig.signal.reasons.map((reason, rIdx) => (
                          <span
                            key={`${reason.key}-${rIdx}`}
                            className="font-mono-label rounded-md border border-[var(--ax-border)] bg-[var(--ax-surface-solid)] px-2 py-0.5 text-[10px] font-medium text-stone-700 dark:text-slate-300"
                          >
                            {localizeSignalReason(reason, lang)}{' '}
                            {reason.key === 'beatBase'
                              ? reason.delta.toFixed(1)
                              : reason.delta > 0
                                ? `+${reason.delta.toFixed(1)}`
                                : reason.delta.toFixed(1)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ax-border)] pt-3 text-xs">
                      <span
                        title={`${t.courtesy} ${sig.item.sourceName}`}
                        className="min-w-0 truncate text-stone-600 dark:text-slate-400"
                      >
                        {t.courtesy}{' '}
                        <strong className="font-semibold text-stone-900 dark:text-slate-100">
                          {sig.item.sourceName}
                        </strong>
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-stone-700 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-slate-300 dark:hover:text-indigo-300"
                          >
                            {t.source}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenArticle(sig.item)}
                        >
                          {t.openBrief}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Cross-Domain */}
        {activeTab === 'cross' && (
          <div
            id="intel-panel-cross"
            role="tabpanel"
            aria-labelledby="intel-tab-cross"
            className="space-y-4"
          >
            {connections.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ax-border-strong)] bg-[var(--ax-surface-muted)] p-8 text-center">
                <Activity className="mx-auto h-6 w-6 text-stone-500 dark:text-slate-400" />
                <p className="font-editorial mt-2 text-lg font-bold text-stone-950 dark:text-white">
                  {t.intelCrossEmptyTitle}
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  {t.intelCrossEmptyBody}
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {connections.map((conn) => {
                  const catA = getLocalizedCategory(categoryMap[conn.storyA.category], lang);
                  const catB = getLocalizedCategory(categoryMap[conn.storyB.category], lang);
                  const explanation =
                    lang === 'hi'
                      ? `${catA.shortLabel} और ${catB.shortLabel} दोनों समाचारों में ${conn.sharedEntities.join(', ')} का उल्लेख है (${Math.round(conn.similarity * 100)}% शाब्दिक समानता)।`
                      : conn.explanation;
                  return (
                    <article
                      key={conn.id}
                      className="rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="category"
                            className={cn('px-2 py-0.5 text-[11px]', catA.badgeClass)}
                          >
                            {catA.shortLabel}
                          </Badge>
                          <span
                            aria-hidden="true"
                            className="text-xs text-stone-500 dark:text-slate-400"
                          >
                            ↔
                          </span>
                          <Badge
                            variant="category"
                            className={cn('px-2 py-0.5 text-[11px]', catB.badgeClass)}
                          >
                            {catB.shortLabel}
                          </Badge>
                        </div>

                        <span
                          className={cn(
                            'font-mono-label rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            conn.strength === 'Strong'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300',
                          )}
                        >
                          {localizeStrength(conn.strength, lang)}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                        {explanation}
                      </p>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {conn.sharedEntities.map((ent) => (
                          <span
                            key={ent}
                            className="font-mono-label rounded-md border border-[var(--ax-border)] bg-[var(--ax-surface-solid)] px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300"
                          >
                            {ent}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3.5 space-y-2 border-t border-[var(--ax-border)] pt-3">
                        {[conn.storyA, conn.storyB].map((story) => {
                          const locStory = getLocalizedStory(story, lang);
                          return (
                            <div
                              key={story.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-stone-900 dark:text-slate-100">
                                  {locStory.title}
                                </p>
                                <p className="truncate text-[11px] text-stone-600 dark:text-slate-400">
                                  {t.courtesy} {story.sourceName}
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenArticle(story)}
                                className="shrink-0"
                              >
                                {t.openBrief}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. Ask Axion */}
        {activeTab === 'ask' && (
          <div
            id="intel-panel-ask"
            role="tabpanel"
            aria-labelledby="intel-tab-ask"
            className="space-y-4"
          >
            <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
              {t.intelAskDesc(items.length, savedItems.length)}
            </p>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {t.intelQuickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => runQuery(prompt)}
                  className="shrink-0 cursor-pointer rounded-full border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:border-[var(--ax-border-strong)] hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-slate-200 dark:hover:text-indigo-300"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleAskSubmit} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t.intelTabs.ask}
                placeholder={t.intelAskPlaceholder}
                className="flex-1 rounded-xl border-[var(--ax-border)] bg-[var(--ax-surface-solid)]"
              />
              <Button type="submit" variant="default" disabled={!query.trim()}>
                <Send className="h-3.5 w-3.5" />
                {t.intelAskBtn}
              </Button>
            </form>

            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ax-border-strong)] bg-[var(--ax-surface-muted)] p-6 text-center text-xs text-stone-600 dark:text-slate-400">
                {t.intelAskEmpty}
              </div>
            ) : (
              <div className="space-y-3.5">
                {history.map((answer, idx) => (
                  <article
                    key={`${answer.query}-${idx}`}
                    className="rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4"
                  >
                    <p className="font-mono-label text-[10px] font-semibold tracking-[0.08em] text-indigo-700 uppercase dark:text-indigo-300">
                      {t.intelQueryLabel} {answer.query}
                    </p>
                    <h3 className="font-editorial mt-1 text-lg font-bold text-stone-950 dark:text-white">
                      {answer.headline}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                      {answer.summary}
                    </p>

                    {answer.bullets.length > 0 && (
                      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-stone-800 dark:text-slate-200">
                        {answer.bullets.map((bullet, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {answer.citations.length > 0 && (
                      <div className="mt-3.5 space-y-2 border-t border-[var(--ax-border)] pt-3">
                        {answer.citations.map((cit) => {
                          const locCit = getLocalizedStory(cit.item, lang);
                          return (
                            <div
                              key={cit.item.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-stone-900 dark:text-slate-100">
                                  {t.courtesy} {cit.item.sourceName}
                                </span>
                                {cit.isSaved && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                                    {t.intelSavedBadge}
                                  </span>
                                )}
                                <p className="truncate text-[11px] text-stone-600 dark:text-slate-400">
                                  {locCit.title}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                {cit.safeUrl && (
                                  <a
                                    href={cit.safeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-stone-700 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-slate-300 dark:hover:text-indigo-300"
                                  >
                                    {t.original}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => onOpenArticle(cit.item)}
                                >
                                  {t.openBrief}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. Trend Memory */}
        {activeTab === 'trends' && (
          <div
            id="intel-panel-trends"
            role="tabpanel"
            aria-labelledby="intel-tab-trends"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4">
              <div>
                <p className="font-mono-label text-[11px] font-semibold tracking-[0.08em] text-stone-600 uppercase dark:text-slate-400">
                  {t.intelMemoryLabel}
                </p>
                <p className="mt-1 text-sm font-bold text-stone-950 dark:text-white">
                  {trendSummary.available
                    ? t.intelMemoryCount(trendSummary.editionCount, trendSummary.maxEditions)
                    : t.intelMemoryUnavailable}
                </p>
                {clearedNotice && (
                  <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {t.intelMemoryCleared}
                  </p>
                )}
              </div>

              {trendSummary.available && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearTrends}
                  disabled={clearingTrends || trendSummary.editionCount === 0}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.intelMemoryClearBtn}
                </Button>
              )}
            </div>

            {!trendSummary.available ? (
              <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                {t.intelMemoryUnavailableBody}
              </p>
            ) : trendSummary.editionCount <= 1 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ax-border-strong)] bg-[var(--ax-surface-muted)] p-6">
                <h3 className="font-editorial text-lg font-bold text-stone-950 dark:text-white">
                  {t.intelDay1Title}
                </h3>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  {t.intelDay1Body(trendSummary.maxEditions)}
                </p>
              </div>
            ) : null}

            {trendSummary.trends.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {trendSummary.trends.map((entry) => (
                  <div
                    key={entry.entity}
                    className="rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-stone-950 dark:text-white">
                        {entry.entity}
                      </span>
                      <span
                        className={cn(
                          'font-mono-label shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          entry.trend === 'Recurring'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                            : entry.trend === 'Rising'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-stone-200/80 text-stone-800 dark:bg-white/10 dark:text-slate-200',
                        )}
                      >
                        {localizeTrend(entry.trend, lang)}
                      </span>
                    </div>
                    <p className="font-mono-label mt-1 text-[11px] text-stone-600 dark:text-slate-400">
                      {t.intelMentionsLabel(entry.totalMentions, entry.editions)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {entry.beats.map((beat) => {
                        const cat = categoryMap[beat];
                        if (!cat) return null;
                        return (
                          <span
                            key={beat}
                            className="inline-flex items-center gap-1 rounded bg-[var(--ax-surface-solid)] px-1.5 py-0.5 text-[10px] font-medium text-stone-700 dark:text-slate-300"
                          >
                            <span className={cn('h-1.5 w-1.5 rounded-full', cat.dotClass)} />
                            {getLocalizedCategory(cat, lang).shortLabel}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
