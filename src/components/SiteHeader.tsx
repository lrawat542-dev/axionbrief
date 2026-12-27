import { useEffect, useRef, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { CATEGORIES, type CategoryId } from '@/data/dailyBriefing';
import { UI_COPY, getLocalizedCategory, type Language } from '@/i18n';
import {
  AxionLogo,
  BookmarkIcon,
  CloseIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from '@/components/Icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, type GlassMode, type ReaderTextSize } from '@/lib/utils';

interface SiteHeaderProps {
  searchQuery: string;
  selectedCategory: CategoryId | 'all';
  showSavedOnly: boolean;
  savedCount: number;
  darkMode: boolean;
  isTomorrowView?: boolean;
  lang: Language;
  glassMode: GlassMode;
  readerTextSize: ReaderTextSize;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: CategoryId | 'all') => void;
  onOpenTomorrow?: () => void;
  onToggleSaved: () => void;
  onToggleTheme: () => void;
  onLanguageChange: (lang: Language) => void;
  onGlassModeChange: (mode: GlassMode) => void;
  onReaderTextSizeChange: (size: ReaderTextSize) => void;
  onResetHome: () => void;
}

export function SiteHeader({
  searchQuery,
  selectedCategory,
  showSavedOnly,
  savedCount,
  darkMode,
  isTomorrowView = false,
  lang,
  glassMode,
  readerTextSize,
  onSearchChange,
  onSelectCategory,
  onOpenTomorrow,
  onToggleSaved,
  onToggleTheme,
  onLanguageChange,
  onGlassModeChange,
  onReaderTextSizeChange,
  onResetHome,
}: SiteHeaderProps) {
  const t = UI_COPY[lang];
  const glassOptions: { value: GlassMode; label: string }[] = [
    { value: 'clear', label: t.clear },
    { value: 'frosted', label: t.frosted },
    { value: 'solid', label: t.solid },
  ];
  const textSizeOptions: { value: ReaderTextSize; label: string }[] = [
    { value: 'normal', label: t.normal },
    { value: 'large', label: t.large },
    { value: 'xl', label: t.xl },
  ];
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 640px)').matches
      : true,
  );
  const headerRef = useRef<HTMLElement | null>(null);
  const mobileAaRef = useRef<HTMLButtonElement | null>(null);
  const desktopAaRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const handleChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!appearanceOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && headerRef.current && !headerRef.current.contains(target)) {
        setAppearanceOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAppearanceOpen(false);
        const desktopBtn = desktopAaRef.current;
        if (desktopBtn && desktopBtn.offsetParent !== null) {
          desktopBtn.focus();
        } else {
          mobileAaRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [appearanceOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b border-[var(--ax-border)] bg-white shadow-[0_1px_0_var(--ax-border),0_8px_24px_-16px_rgba(15,23,42,0.16)] dark:bg-[#070a12] dark:shadow-[0_1px_0_rgba(255,255,255,0.08),0_10px_28px_-16px_rgba(0,0,0,0.75)]"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Masthead Brand */}
        <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onResetHome}
              aria-label="AxionBrief home"
              className="shrink-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none"
            >
              <AxionLogo className="h-9 w-9 shadow-xs sm:h-10 sm:w-10" />
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={onResetHome}
                className="font-editorial block cursor-pointer text-left text-xl font-bold leading-none tracking-[-0.02em] text-stone-950 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:text-2xl dark:text-white"
              >
                AxionBrief
              </button>
              <nav
                aria-label="News beats"
                className="mt-1 hidden items-center gap-x-1.5 whitespace-nowrap sm:flex"
              >
                {CATEGORIES.map((cat, idx) => {
                  const isActive = selectedCategory === cat.id;
                  const localizedCat = getLocalizedCategory(cat, lang);
                  return (
                    <span key={cat.id} className="inline-flex items-center gap-1.5">
                      {idx > 0 && (
                        <span
                          aria-hidden="true"
                          className="text-[10px] text-stone-400 dark:text-zinc-600"
                        >
                          ·
                        </span>
                      )}
                      <button
                        type="button"
                        aria-pressed={isActive && !isTomorrowView}
                        onClick={() => onSelectCategory(isActive ? 'all' : cat.id)}
                        className={cn(
                          'font-mono-label cursor-pointer rounded-sm text-[10px] tracking-[0.08em] uppercase transition-colors hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:hover:text-indigo-400',
                          isActive && !isTomorrowView
                            ? 'font-semibold text-indigo-700 dark:text-indigo-400'
                            : 'text-stone-600 dark:text-slate-400',
                        )}
                      >
                        {localizedCat.shortLabel}
                      </button>
                    </span>
                  );
                })}
                {onOpenTomorrow && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="text-[10px] text-stone-400 dark:text-zinc-600"
                    >
                      ·
                    </span>
                    <a
                      href="#/tomorrow"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenTomorrow();
                      }}
                      aria-current={isTomorrowView ? 'page' : undefined}
                      className={cn(
                        'font-mono-label cursor-pointer rounded-sm text-[10px] tracking-[0.08em] uppercase transition-colors hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:hover:text-indigo-400',
                        isTomorrowView
                          ? 'font-semibold text-indigo-700 dark:text-indigo-400'
                          : 'text-stone-600 dark:text-slate-400',
                      )}
                    >
                      {t.tomorrow}
                    </a>
                  </span>
                )}
              </nav>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex min-h-9 shrink-0 items-center rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-1"
            >
              {(['en', 'hi'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-pressed={lang === code}
                  onClick={() => onLanguageChange(code)}
                  className={cn(
                    'inline-flex min-h-[28px] cursor-pointer items-center justify-center rounded-lg px-2.5 py-1 text-[12px] font-bold leading-[1.35] transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                    lang === code
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-stone-700 hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
                  )}
                >
                  {code === 'en' ? 'EN' : 'हिं'}
                </button>
              ))}
            </div>
            <Button
              ref={mobileAaRef}
              variant={appearanceOpen ? 'subtle' : 'outline'}
              size="icon"
              onClick={() => setAppearanceOpen((v) => !v)}
              aria-label={t.appearanceSettings}
              aria-expanded={appearanceOpen}
              aria-haspopup="dialog"
              className="font-editorial text-[13px] font-bold tracking-tight"
            >
              Aa
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              aria-label={t.toggleTheme}
              aria-pressed={darkMode}
            >
              {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Search & Controls */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:max-w-md lg:max-w-lg sm:gap-2.5">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-500 dark:text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label={t.searchAriaLabel}
              placeholder={isDesktop ? t.searchPlaceholder : t.searchPlaceholderShort}
              className="rounded-xl border-[var(--ax-border)] bg-[var(--ax-surface-muted)] pr-8 pl-10 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] focus-visible:bg-[var(--ax-surface)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.clearSearch}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-600 hover:text-stone-900 focus-visible:outline-none dark:text-slate-400 dark:hover:text-slate-200"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {onOpenTomorrow && (
            <a
              href="#/tomorrow"
              onClick={(e) => {
                e.preventDefault();
                onOpenTomorrow();
              }}
              aria-current={isTomorrowView ? 'page' : undefined}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:hidden',
                isTomorrowView
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-[var(--ax-border)] bg-[var(--ax-surface-muted)] text-stone-800 hover:border-[var(--ax-border-strong)] dark:text-slate-200',
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>{t.tomorrow}</span>
            </a>
          )}

          <Button
            variant={showSavedOnly ? 'dark' : 'outline'}
            aria-pressed={showSavedOnly}
            onClick={onToggleSaved}
            className="hidden shrink-0 px-3 font-medium md:inline-flex"
            title={t.saved}
          >
            <BookmarkIcon filled={showSavedOnly} className="h-4 w-4" />
            <span>{t.saved}</span>
            {savedCount > 0 && (
              <span
                className={cn(
                  'font-mono-label ml-0.5 rounded-full px-1.5 py-0.5 text-[11px]',
                  showSavedOnly
                    ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-950'
                    : 'bg-stone-200/90 text-stone-800 dark:bg-slate-800 dark:text-slate-100',
                )}
              >
                {savedCount}
              </span>
            )}
          </Button>

          <div
            role="group"
            aria-label="Language"
            className="hidden min-h-9 shrink-0 items-center rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-1 sm:inline-flex"
          >
            {(['en', 'hi'] as const).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={lang === code}
                onClick={() => onLanguageChange(code)}
                className={cn(
                  'inline-flex min-h-[28px] cursor-pointer items-center justify-center rounded-lg px-2.5 py-1 text-[12px] font-bold leading-[1.35] transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                  lang === code
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-stone-700 hover:text-stone-950 dark:text-slate-300 dark:hover:text-white',
                )}
              >
                {code === 'en' ? 'EN' : 'हिं'}
              </button>
            ))}
          </div>

          <Button
            ref={desktopAaRef}
            variant={appearanceOpen ? 'subtle' : 'outline'}
            size="icon"
            onClick={() => setAppearanceOpen((v) => !v)}
            aria-label={t.appearanceSettings}
            aria-expanded={appearanceOpen}
            aria-haspopup="dialog"
            className="hidden shrink-0 font-editorial text-[13px] font-bold tracking-tight sm:inline-flex"
          >
            Aa
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={t.toggleTheme}
            aria-pressed={darkMode}
            className="hidden shrink-0 sm:inline-flex"
          >
            {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {appearanceOpen && (
        <div className="pointer-events-none absolute top-full inset-x-0 z-40 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-end pt-2">
            <div
              role="dialog"
              aria-label={t.appearanceSettings}
              className="w-64 space-y-3.5 rounded-2xl border border-[var(--ax-border)] bg-white p-3.5 text-zinc-950 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.28)] pointer-events-auto dark:bg-[#0f1422] dark:text-zinc-100 dark:shadow-[0_24px_48px_-14px_rgba(0,0,0,0.85)]"
            >
              <div>
                <div className="font-mono-label mb-1.5 text-[10px] font-semibold tracking-[0.12em] text-stone-600 uppercase dark:text-slate-400">
                  {t.glass}
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-1">
                  {glassOptions.map((opt) => {
                    const isActive = glassMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onGlassModeChange(opt.value)}
                        className={cn(
                          'cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                          isActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-stone-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/10',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-mono-label mb-1.5 text-[10px] font-semibold tracking-[0.12em] text-stone-600 uppercase dark:text-slate-400">
                  {t.readerText}
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-1">
                  {textSizeOptions.map((opt) => {
                    const isActive = readerTextSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onReaderTextSizeChange(opt.value)}
                        className={cn(
                          'cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
                          isActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-stone-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/10',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
