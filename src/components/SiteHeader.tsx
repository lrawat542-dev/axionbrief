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
import { cn } from '@/lib/utils';

interface SiteHeaderProps {
  searchQuery: string;
  showSavedOnly: boolean;
  savedCount: number;
  darkMode: boolean;
  onSearchChange: (value: string) => void;
  onToggleSaved: () => void;
  onToggleTheme: () => void;
  onResetHome: () => void;
}

export function SiteHeader({
  searchQuery,
  showSavedOnly,
  savedCount,
  darkMode,
  onSearchChange,
  onToggleSaved,
  onToggleTheme,
  onResetHome,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ax-border)] bg-white/85 backdrop-blur-md dark:bg-[#09090b]/85">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Masthead Brand */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetHome}
            className="flex cursor-pointer items-center gap-2.5 text-left focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:gap-3"
          >
            <AxionLogo className="h-9 w-9 shrink-0 shadow-xs sm:h-10 sm:w-10" />
            <div>
              <div className="font-editorial text-xl font-bold leading-none tracking-[-0.02em] text-stone-950 sm:text-2xl dark:text-white">
                AxionBrief
              </div>
              <div className="font-mono-label mt-1 text-[10px] tracking-[0.08em] text-stone-600 uppercase dark:text-slate-400">
                AI · Cyber · Health · Space · World
              </div>
            </div>
          </button>

          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            aria-pressed={darkMode}
            className="sm:hidden"
          >
            {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </Button>
        </div>

        {/* Search & Controls */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:max-w-md sm:gap-2.5">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-500 dark:text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search headlines"
              placeholder="Search headlines, CVEs, missions..."
              className="border-[var(--ax-border)] bg-[var(--ax-surface-muted)] pr-8 pl-10 focus-visible:bg-[var(--ax-surface)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-600 hover:text-stone-900 focus-visible:outline-none dark:text-slate-400 dark:hover:text-slate-200"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Button
            variant={showSavedOnly ? 'dark' : 'outline'}
            aria-pressed={showSavedOnly}
            onClick={onToggleSaved}
            className="hidden px-3 font-medium md:inline-flex"
            title="Saved articles"
          >
            <BookmarkIcon filled={showSavedOnly} className="h-4 w-4" />
            <span>Saved</span>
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

          <Button
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            aria-pressed={darkMode}
            className="hidden sm:inline-flex"
          >
            {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
