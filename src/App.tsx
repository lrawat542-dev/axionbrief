import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, CalendarClock, RefreshCw, SearchX, Sparkles } from 'lucide-react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  CATEGORIES,
  fetchFullEnglishContents,
  fetchHindiTranslations,
  readEmbeddedEdition,
  type CategoryId,
  type DailyEdition,
  type NewsItem,
} from '@/data/dailyBriefing';
import { getUpcomingEvents } from '@/data/upcomingEvents';
import { TomorrowView } from '@/components/TomorrowView';
import { computeSignalScore, getSignalRankInt } from '@/lib/signalScore';
import { AmbientBackdrop } from '@/components/AmbientBackdrop';
import { AudioBriefCta } from '@/components/AudioBriefCta';
import { AudioMiniPlayer } from '@/components/AudioMiniPlayer';
import { DashboardStrip } from '@/components/DashboardStrip';
import { EditionTicker } from '@/components/EditionTicker';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CategoryIcon } from '@/components/Icons';
import type { InfoModalTab } from '@/components/InfoModal';
import { LeadStoryHero } from '@/components/LeadStoryHero';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PrivacyTrustStrip } from '@/components/PrivacyTrustStrip';
import { QuickBriefDialog } from '@/components/QuickBriefDialog';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { StoryCard } from '@/components/StoryCard';
import {
  readThreePreference,
  writeThreePreference,
} from '@/components/three/capabilities';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useSpeechBrief } from '@/hooks/useSpeechBrief';
import {
  UI_COPY,
  formatLocalizedEdition,
  formatLocalizedUpdatedAt,
  formatRelativeAge,
  getLocalizedCategory,
  getLocalizedStory,
  readLanguagePreference,
  writeLanguagePreference,
  type Language,
} from '@/i18n';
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
  type GlassMode,
  type ReaderTextSize,
} from '@/lib/utils';

const LazyInfoModal = lazy(() =>
  import('@/components/InfoModal').then((mod) => ({ default: mod.InfoModal })),
);

const LazyIntelligenceCenter = lazy(() =>
  import('@/components/IntelligenceCenter').then((mod) => ({
    default: mod.IntelligenceCenter,
  })),
);

const categoryMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const SAVED_ITEMS_STORAGE_KEY = 'axionbrief-saved-items';
const GLASS_STORAGE_KEY = 'axionbrief-glass';
const TEXT_SIZE_STORAGE_KEY = 'axionbrief-text-size';

function readGlassMode(): GlassMode {
  const stored = readStorageValue(GLASS_STORAGE_KEY);
  return stored === 'clear' || stored === 'frosted' || stored === 'solid'
    ? stored
    : 'frosted';
}

function readReaderTextSize(): ReaderTextSize {
  const stored = readStorageValue(TEXT_SIZE_STORAGE_KEY);
  return stored === 'normal' || stored === 'large' || stored === 'xl'
    ? stored
    : 'normal';
}

export function App() {
  const [edition, setEdition] = useState<DailyEdition>(() => readEmbeddedEdition());
  const readStorageKey = `axionbrief-read-${edition.dateLabel}`;
  const fullLoadedForRef = useRef<string>('');
  const fullInFlightRef = useRef<string>('');
  const hiLoadedForRef = useRef<string>('');
  const hiInFlightRef = useRef<string>('');
  const intelSentinelRef = useRef<HTMLDivElement | null>(null);
  const [intelInView, setIntelInView] = useState<boolean>(
    () => typeof IntersectionObserver === 'undefined',
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [highSignalOnly, setHighSignalOnly] = useState(false);
  const [sortMode, setSortMode] = useState<'latest' | 'signal'>('latest');
  const [isTomorrowView, setIsTomorrowView] = useState(false);
  const [upcomingEventCount] = useState<number>(() => getUpcomingEvents(Date.now()).length);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoModalMounted, setInfoModalMounted] = useState(false);
  const [infoModalTab, setInfoModalTab] = useState<InfoModalTab>('about');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [newEditionAvailable, setNewEditionAvailable] = useState(false);
  const hashInitializedRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const resultsCountRef = useRef<HTMLDivElement | null>(null);
  const [lang, setLang] = useState<Language>(readLanguagePreference);
  const t = UI_COPY[lang];
  const speech = useSpeechBrief(lang);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  const [darkMode, setDarkMode] = useState<boolean>(
    () => readStorageValue('axionbrief-theme') === 'dark',
  );
  const [glassMode, setGlassMode] = useState<GlassMode>(readGlassMode);
  const [readerTextSize, setReaderTextSize] = useState<ReaderTextSize>(readReaderTextSize);
  const [threeEnabled, setThreeEnabled] = useState<boolean>(readThreePreference);

  const [savedItems, setSavedItems] = useState<NewsItem[]>(() =>
    readSavedItems(SAVED_ITEMS_STORAGE_KEY),
  );

  const savedIdSet = useMemo(
    () => new Set(savedItems.map((item) => item.id)),
    [savedItems],
  );

  const [readIds, setReadIds] = useState<string[]>(() =>
    readStoredStringArray(readStorageKey).filter((id) => !isLegacyPositionalId(id)),
  );

  // Lazily fetch full English article paragraphs (relative ./data/edition-full.json)
  // on idle or immediately when opening a brief, verifying editionId before merging.
  useEffect(() => {
    const editionId = edition.editionId ?? '';
    if (
      !editionId ||
      fullLoadedForRef.current === editionId ||
      fullInFlightRef.current === editionId
    ) {
      return;
    }

    const loadFull = () => {
      if (
        fullLoadedForRef.current === editionId ||
        fullInFlightRef.current === editionId
      ) {
        return;
      }
      fullInFlightRef.current = editionId;
      void fetchFullEnglishContents(editionId).then((result) => {
        if (fullInFlightRef.current === editionId) {
          fullInFlightRef.current = '';
        }
        if (result.status === 'stale') {
          setNewEditionAvailable(true);
          return;
        }
        if (result.status !== 'ok') return;
        const fullMap = result.data;
        fullLoadedForRef.current = editionId;
        setEdition((prev) => {
          if (prev.editionId !== editionId) return prev;
          return {
            ...prev,
            items: prev.items.map((item) =>
              Array.isArray(fullMap[item.id])
                ? { ...item, fullContent: fullMap[item.id] }
                : item,
            ),
          };
        });
        setSavedItems((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            const hasFull = Array.isArray(item.fullContent) && item.fullContent.length > 0;
            if (!hasFull && Array.isArray(fullMap[item.id])) {
              changed = true;
              return { ...item, fullContent: fullMap[item.id] };
            }
            return item;
          });
          return changed ? next : prev;
        });
      });
    };

    if (activeArticle || intelInView) {
      loadFull();
      return;
    }

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(loadFull, { timeout: 2500 });
      return () => {
        w.cancelIdleCallback?.(idleId);
      };
    }
    const timerId = window.setTimeout(loadFull, 1200);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [edition.editionId, activeArticle, intelInView]);

  // Lazily fetch Hindi translations (relative ./data/edition-hi.json) when lang === 'hi',
  // OR quietly once in the background when a saved bookmark belongs to this edition and
  // is missing `hi` (zero overhead for English-only visitors with no bookmarks).
  useEffect(() => {
    const editionId = edition.editionId ?? '';
    const hasSavedMissingHi =
      savedItems.length > 0 &&
      savedItems.some(
        (saved) => !saved.hi && edition.items.some((item) => item.id === saved.id),
      );
    if (
      (lang !== 'hi' && !hasSavedMissingHi) ||
      !editionId ||
      hiLoadedForRef.current === editionId ||
      hiInFlightRef.current === editionId
    ) {
      return;
    }

    hiInFlightRef.current = editionId;
    void fetchHindiTranslations(editionId).then((result) => {
      if (hiInFlightRef.current === editionId) {
        hiInFlightRef.current = '';
      }
      if (result.status === 'stale') {
        setNewEditionAvailable(true);
        return;
      }
      if (result.status !== 'ok') return;
      const translations = result.data;
      hiLoadedForRef.current = editionId;
      setEdition((prev) => {
        if (prev.editionId !== editionId) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            translations[item.id] ? { ...item, hi: translations[item.id] } : item,
          ),
        };
      });
      setSavedItems((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          if (!item.hi && translations[item.id]) {
            changed = true;
            return { ...item, hi: translations[item.id] };
          }
          return item;
        });
        return changed ? next : prev;
      });
    });
  }, [lang, edition.editionId, edition.items, savedItems]);

  // Load IntelligenceCenter chunk only when scrolled near the viewport.
  useEffect(() => {
    if (intelInView || typeof IntersectionObserver === 'undefined') return;
    const node = intelSentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIntelInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [intelInView]);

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
    document.documentElement.dataset.glass = glassMode;
    writeStorageValue(GLASS_STORAGE_KEY, glassMode);
  }, [glassMode]);

  useEffect(() => {
    writeStorageValue(TEXT_SIZE_STORAGE_KEY, readerTextSize);
  }, [readerTextSize]);

  useEffect(() => {
    document.documentElement.lang = lang;
    writeLanguagePreference(lang);
  }, [lang]);

  useEffect(() => {
    writeThreePreference(threeEnabled);
  }, [threeEnabled]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 900);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    writeStorageValue(SAVED_ITEMS_STORAGE_KEY, JSON.stringify(savedItems));
  }, [savedItems]);

  useEffect(() => {
    writeStorageValue(readStorageKey, JSON.stringify(readIds));
  }, [readStorageKey, readIds]);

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

  const activeArticleResolved = useMemo(() => {
    if (!activeArticle) return null;
    return edition.items.find((item) => item.id === activeArticle.id) ?? activeArticle;
  }, [activeArticle, edition.items]);

  // Pure reference timestamp derived from the edition's newest story/dateLabel
  // so freshness and Signal Score calculations stay deterministic and React-pure.
  const editionReferenceMs = useMemo(() => {
    let newest = 0;
    for (const item of edition.items) {
      if (!item.publishedAtIso) continue;
      const ms = Date.parse(item.publishedAtIso);
      if (Number.isFinite(ms) && ms > newest) newest = ms;
    }
    if (newest > 0) return newest;
    const parsedLabel = Date.parse(edition.dateLabel);
    return Number.isFinite(parsedLabel) ? parsedLabel : undefined;
  }, [edition.items, edition.dateLabel]);

  const topSignalScore = useMemo(() => {
    if (edition.items.length === 0) return undefined;
    let best = 0;
    for (const item of edition.items) {
      const score = computeSignalScore(item, editionReferenceMs).score;
      if (score > best) best = score;
    }
    return best > 0 ? best : undefined;
  }, [edition.items, editionReferenceMs]);

  const beatCounts = useMemo(() => {
    const counts: Partial<Record<CategoryId, number>> = {};
    for (const item of edition.items) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [edition.items]);

  // Prefer the highest Signal Score among today's stories; otherwise keep existing fallback.
  const leadStory = useMemo(() => {
    if (edition.items.length === 0) return undefined;
    const todayStories = edition.items.filter(
      (item) => formatRelativeAge(item.publishedAtIso, editionReferenceMs, 'en') === 'Today',
    );
    if (todayStories.length > 0) {
      return [...todayStories].sort(
        (a, b) =>
          getSignalRankInt(computeSignalScore(b, editionReferenceMs).score) -
            getSignalRankInt(computeSignalScore(a, editionReferenceMs).score) ||
          (Date.parse(b.publishedAtIso ?? '') || 0) -
            (Date.parse(a.publishedAtIso ?? '') || 0),
      )[0];
    }
    return edition.items.find((item) => item.featured) ?? edition.items[0];
  }, [edition.items, editionReferenceMs]);

  // Update document.title when #/tomorrow is active.
  useEffect(() => {
    if (isTomorrowView) {
      document.title =
        lang === 'hi' ? 'कल की झलक — AxionBrief' : 'Tomorrow — AxionBrief';
    } else {
      document.title =
        'AxionBrief — AI, Cyber, Health, Space, World & India News';
    }
  }, [isTomorrowView, lang]);

  // Shareable GitHub-Pages-safe hash routing (#/category/<id>, #/story/<id>, #/privacy, #/tomorrow).
  useEffect(() => {
    const validCategories = new Set<string>(CATEGORIES.map((c) => c.id));
    const applyHash = () => {
      const hash = window.location.hash || '';
      if (hash === '#/tomorrow') {
        setInfoModalOpen(false);
        setActiveArticle(null);
        setIsTomorrowView(true);
        return;
      }
      if (hash === '#/privacy') {
        setIsTomorrowView(false);
        setActiveArticle(null);
        setInfoModalMounted(true);
        setInfoModalTab('privacy');
        setInfoModalOpen(true);
        return;
      }
      const catMatch = hash.match(/^#\/category\/([a-z0-9-]+)$/i);
      if (catMatch && validCategories.has(catMatch[1].toLowerCase())) {
        setIsTomorrowView(false);
        setInfoModalOpen(false);
        setShowSavedOnly(false);
        setSelectedCategory(catMatch[1].toLowerCase() as CategoryId);
        return;
      }
      const storyMatch = hash.match(/^#\/story\/(.+)$/);
      if (storyMatch) {
        setInfoModalOpen(false);
        const storyId = decodeURIComponent(storyMatch[1]);
        const found =
          edition.items.find((item) => item.id === storyId) ??
          savedItems.find((item) => item.id === storyId);
        if (found) {
          setActiveArticle(found);
          setReadIds((prev) => (prev.includes(found.id) ? prev : [...prev, found.id]));
        }
        return;
      }
      if (hash === '' || hash === '#' || hash === '#/') {
        setIsTomorrowView(false);
        setActiveArticle(null);
        setInfoModalOpen(false);
      }
    };

    if (!hashInitializedRef.current) {
      hashInitializedRef.current = true;
      applyHash();
    }
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [edition.items, savedItems]);

  useEffect(() => {
    if (!hashInitializedRef.current) return;
    const desiredHash = infoModalOpen && infoModalTab === 'privacy'
      ? '#/privacy'
      : activeArticle
        ? `#/story/${encodeURIComponent(activeArticle.id)}`
        : isTomorrowView
          ? '#/tomorrow'
          : selectedCategory !== 'all'
            ? `#/category/${selectedCategory}`
            : '#/';
    const currentHash = window.location.hash || '#/';
    if (currentHash !== desiredHash) {
      const targetUrl =
        desiredHash === '#/'
          ? `${window.location.pathname}${window.location.search}`
          : `${window.location.pathname}${window.location.search}${desiredHash}`;
      window.history.replaceState(null, '', targetUrl);
    }
  }, [selectedCategory, activeArticle, infoModalOpen, infoModalTab, isTomorrowView]);

  // Avoid repeating the Lead Story inside the 6-Domain Snapshot card beside it.
  const domainSnapshots = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        category: cat,
        story:
          edition.items.find(
            (item) => item.category === cat.id && item.id !== leadStory?.id,
          ) ?? edition.items.find((item) => item.category === cat.id),
      })).filter(
        (entry): entry is { category: (typeof CATEGORIES)[number]; story: NewsItem } =>
          Boolean(entry.story),
      ),
    [edition.items, leadStory?.id],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const basePool = showSavedOnly ? savedItems : edition.items;
    const matches = basePool.filter((item) => {
      // Keep the currently open story visible while the dialog is open so focus returns cleanly.
      if (unreadOnly && readIds.includes(item.id) && activeArticle?.id !== item.id) {
        return false;
      }
      if (
        highSignalOnly &&
        computeSignalScore(item, editionReferenceMs).score < 7.0 &&
        activeArticle?.id !== item.id
      ) {
        return false;
      }
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q) ||
        item.impactLabel.toLowerCase().includes(q) ||
        item.keyTakeaways.some((tk) => tk.toLowerCase().includes(q)) ||
        Boolean(
          item.hi &&
            (item.hi.title.toLowerCase().includes(q) ||
              item.hi.summary.toLowerCase().includes(q)),
        )
      );
    });
    if (sortMode === 'signal') {
      return [...matches].sort(
        (a, b) =>
          getSignalRankInt(computeSignalScore(b, editionReferenceMs).score) -
            getSignalRankInt(computeSignalScore(a, editionReferenceMs).score) ||
          (Date.parse(b.publishedAtIso ?? '') || 0) -
            (Date.parse(a.publishedAtIso ?? '') || 0),
      );
    }
    return matches;
  }, [
    edition.items,
    editionReferenceMs,
    selectedCategory,
    searchQuery,
    showSavedOnly,
    unreadOnly,
    highSignalOnly,
    sortMode,
    savedItems,
    readIds,
    activeArticle,
  ]);

  const activeCategoryMeta =
    selectedCategory === 'all' ? null : categoryMap[selectedCategory];

  const isDefaultView =
    !isTomorrowView &&
    selectedCategory === 'all' &&
    searchQuery.trim() === '' &&
    !showSavedOnly &&
    !unreadOnly &&
    !highSignalOnly &&
    sortMode === 'latest';

  const isDigestActive = speech.mode === 'digest' && speech.isActive;

  const activeAudioCategory = useMemo(() => {
    if (!isDigestActive || !speech.isPlaying || !speech.activeId) return null;
    return edition.items.find((item) => item.id === speech.activeId)?.category ?? null;
  }, [edition.items, isDigestActive, speech.isPlaying, speech.activeId]);

  const readProgress = useMemo(() => {
    const total = edition.items.length;
    if (total === 0) return 0;
    const count = edition.items.filter((item) => readIds.includes(item.id)).length;
    return Math.min(1, count / total);
  }, [edition.items, readIds]);

  const toggleThreeEnabled = useCallback(() => {
    setThreeEnabled((prev) => !prev);
  }, []);

  const handleListenDigest = useCallback(() => {
    if (isDigestActive) {
      speech.togglePlayPause();
      return;
    }
    speech.playQueue(
      domainSnapshots.map(({ category, story }) => {
        const locCat = getLocalizedCategory(category, lang);
        const locStory = getLocalizedStory(story, lang);
        return {
          id: story.id,
          label: locCat.label,
          title: locStory.title,
          text:
            lang === 'hi'
              ? `${locCat.label}, ${story.sourceName} से। ${locStory.title}। ${locStory.summary}`
              : `${locCat.label}, from ${story.sourceName}. ${locStory.title}. ${locStory.summary}`,
          dotClass: category.dotClass,
        };
      }),
      'digest',
    );
  }, [domainSnapshots, isDigestActive, lang, speech]);

  const handleListenArticle = useCallback(
    (article: NewsItem) => {
      if (speech.mode === 'article' && speech.activeId === article.id && speech.isActive) {
        speech.togglePlayPause();
        return;
      }
      const category = getLocalizedCategory(categoryMap[article.category], lang);
      const locStory = getLocalizedStory(article, lang);
      const takeawaysScript =
        locStory.keyTakeaways.length > 0
          ? ` ${t.keyTakeaways}: ${locStory.keyTakeaways.join(' ')}`
          : '';
      const bodyText =
        locStory.fullContent && locStory.fullContent.length > 0
          ? locStory.fullContent.join(' ')
          : locStory.summary;
      speech.playQueue(
        [
          {
            id: article.id,
            label: category.label,
            title: locStory.title,
            text: `${locStory.title}. ${bodyText}${takeawaysScript}`,
            dotClass: category.dotClass,
          },
        ],
        'article',
      );
    },
    [lang, speech, t.keyTakeaways],
  );

  const handleCopyDigest = useCallback(async () => {
    const lines = [
      `AxionBrief Daily Digest — ${edition.dateLabel} (${edition.editionNumber})`,
      '',
      ...domainSnapshots.flatMap(({ category, story }) => {
        const locCat = getLocalizedCategory(category, lang);
        const locStory = getLocalizedStory(story, lang);
        const safeUrl = sanitizeExternalUrl(story.sourceUrl);
        const safeLicenseUrl = story.licenseUrl
          ? sanitizeExternalUrl(story.licenseUrl)
          : null;
        const isTranslated = lang === 'hi' && Boolean(story.hi?.title);
        const metaParts = [
          safeUrl
            ? `${t.courtesy} ${story.sourceName} (${safeUrl})`
            : `${t.courtesy} ${story.sourceName}`,
          ...(story.author ? [`${t.byAuthor} ${story.author}`] : []),
          ...(story.licenseName
            ? [
                safeLicenseUrl
                  ? `${t.licenseLabel}: ${story.licenseName} (${safeLicenseUrl})`
                  : `${t.licenseLabel}: ${story.licenseName}`,
              ]
            : []),
          ...(isTranslated ? [t.translatedFromEnglish] : []),
        ];
        return [
          `[${locCat.label}] ${locStory.title}`,
          locStory.summary,
          metaParts.join(' · '),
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
  }, [
    domainSnapshots,
    edition.dateLabel,
    edition.editionNumber,
    lang,
    t.byAuthor,
    t.courtesy,
    t.licenseLabel,
    t.translatedFromEnglish,
  ]);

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
    setIsTomorrowView(false);
    setSelectedCategory('all');
    setSearchQuery('');
    setShowSavedOnly(false);
    setUnreadOnly(false);
    setHighSignalOnly(false);
    setSortMode('latest');
  }, []);

  const filterTabs = useMemo(
    () => [
      { id: 'all' as const, label: t.allTopics, count: edition.items.length },
      ...CATEGORIES.map((cat) => ({
        id: cat.id,
        label: getLocalizedCategory(cat, lang).label,
        count: edition.items.filter((i) => i.category === cat.id).length,
        dotClass: cat.dotClass,
      })),
    ],
    [edition.items, lang, t.allTopics],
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
          dateLabel={edition.dateLabel}
          editionNumber={edition.editionNumber}
          updatedAt={edition.updatedAt}
          totalBriefs={edition.items.length}
          topSignalScore={topSignalScore}
          domainSnapshots={domainSnapshots}
          tickerPaused={tickerPaused}
          lang={lang}
          onToggleTickerPause={() => setTickerPaused((p) => !p)}
          onSelectStory={openArticle}
        />

        <SiteHeader
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          showSavedOnly={showSavedOnly}
          savedCount={savedItems.length}
          darkMode={darkMode}
          isTomorrowView={isTomorrowView}
          lang={lang}
          glassMode={glassMode}
          readerTextSize={readerTextSize}
          onSearchChange={(val) => {
            setIsTomorrowView(false);
            setSearchQuery(val);
          }}
          onSelectCategory={(cat) => {
            setIsTomorrowView(false);
            setShowSavedOnly(false);
            setSelectedCategory(cat);
          }}
          onOpenTomorrow={() => {
            setIsTomorrowView(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleSaved={() => {
            setIsTomorrowView(false);
            setShowSavedOnly((v) => !v);
          }}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onLanguageChange={setLang}
          onGlassModeChange={setGlassMode}
          onReaderTextSizeChange={setReaderTextSize}
          onResetHome={handleResetFilters}
        />

        <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          {newEditionAvailable && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-indigo-300/70 bg-indigo-50/90 px-4 py-2.5 text-xs font-semibold text-indigo-950 shadow-xs backdrop-blur-md sm:text-sm dark:border-indigo-400/35 dark:bg-indigo-950/60 dark:text-indigo-100"
            >
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                {lang === 'hi' ? 'नया संस्करण उपलब्ध है' : 'New edition available'}
              </span>
              <Button
                variant="default"
                size="sm"
                onClick={() => window.location.reload()}
              >
                {lang === 'hi' ? 'रीफ़्रेश करें' : 'Refresh'}
              </Button>
            </div>
          )}

          <motion.div
            key={isTomorrowView ? 'tomorrow-view' : 'today-view'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
          {isTomorrowView ? (
            <TomorrowView
              items={edition.items}
              categories={CATEGORIES}
              referenceMs={editionReferenceMs}
              lang={lang}
              speechSupported={speech.isSupported}
              isDigestActive={isDigestActive}
              isSpeechPlaying={speech.isPlaying}
              onBackToToday={() => {
                setIsTomorrowView(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenStory={openArticle}
              onSelectCategory={(cat) => {
                setIsTomorrowView(false);
                setShowSavedOnly(false);
                setSelectedCategory(cat);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onListenDigest={handleListenDigest}
            />
          ) : (
          <>
          <AnimatePresence initial={false}>
            {isDefaultView && leadStory && (
              <motion.div
                key="hero-band"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className="relative mb-6 overflow-hidden rounded-3xl border border-[var(--ax-border)] bg-[#eef0f8] p-4 shadow-xs sm:p-6 dark:bg-[#0b1020]"
              >
                <div className="relative z-10 [&>section]:mb-0 sm:[&>section]:mb-0">
                  <LeadStoryHero
                    leadStory={leadStory}
                    leadCategory={categoryMap[leadStory.category]}
                    domainSnapshots={domainSnapshots}
                    beatCounts={beatCounts}
                    readIds={readIds}
                    readProgress={readProgress}
                    referenceMs={editionReferenceMs}
                    threeEnabled={threeEnabled && isDefaultView}
                    onToggleThree={toggleThreeEnabled}
                    activeAudioCategory={activeAudioCategory}
                    speechSupported={speech.isSupported}
                    isDigestActive={isDigestActive}
                    isSpeechPlaying={speech.isPlaying}
                    lang={lang}
                    onOpenArticle={openArticle}
                    onListenDigest={handleListenDigest}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Tomorrow teaser directly below Hero/Snapshot */}
          {isDefaultView && (
            <a
              href="#/tomorrow"
              onClick={(e) => {
                e.preventDefault();
                setIsTomorrowView(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[var(--ax-border)] bg-white px-4 py-3 text-sm font-semibold text-stone-900 shadow-xs transition hover:border-[var(--ax-border-strong)] hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:px-5 dark:bg-[#0f1422] dark:text-slate-100 dark:hover:text-indigo-300"
            >
              <span className="inline-flex min-w-0 items-center gap-2.5">
                <CalendarClock className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span className="truncate">
                  {upcomingEventCount > 0
                    ? t.tomorrowTeaserCount(upcomingEventCount)
                    : t.tomorrowTeaserEmpty}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600 transition-transform group-hover:translate-x-0.5 dark:text-indigo-400" />
            </a>
          )}

          {/* News-first layout: place DashboardStrip below the Lead Story hero in default view */}
          <DashboardStrip
            categories={CATEGORIES}
            items={edition.items}
            readIds={readIds}
            selectedCategory={selectedCategory}
            unreadOnly={unreadOnly}
            copied={copiedDigest}
            lang={lang}
            onSelectCategory={setSelectedCategory}
            onToggleUnreadOnly={() => setUnreadOnly((v) => !v)}
            onResetRead={resetReadProgress}
            onCopyDigest={handleCopyDigest}
          />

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
                      <span className="font-mono-label text-[11px]">
                        {tab.count}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <div
                role="group"
                aria-label="Sort stories"
                className="inline-flex items-center rounded-full border border-[var(--ax-border)] bg-[var(--ax-surface)] p-0.5 text-[11px] font-semibold"
              >
                <button
                  type="button"
                  aria-pressed={sortMode === 'latest'}
                  onClick={() => setSortMode('latest')}
                  className={cn(
                    'cursor-pointer rounded-full px-2.5 py-1 transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                    sortMode === 'latest'
                      ? 'bg-indigo-600 text-white'
                      : 'text-stone-700 hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
                  )}
                >
                  {t.sortLatest}
                </button>
                <button
                  type="button"
                  aria-pressed={sortMode === 'signal'}
                  onClick={() => setSortMode('signal')}
                  className={cn(
                    'cursor-pointer rounded-full px-2.5 py-1 transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                    sortMode === 'signal'
                      ? 'bg-indigo-600 text-white'
                      : 'text-stone-700 hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
                  )}
                >
                  {t.sortHighestSignal}
                </button>
              </div>

              <button
                type="button"
                aria-pressed={highSignalOnly}
                onClick={() => setHighSignalOnly((v) => !v)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                  highSignalOnly
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-[var(--ax-border)] bg-[var(--ax-surface)] text-stone-700 hover:border-[var(--ax-border-strong)] dark:text-slate-300',
                )}
              >
                <Sparkles className="h-3 w-3" />
                {t.highSignalOnly}
              </button>

              <div
                ref={resultsCountRef}
                tabIndex={-1}
                className="font-mono-label shrink-0 text-[11px] text-stone-600 focus-visible:outline-none dark:text-slate-400"
              >
                <span className="font-semibold text-stone-900 dark:text-slate-100">
                  {filteredItems.length}
                </span>{' '}
                {filteredItems.length === 1 ? t.story : t.stories}
                {showSavedOnly ? ` · ${t.savedTag}` : ''}
                {unreadOnly ? ` · ${t.unreadTag}` : ''}
              </div>
            </div>
          </section>

          {/* Category Spotlight Header */}
          {activeCategoryMeta && (
            <section aria-label={getLocalizedCategory(activeCategoryMeta, lang).label}>
              <Card className="group relative mb-6 overflow-hidden border-[var(--ax-border)] shadow-xs">
                <div
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]',
                    activeCategoryMeta.borderAccentClass,
                  )}
                />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCategoryMeta.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 pt-[19px] sm:p-5 sm:pt-[23px]"
                  >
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
                          {getLocalizedCategory(activeCategoryMeta, lang).label}
                        </h2>
                        <p className="text-xs text-stone-600 sm:text-sm dark:text-slate-400">
                          {getLocalizedCategory(activeCategoryMeta, lang).tagline}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedCategory('all')}
                    >
                      {t.backToAllTopics}
                    </Button>
                  </motion.div>
                </AnimatePresence>
              </Card>
            </section>
          )}

          {/* Story Grid */}
          {filteredItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
            >
              <Card className="border-dashed border-stone-300 p-10 text-center shadow-none sm:p-12 dark:border-slate-700">
                <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] text-stone-500 dark:text-slate-400">
                  <SearchX className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-editorial text-lg font-bold text-stone-900 dark:text-slate-100">
                  {unreadOnly ? t.caughtUpTitle : t.noMatchesTitle}
                </p>
                <p className="mt-1 text-sm text-stone-600 dark:text-slate-400">
                  {unreadOnly ? t.caughtUpBody : t.noMatchesBody}
                </p>
                <Button variant="default" className="mt-4" onClick={handleResetFilters}>
                  {t.resetFilters}
                </Button>
              </Card>
            </motion.div>
          ) : isDefaultView ? (
            <div className="space-y-12">
              {CATEGORIES.map((cat) => {
                const catItems = filteredItems.filter((item) => item.category === cat.id);
                if (catItems.length === 0) return null;

                return (
                  <section key={cat.id} aria-labelledby={`beat-heading-${cat.id}`}>
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--ax-border)] pb-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={cn('h-2.5 w-2.5 shrink-0 rounded-full', cat.dotClass)}
                          />
                          <h2
                            id={`beat-heading-${cat.id}`}
                            className="font-editorial text-xl font-bold tracking-tight text-stone-950 sm:text-2xl dark:text-white"
                          >
                            {getLocalizedCategory(cat, lang).label}
                          </h2>
                        </div>
                        <p className="mt-1 pl-5 text-xs text-stone-600 sm:text-sm dark:text-slate-400">
                          {getLocalizedCategory(cat, lang).tagline}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 pl-5 sm:pl-0">
                        <span className="font-mono-label text-[11px] text-stone-600 dark:text-slate-400">
                          {catItems.length}{' '}
                          {catItems.length === 1 ? t.brief : t.briefsLower}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="cursor-pointer rounded-md text-xs font-semibold text-indigo-700 transition hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-indigo-400"
                        >
                          {t.focusBeat}
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {catItems.map((item, idx) => (
                        <StoryCard
                          key={item.id}
                          item={item}
                          category={categoryMap[item.category]}
                          index={idx}
                          isSaved={savedIdSet.has(item.id)}
                          isRead={readIds.includes(item.id)}
                          isFeatured={Boolean(leadStory && item.id === leadStory.id)}
                          referenceMs={editionReferenceMs}
                          lang={lang}
                          onOpen={openArticle}
                          onToggleSave={toggleSave}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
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
                    referenceMs={editionReferenceMs}
                    lang={lang}
                    onOpen={openArticle}
                    onToggleSave={toggleSave}
                  />
                ))}
              </AnimatePresence>
            </motion.section>
          )}

          <div ref={intelSentinelRef} className="mt-14">
            {intelInView ? (
              <ErrorBoundary
                fallback={
                  <section
                    role="alert"
                    className="ax-glass-panel rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)] p-6 text-center text-sm text-stone-700 dark:text-slate-300"
                  >
                    {lang === 'hi'
                      ? 'इंटेलिजेंस सेंटर अभी लोड नहीं हो सका। मुख्य समाचार पठन सामान्य रूप से उपलब्ध है।'
                      : 'Intelligence Center could not load right now. All daily briefs remain available.'}
                  </section>
                }
              >
                <Suspense
                  fallback={
                    <div
                      aria-hidden="true"
                      className="ax-glass-panel h-44 rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)]"
                    />
                  }
                >
                  <LazyIntelligenceCenter
                    items={edition.items}
                    savedItems={savedItems}
                    categories={CATEGORIES}
                    lang={lang}
                    editionMeta={{
                      dateLabel: edition.dateLabel,
                      editionNumber: edition.editionNumber,
                    }}
                    referenceMs={editionReferenceMs}
                    onOpenArticle={openArticle}
                  />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <div
                aria-hidden="true"
                className="ax-glass-panel h-44 rounded-3xl border border-[var(--ax-border)] bg-[var(--ax-surface)]"
              />
            )}
          </div>

          <AudioBriefCta
            speechSupported={speech.isSupported}
            isDigestActive={isDigestActive}
            isSpeechPlaying={speech.isPlaying}
            copied={copiedDigest}
            lang={lang}
            onListenDigest={handleListenDigest}
            onCopyDigest={handleCopyDigest}
          />

          <PrivacyTrustStrip lang={lang} />
          </>
          )}
          </motion.div>
        </main>

        <SiteFooter
          categories={CATEGORIES}
          editionLine={`${formatLocalizedEdition(edition.editionNumber, lang)} · ${formatLocalizedUpdatedAt(edition.updatedAt, lang)}`}
          extraBottomPadding={speech.isActive}
          lang={lang}
          onSelectCategory={(cat) => {
            setIsTomorrowView(false);
            setSelectedCategory(cat);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenInfo={openInfoModal}
          onOpenTomorrow={() => {
            setIsTomorrowView(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {infoModalMounted && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <LazyInfoModal
                open={infoModalOpen}
                activeTab={infoModalTab}
                lang={lang}
                onTabChange={setInfoModalTab}
                onOpenChange={setInfoModalOpen}
                onCloseAutoFocus={restoreDialogFocus}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        <QuickBriefDialog
          article={activeArticleResolved}
          category={
            activeArticleResolved ? categoryMap[activeArticleResolved.category] : null
          }
          isSaved={
            activeArticleResolved ? savedIdSet.has(activeArticleResolved.id) : false
          }
          speechSupported={speech.isSupported}
          isThisArticleActive={isThisArticleActive}
          isSpeechPlaying={speech.isPlaying}
          readerTextSize={readerTextSize}
          referenceMs={editionReferenceMs}
          lang={lang}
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
          voices={speech.voices}
          selectedVoiceURI={speech.selectedVoiceURI}
          lang={lang}
          onSelectVoice={speech.selectVoice}
          onCycleRate={speech.cycleRate}
          onTogglePlayPause={speech.togglePlayPause}
          onStop={speech.stop}
        />

        <AnimatePresence>
          {showBackToTop && (
            <motion.button
              key="back-to-top"
              type="button"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: prefersReducedMotion ? 'auto' : 'smooth',
                })
              }
              aria-label={t.backToTop}
              className={cn(
                'fixed right-6 z-30 hidden cursor-pointer items-center gap-1.5 rounded-full border border-[var(--ax-border)] bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 shadow-[0_10px_28px_-10px_rgba(15,23,42,0.3)] transition hover:border-[var(--ax-border-strong)] hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none md:inline-flex dark:bg-[#0f1422] dark:text-slate-100 dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.75)] dark:hover:text-indigo-300',
                speech.isActive ? 'md:bottom-[92px]' : 'md:bottom-6',
              )}
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{t.backToTop}</span>
            </motion.button>
          )}
        </AnimatePresence>

        <MobileBottomNav
          isAllActive={selectedCategory === 'all' && !showSavedOnly && !unreadOnly}
          showSavedOnly={showSavedOnly}
          savedCount={savedItems.length}
          speechSupported={speech.isSupported}
          isDigestActive={isDigestActive}
          isSpeechPlaying={speech.isPlaying}
          darkMode={darkMode}
          lang={lang}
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
