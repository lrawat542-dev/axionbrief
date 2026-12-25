import { CATEGORIES, type CategoryId } from '@/data/dailyBriefing';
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
  selectedCategory: CategoryId | 'all';
  showSavedOnly: boolean;
  savedCount: number;
  darkMode: boolean;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: CategoryId | 'all') => void;
  onToggleSaved: () => void;
  onToggleTheme: () => void;
  onResetHome: () => void;
}

export function SiteHeader({
  searchQuery,
  selectedCategory,
  showSavedOnly,
  savedCount,
  darkMode,
  onSearchChange,
  onSelectCategory,
  onToggleSaved,
  onToggleTheme,
  onResetHome,
}: SiteHeaderProps) {
  return (
    <header className="ax-glass-panel sticky top-0 z-30 border-b border-[var(--ax-border)] bg-white/75 shadow-[0_1px_0_var(--ax-border),0_8px_24px_-16px_rgba(15,23,42,0.14)] dark:bg-[#07070a]/75">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Masthead Brand */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onResetHome}
              aria-label="AxionBrief home"
              className="shrink-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none"
            >
              <AxionLogo className="h-9 w-9 shadow-xs sm:h-10 sm:w-10" />
            </button>
            <div>
              <button
                type="button"
                onClick={onResetHome}
                className="font-editorial block cursor-pointer text-left text-xl font-bold leading-none tracking-[-0.02em] text-stone-950 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:text-2xl dark:text-white"
              >
                AxionBrief
              </button>
              <nav
                aria-label="News beats"
                className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
              >
                {CATEGORIES.map((cat, idx) => {
                  const isActive = selectedCategory === cat.id;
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
                        aria-pressed={isActive}
                        onClick={() => onSelectCategory(isActive ? 'all' : cat.id)}
                        className={cn(
                          'font-mono-label cursor-pointer rounded-sm text-[10px] tracking-[0.08em] uppercase transition-colors hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:hover:text-indigo-400',
                          isActive
                            ? 'font-semibold text-indigo-700 dark:text-indigo-400'
                            : 'text-stone-600 dark:text-slate-400',
                        )}
                      >
                        {cat.shortLabel}
                      </button>
                    </span>
                  );
                })}
              </nav>
            </div>
          </div>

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
              className="rounded-xl border-[var(--ax-border)] bg-[var(--ax-surface-muted)] pr-8 pl-10 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] focus-visible:bg-[var(--ax-surface)]"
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
