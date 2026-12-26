import { LayoutGrid } from 'lucide-react';
import { UI_COPY, type Language } from '@/i18n';
import {
  BookmarkIcon,
  HeadphonesIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  SunIcon,
} from '@/components/Icons';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  isAllActive: boolean;
  showSavedOnly: boolean;
  savedCount: number;
  speechSupported: boolean;
  isDigestActive: boolean;
  isSpeechPlaying: boolean;
  darkMode: boolean;
  lang: Language;
  onSelectAll: () => void;
  onToggleSaved: () => void;
  onListenDigest: () => void;
  onToggleTheme: () => void;
}

export function MobileBottomNav({
  isAllActive,
  showSavedOnly,
  savedCount,
  speechSupported,
  isDigestActive,
  isSpeechPlaying,
  darkMode,
  lang,
  onSelectAll,
  onToggleSaved,
  onListenDigest,
  onToggleTheme,
}: MobileBottomNavProps) {
  const t = UI_COPY[lang];
  return (
    <nav
      aria-label="Mobile navigation"
      className="ax-glass-panel fixed inset-x-0 bottom-0 z-30 border-t border-[var(--ax-border)] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_-8px_24px_-12px_rgba(15,23,42,0.16)] md:hidden dark:bg-[#0b1120]/95 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.10),0_-10px_28px_-12px_rgba(0,0,0,0.65)]"
    >
      <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
        <button
          type="button"
          onClick={onSelectAll}
          aria-pressed={isAllActive}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
            isAllActive
              ? 'bg-stone-100 text-stone-950 dark:bg-slate-800 dark:text-white'
              : 'text-stone-600 dark:text-slate-400',
          )}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>{t.navAll}</span>
        </button>

        <button
          type="button"
          aria-pressed={showSavedOnly}
          onClick={onToggleSaved}
          className={cn(
            'relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none',
            showSavedOnly
              ? 'bg-stone-100 text-stone-950 dark:bg-slate-800 dark:text-white'
              : 'text-stone-600 dark:text-slate-400',
          )}
        >
          <div className="relative">
            <BookmarkIcon filled={showSavedOnly} className="h-4 w-4" />
            {savedCount > 0 && (
              <span className="font-mono-label absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white">
                {savedCount}
              </span>
            )}
          </div>
          <span>{t.saved}</span>
        </button>

        <button
          type="button"
          aria-pressed={isDigestActive && isSpeechPlaying}
          onClick={onListenDigest}
          disabled={!speechSupported}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40',
            isDigestActive
              ? 'bg-stone-950 text-white dark:bg-indigo-600'
              : 'text-stone-600 dark:text-slate-400',
          )}
        >
          {isDigestActive ? (
            isSpeechPlaying ? (
              <PauseIcon className="h-4 w-4" />
            ) : (
              <PlayIcon className="h-4 w-4" />
            )
          ) : (
            <HeadphonesIcon className="h-4 w-4" />
          )}
          <span>{isDigestActive && isSpeechPlaying ? t.pause : t.listen}</span>
        </button>

        <button
          type="button"
          aria-pressed={darkMode}
          onClick={onToggleTheme}
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold text-stone-600 transition focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-slate-400"
        >
          {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          <span>{darkMode ? t.navLight : t.navDark}</span>
        </button>
      </div>
    </nav>
  );
}
