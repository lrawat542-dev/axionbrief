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
import { CategoryIcon } from '@/components/Icons';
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

const TABS: Array<{ id: TabId; label: string; icon: typeof Sparkles }> = [
  { id: 'signals', label: 'Top Signals', icon: Sparkles },
  { id: 'cross', label: 'Cross-Domain', icon: Link2 },
  { id: 'ask', label: 'Ask Axion', icon: MessageSquareText },
  { id: 'trends', label: 'Trend Memory', icon: Clock },
];

const QUICK_PROMPTS = [
  'Top 5 today',
  'What matters for India?',
  'AI & Cyber links',
  'Check my saved briefs',
];

export interface IntelligenceCenterProps {
  items: NewsItem[];
  savedItems: NewsItem[];
  categories: CategoryMeta[];
  editionMeta: {
    dateLabel: string;
    editionNumber: string;
  };
  onOpenArticle: (story: NewsItem) => void;
}

export function IntelligenceCenter({
  items,
  savedItems,
  categories,
  editionMeta,
  onOpenArticle,
}: IntelligenceCenterProps) {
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
  const signals = useMemo(() => scoreAllStories(items, connections), [items, connections]);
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
    const answer = askAxionLocal({
      query: trimmed,
      items,
      savedItems,
      signals,
      connections,
    });
    setHistory((prev) => [answer, ...prev].slice(0, 6));
    setQuery('');
  };

  const handleAskSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runQuery(query);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx: number;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TABS.length - 1;
    else return;

    event.preventDefault();
    const nextTab = TABS[nextIdx];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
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
            Axion Intelligence Center
          </p>
          <h2
            id="intelligence-center-heading"
            className="font-editorial mt-1.5 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-white"
          >
            Know what matters. Understand why.
          </h2>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span className="font-mono-label">100% On-Device · 0 External Calls</span>
        </span>
      </div>

      {/* Horizontally Scrollable Accessible Tab Bar */}
      <div
        role="tablist"
        aria-label="Intelligence center views"
        className="no-scrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1"
      >
        {TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`intel-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`intel-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:text-sm',
                isSelected
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:bg-indigo-500'
                  : 'border-[var(--ax-border)] bg-[var(--ax-surface-muted)] text-stone-700 hover:border-[var(--ax-border-strong)] hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'cross' && (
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
            <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
              Algorithmic signal scores (0–100) computed locally from verifiable inputs
              (pins, urgency/policy terms, recency, cross-beat overlap, and briefing
              depth) — a triage aid, not objective truth.
            </p>

            <div className="grid gap-3.5 md:grid-cols-2">
              {topSignals.map((sig) => {
                const cat = categoryMap[sig.item.category];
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
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-label text-[11px] font-bold text-stone-950 dark:text-white">
                            {sig.score}
                            <span className="font-normal text-stone-600 dark:text-slate-400">
                              /100
                            </span>
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                              sig.tier === 'High Signal'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                                : sig.tier === 'Elevated'
                                  ? 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200'
                                  : 'bg-stone-200/80 text-stone-800 dark:bg-white/10 dark:text-slate-200',
                            )}
                          >
                            {sig.tier}
                          </span>
                        </div>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/90 dark:bg-white/10"
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500"
                          style={{ width: `${sig.score}%` }}
                        />
                      </div>

                      <h3 className="font-editorial mt-3 line-clamp-2 text-base font-bold leading-snug text-stone-950 dark:text-white">
                        {sig.item.title}
                      </h3>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {sig.factors.map((factor) => (
                          <span
                            key={factor.label}
                            className="font-mono-label rounded-md border border-[var(--ax-border)] bg-[var(--ax-surface-solid)] px-2 py-0.5 text-[10px] font-medium text-stone-700 dark:text-slate-300"
                          >
                            {factor.label} +{factor.points}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ax-border)] pt-3 text-xs">
                      <span
                        title={`Courtesy: ${sig.item.sourceName}`}
                        className="min-w-0 truncate text-stone-600 dark:text-slate-400"
                      >
                        Courtesy:{' '}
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
                            Source
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenArticle(sig.item)}
                        >
                          Open Brief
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
                  No strong cross-beat overlap in this edition.
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  AxionBrief never invents connections. Cross-domain links appear only when
                  two different beats share extracted entities and meet strict lexical
                  similarity thresholds.
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {connections.map((conn) => {
                  const catA = categoryMap[conn.storyA.category];
                  const catB = categoryMap[conn.storyB.category];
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
                          {conn.strength}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                        {conn.explanation}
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
                        {[conn.storyA, conn.storyB].map((story) => (
                          <div
                            key={story.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-stone-900 dark:text-slate-100">
                                {story.title}
                              </p>
                              <p className="truncate text-[11px] text-stone-600 dark:text-slate-400">
                                Courtesy: {story.sourceName}
                              </p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onOpenArticle(story)}
                              className="shrink-0"
                            >
                              Open Brief
                            </Button>
                          </div>
                        ))}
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
              Grounded local Q&amp;A over today&apos;s {items.length} briefs and your{' '}
              {savedItems.length} saved {savedItems.length === 1 ? 'story' : 'stories'}.
              Extracts matching lines verbatim — no generative AI or external servers.
            </p>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((prompt) => (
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
                aria-label="Ask Axion about today's briefs"
                placeholder="Ask e.g. 'What matters for India?' or 'CISA'"
                className="flex-1 rounded-xl border-[var(--ax-border)] bg-[var(--ax-surface-solid)]"
              />
              <Button type="submit" variant="default" disabled={!query.trim()}>
                <Send className="h-3.5 w-3.5" />
                Ask
              </Button>
            </form>

            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ax-border-strong)] bg-[var(--ax-surface-muted)] p-6 text-center text-xs text-stone-600 dark:text-slate-400">
                Tap a quick prompt above or type a question to query today&apos;s edition
                locally.
              </div>
            ) : (
              <div className="space-y-3.5">
                {history.map((answer, idx) => (
                  <article
                    key={`${answer.query}-${idx}`}
                    className="rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-4"
                  >
                    <p className="font-mono-label text-[10px] font-semibold tracking-[0.08em] text-indigo-700 uppercase dark:text-indigo-300">
                      Query: {answer.query}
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
                        {answer.citations.map((cit) => (
                          <div
                            key={cit.item.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold text-stone-900 dark:text-slate-100">
                                Courtesy: {cit.item.sourceName}
                              </span>
                              {cit.isSaved && (
                                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                                  Saved
                                </span>
                              )}
                              <p className="truncate text-[11px] text-stone-600 dark:text-slate-400">
                                {cit.item.title}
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
                                  Original
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenArticle(cit.item)}
                              >
                                Open Brief
                              </Button>
                            </div>
                          </div>
                        ))}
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
                  Local IndexedDB Memory
                </p>
                <p className="mt-1 text-sm font-bold text-stone-950 dark:text-white">
                  {trendSummary.available
                    ? `${trendSummary.editionCount} / ${trendSummary.maxEditions} editions stored on this device`
                    : 'Unavailable in this browser session (private/restricted storage)'}
                </p>
                {clearedNotice && (
                  <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Local intelligence history cleared.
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
                  Clear Local Intelligence Data
                </Button>
              )}
            </div>

            {!trendSummary.available ? (
              <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                Top Signals, Cross-Domain links, and Ask Axion continue working in memory
                without storing any history.
              </p>
            ) : trendSummary.editionCount <= 1 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ax-border-strong)] bg-[var(--ax-surface-muted)] p-6">
                <h3 className="font-editorial text-lg font-bold text-stone-950 dark:text-white">
                  Day 1 baseline captured
                </h3>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  Today&apos;s edition entities have been snapshotted locally in your
                  browser. Revisit on future editions (up to {trendSummary.maxEditions}{' '}
                  days) to automatically spot recurring topics and rising cross-beat
                  shifts.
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
                        {entry.trend}
                      </span>
                    </div>
                    <p className="font-mono-label mt-1 text-[11px] text-stone-600 dark:text-slate-400">
                      {entry.totalMentions} mention{entry.totalMentions === 1 ? '' : 's'} ·{' '}
                      {entry.editions} edition{entry.editions === 1 ? '' : 's'}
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
                            {cat.shortLabel}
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
