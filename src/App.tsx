import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  CATEGORIES,
  DAILY_EDITION,
  type CategoryId,
  type NewsItem,
} from '@/data/dailyBriefing';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { AudioMiniPlayer } from '@/components/AudioMiniPlayer';
import { BeatGraphic } from '@/components/BeatGraphic';
import { DashboardStrip } from '@/components/DashboardStrip';
import { EditionTicker } from '@/components/EditionTicker';
import { CategoryIcon } from '@/components/Icons';
import type { InfoModalTab } from '@/components/InfoModal';
import { LeadStoryHero } from '@/components/LeadStoryHero';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { QuickBriefDialog } from '@/components/QuickBriefDialog';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { StoryCard } from '@/components/StoryCard';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useSpeechBrief } from '@/hooks/useSpeechBrief';
import {
  cn,
  isLegacyPositionalId,
  pruneOldReadKeys,
  readSavedItems,
  readStorageValue,
  readStoredStringArray,
  removeStorageValue,
  sanitizeExternalUrl,
  writeStorageValue,
} from '@/lib/utils';

const LazyInfoModal = lazy(() =>
  import('@/components/InfoModal').then((mod) => ({ default: mod.InfoModal })),
);

const categoryMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const READ_STORAGE_KEY = `axionbrief-read-${DAILY_EDITION.dateLabel}`;
const SAVED_ITEMS_STORAGE_KEY = 'axionbrief-saved-items';

export function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoModalMounted, setInfoModalMounted] = useState(false);
  const [infoModalTab, setInfoModalTab] = useState<InfoModalTab>('about');
  const copyTimerRef = useRef<number | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const resultsCountRef = useRef<HTMLDivElement | null>(null);
  const speech = useSpeechBrief();

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  const [darkMode, setDarkMode] = useState<boolean>(
    () => readStorageValue('axionbrief-theme') === 'dark',
  );

  const [savedItems, setSavedItems] = useState<NewsItem[]>(() =>
    readSavedItems(SAVED_ITEMS_STORAGE_KEY),
  );

  const savedIdSet = useMemo(
    () => new Set(savedItems.map((item) => item.id)),
    [savedItems],
  );

  const [readIds, setReadIds] = useState<string[]>(() =>
    readStoredStringArray(READ_STORAGE_KEY).filter((id) => !isLegacyPositionalId(id)),
  );

  useEffect(() => {
    pruneOldReadKeys('axionbrief-read-', 7);
    removeStorageValue('axionbrief-saved');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      writeStorageValue('axionbrief-theme', 'dark');
    } else {
      root.classList.remove('dark');
      writeStorageValue('axionbrief-theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    writeStorageValue(SAVED_ITEMS_STORAGE_KEY, JSON.stringify(savedItems));
  }, [savedItems]);

  useEffect(() => {
    writeStorageValue(READ_STORAGE_KEY, JSON.stringify(readIds));
  }, [readIds]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleSave = useCallback((story: NewsItem) => {
    if (isLegacyPositionalId(story.id)) return;
    setSavedItems((prev) => {
      if (prev.some((item) => item.id === story.id)) {
        return prev.filter((item) => item.id !== story.id);
      }
      const snapshot: NewsItem = { ...story };
      delete snapshot.featured;
      return [snapshot, ...prev];
    });
  }, []);

  const captureFocusOrigin = useCallback(() => {
    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const restoreDialogFocus = useCallback((event: Event) => {
    event.preventDefault();
    const target = lastFocusedRef.current;
    if (target && target.isConnected) {
      target.focus();
      return;
    }
    const firstCardHeadingBtn = document.querySelector<HTMLButtonElement>(
      '[data-story-card-heading] button',
    );
    if (firstCardHeadingBtn) {
      firstCardHeadingBtn.focus();
      return;
    }
    resultsCountRef.current?.focus();
  }, []);

  const openArticle = useCallback(
    (story: NewsItem) => {
      captureFocusOrigin();
      setActiveArticle(story);
      setReadIds((prev) => (prev.includes(story.id) ? prev : [...prev, story.id]));
    },
    [captureFocusOrigin],
  );

  const resetReadProgress = useCallback(() => {
    setReadIds([]);
  }, []);

  const leadStory = useMemo(
    () => DAILY_EDITION.items.find((item) => item.featured) ?? DAILY_EDITION.items[0],
    [],
  );

  const domainSnapshots = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        category: cat,
        story: DAILY_EDITION.items.find((item) => item.category === cat.id),
      })).filter(
        (entry): entry is { category: (typeof CATEGORIES)[number]; story: NewsItem } =>
          Boolean(entry.story),
      ),
    [],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const basePool = showSavedOnly ? savedItems : DAILY_EDITION.items;
    return basePool.filter((item) => {
      // Keep the currently open story visible while the dialog is open so focus returns cleanly.
      if (unreadOnly && readIds.includes(item.id) && activeArticle?.id !== item.id) {
        return false;
      }
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q) ||
        item.impactLabel.toLowerCase().includes(q) ||
        item.keyTakeaways.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [
    selectedCategory,
    searchQuery,
    showSavedOnly,
    unreadOnly,
    savedItems,
    readIds,
    activeArticle,
  ]);

  const activeCategoryMeta =
    selectedCategory === 'all' ? null : categoryMap[selectedCategory];

  const isDefaultView =
    selectedCategory === 'all' &&
    searchQuery.trim() === '' &&
    !showSavedOnly &&
    !unreadOnly;

  const isDigestActive = speech.mode === 'digest' && speech.isActive;

  const handleListenDigest = useCallback(() => {
    if (isDigestActive) {
      speech.togglePlayPause();
      return;
    }
    speech.playQueue(
      domainSnapshots.map(({ category, story }) => ({
        id: story.id,
        label: category.label,
        title: story.title,
        text: `${category.label}, from ${story.sourceName}. ${story.title}. ${story.summary}`,
        dotClass: category.dotClass,
      })),
      'digest',
    );
  }, [domainSnapshots, isDigestActive, speech]);

  const handleListenArticle = useCallback(
    (article: NewsItem) => {
      if (speech.mode === 'article' && speech.activeId === article.id && speech.isActive) {
        speech.togglePlayPause();
        return;
      }
      const category = categoryMap[article.category];
      const takeawaysScript =
        article.keyTakeaways.length > 0
          ? ` Key takeaways: ${article.keyTakeaways.join(' ')}`
          : '';
      const bodyText =
        article.fullContent && article.fullContent.length > 0
          ? article.fullContent.join(' ')
          : article.summary;
      speech.playQueue(
        [
          {
            id: article.id,
            label: category.label,
            title: article.title,
            text: `${article.title}. ${bodyText}${takeawaysScript}`,
            dotClass: category.dotClass,
          },
        ],
        'article',
      );
    },
    [speech],
  );

  const handleCopyDigest = useCallback(async () => {
    const lines = [
      `AxionBrief Daily Digest — ${DAILY_EDITION.dateLabel} (${DAILY_EDITION.editionNumber})`,
      '',
      ...domainSnapshots.flatMap(({ category, story }) => {
        const safeUrl = sanitizeExternalUrl(story.sourceUrl);
        return [
          `[${category.label}] ${story.title}`,
          story.summary,
          safeUrl
            ? `Source (${story.sourceName}): ${safeUrl}`
            : `Source: ${story.sourceName}`,
          '',
        ];
      }),
    ];
    const text = lines.join('\n').trim();

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedDigest(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedDigest(false), 2000);
  }, [domainSnapshots]);

  const openInfoModal = useCallback(
    (tab: InfoModalTab) => {
      captureFocusOrigin();
      setInfoModalMounted(true);
      setInfoModalTab(tab);
      setInfoModalOpen(true);
    },
    [captureFocusOrigin],
  );

  const handleResetFilters = useCallback(() => {
    setSelectedCategory('all');
    setSearchQuery('');
    setShowSavedOnly(false);
    setUnreadOnly(false);
  }, []);

  const filterTabs = useMemo(
    () => [
      { id: 'all' as const, label: 'All Topics', count: DAILY_EDITION.items.length },
      ...CATEGORIES.map((cat) => ({
        id: cat.id,
        label: cat.label,
        count: DAILY_EDITION.items.filter((i) => i.category === cat.id).length,
        dotClass: cat.dotClass,
      })),
    ],
    [],
  );

  const isThisArticleActive = Boolean(
    activeArticle &&
      speech.mode === 'article' &&
      speech.activeId === activeArticle.id &&
      speech.isActive,
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip bg-[var(--ax-canvas)] text-zinc-950 transition-colors duration-200 dark:text-zinc-100">
        <AmbientBackdrop />
        <div className="relative z-10">
        {/* Hairline Scroll Progress Bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothScrollProgress }}
          className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-indigo-600 dark:bg-indigo-400"
        />

        <EditionTicker
          dateLabel={DAILY_EDITION.dateLabel}
          editionNumber={DAILY_EDITION.editionNumber}
          updatedAt={DAILY_EDITION.updatedAt}
          totalBriefs={DAILY_EDITION.items.length}
          domainSnapshots={domainSnapshots}
          tickerPaused={tickerPaused}
          onToggleTickerPause={() => setTickerPaused((p) => !p)}
          onSelectStory={openArticle}
        />

        <SiteHeader
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          showSavedOnly={showSavedOnly}
          savedCount={savedItems.length}
          darkMode={darkMode}
          onSearchChange={setSearchQuery}
          onSelectCategory={(cat) => {
            setShowSavedOnly(false);
            setSelectedCategory(cat);
          }}
          onToggleSaved={() => setShowSavedOnly((v) => !v)}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onResetHome={handleResetFilters}
        />

        <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <DashboardStrip
            categories={CATEGORIES}
            items={DAILY_EDITION.items}
            readIds={readIds}
            selectedCategory={selectedCategory}
            unreadOnly={unreadOnly}
            copied={copiedDigest}
            onSelectCategory={setSelectedCategory}
            onToggleUnreadOnly={() => setUnreadOnly((v) => !v)}
            onResetRead={resetReadProgress}
            onCopyDigest={handleCopyDigest}
          />

          <AnimatePresence initial={false}>
            {isDefaultView && leadStory && (
              <LeadStoryHero
                leadStory={leadStory}
                leadCategory={categoryMap[leadStory.category]}
                domainSnapshots={domainSnapshots}
                readIds={readIds}
                speechSupported={speech.isSupported}
                isDigestActive={isDigestActive}
                isSpeechPlaying={speech.isPlaying}
                onOpenArticle={openArticle}
                onListenDigest={handleListenDigest}
              />
            )}
          </AnimatePresence>

          {/* Horizontally Scrollable Category Filter Bar with Sliding layoutId Pill */}
          <section className="mb-6 flex flex-col gap-3 border-b border-[var(--ax-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {filterTabs.map((tab) => {
                const isActive = selectedCategory === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(tab.id)}
                    className={cn(
                      'relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:h-9 sm:px-4 sm:text-sm',
                      isActive
                        ? 'text-white'
                        : 'border border-[var(--ax-border)] bg-[var(--ax-surface)] text-zinc-700 hover:border-[var(--ax-border-strong)] hover:bg-[var(--ax-surface-muted)] dark:text-zinc-300',
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeCategoryPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-indigo-600 shadow-xs dark:bg-indigo-500"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      {'dotClass' in tab && tab.dotClass && (
                        <span className={cn('h-1.5 w-1.5 rounded-full', tab.dotClass)} />
                      )}
                      {tab.label}
                      <span className="font-mono-label text-[11px] opacity-80">
                        {tab.count}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div
              ref={resultsCountRef}
              tabIndex={-1}
              className="font-mono-label shrink-0 text-[11px] text-stone-600 focus-visible:outline-none dark:text-slate-400"
            >
              <span className="font-semibold text-stone-900 dark:text-slate-100">
                {filteredItems.length}
              </span>{' '}
              {filteredItems.length === 1 ? 'story' : 'stories'}
              {showSavedOnly ? ' · saved' : ''}
              {unreadOnly ? ' · unread' : ''}
            </div>
          </section>

          {/* Category Spotlight Banner */}
          <AnimatePresence mode="wait">
            {activeCategoryMeta && (
              <motion.section
                key={activeCategoryMeta.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <Card className="group relative mb-6 overflow-hidden border-[var(--ax-border)] shadow-xs">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]',
                      activeCategoryMeta.borderAccentClass,
                    )}
                  />
                  <BeatGraphic category={activeCategoryMeta.id} variant="spotlight" />
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11',
                        activeCategoryMeta.badgeClass,
                      )}
                    >
                      <CategoryIcon category={activeCategoryMeta.id} className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-editorial text-lg font-bold tracking-tight text-stone-950 sm:text-xl dark:text-white">
                        {activeCategoryMeta.label}
                      </h2>
                      <p className="text-xs text-stone-600 sm:text-sm dark:text-slate-400">
                        {activeCategoryMeta.tagline}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCategory('all')}
                  >
                    ← All Topics
                  </Button>
                  </div>
                </Card>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Story Grid */}
          {filteredItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
            >
              <Card className="border-dashed border-stone-300 p-10 text-center shadow-none sm:p-12 dark:border-slate-700">
                <p className="font-editorial text-lg font-bold text-stone-900 dark:text-slate-100">
                  {unreadOnly
                    ? 'You’re all caught up on this view.'
                    : 'No matching stories found'}
                </p>
                <p className="mt-1 text-sm text-stone-600 dark:text-slate-400">
                  {unreadOnly
                    ? 'Toggle off Unread Only or reset your filters to browse all briefs.'
                    : 'Try clearing your search or switching back to All Topics.'}
                </p>
                <Button variant="default" className="mt-4" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              </Card>
            </motion.div>
          ) : (
            <motion.section layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, idx) => (
                  <StoryCard
                    key={item.id}
                    item={item}
                    category={categoryMap[item.category]}
                    index={idx}
                    isSaved={savedIdSet.has(item.id)}
                    isRead={readIds.includes(item.id)}
                    onOpen={openArticle}
                    onToggleSave={toggleSave}
                  />
                ))}
              </AnimatePresence>
            </motion.section>
          )}
        </main>

        <SiteFooter
          categories={CATEGORIES}
          extraBottomPadding={speech.isActive}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenInfo={openInfoModal}
        />

        {infoModalMounted && (
          <Suspense fallback={null}>
            <LazyInfoModal
              open={infoModalOpen}
              activeTab={infoModalTab}
              onTabChange={setInfoModalTab}
              onOpenChange={setInfoModalOpen}
              onCloseAutoFocus={restoreDialogFocus}
            />
          </Suspense>
        )}

        <QuickBriefDialog
          article={activeArticle}
          category={activeArticle ? categoryMap[activeArticle.category] : null}
          isSaved={activeArticle ? savedIdSet.has(activeArticle.id) : false}
          speechSupported={speech.isSupported}
          isThisArticleActive={isThisArticleActive}
          isSpeechPlaying={speech.isPlaying}
          onClose={() => setActiveArticle(null)}
          onToggleSave={toggleSave}
          onListenArticle={handleListenArticle}
          onStopSpeech={speech.stop}
          onCloseAutoFocus={restoreDialogFocus}
        />

        <AudioMiniPlayer
          visible={speech.isSupported && speech.isActive}
          currentItem={speech.currentItem}
          currentIndex={speech.currentIndex}
          totalItems={speech.totalItems}
          isPlaying={speech.isPlaying}
          isPaused={speech.isPaused}
          rate={speech.rate}
          onCycleRate={speech.cycleRate}
          onTogglePlayPause={speech.togglePlayPause}
          onStop={speech.stop}
        />

        <MobileBottomNav
          isAllActive={selectedCategory === 'all' && !showSavedOnly && !unreadOnly}
          showSavedOnly={showSavedOnly}
          savedCount={savedItems.length}
          speechSupported={speech.isSupported}
          isDigestActive={isDigestActive}
          isSpeechPlaying={speech.isPlaying}
          darkMode={darkMode}
          onSelectAll={() => {
            handleResetFilters();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleSaved={() => {
            setShowSavedOnly((v) => !v);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onListenDigest={handleListenDigest}
          onToggleTheme={() => setDarkMode((d) => !d)}
        />
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
