import { Check, Copy, EyeOff, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryId, CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import { UI_COPY, getLocalizedCategory, type Language } from '@/i18n';
import { CategoryIcon } from '@/components/Icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DashboardStripProps {
  categories: CategoryMeta[];
  items: NewsItem[];
  readIds: string[];
  selectedCategory: CategoryId | 'all';
  unreadOnly: boolean;
  copied: boolean;
  lang: Language;
  onSelectCategory: (category: CategoryId | 'all') => void;
  onToggleUnreadOnly: () => void;
  onResetRead: () => void;
  onCopyDigest: () => void;
}

export function DashboardStrip({
  categories,
  items,
  readIds,
  selectedCategory,
  unreadOnly,
  copied,
  lang,
  onSelectCategory,
  onToggleUnreadOnly,
  onResetRead,
  onCopyDigest,
}: DashboardStripProps) {
  const t = UI_COPY[lang];
  const totalCount = items.length;
  const readCount = items.filter((item) => readIds.includes(item.id)).length;
  const progressRatio = totalCount > 0 ? Math.min(readCount / totalCount, 1) : 0;

  return (
    <Card className="mb-6 p-4 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-3.5">
        {/* Row 1: Reading Progress & Quick Actions */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-mono-label whitespace-nowrap text-[11px] font-semibold tracking-wider text-stone-600 uppercase dark:text-slate-400">
                {t.dailyProgress}
              </span>
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-mono-label whitespace-nowrap text-sm font-bold text-zinc-950 dark:text-white">
                  {readCount} / {totalCount}
                </span>
                <span className="whitespace-nowrap text-xs text-stone-600 dark:text-slate-400">
                  {t.readToday}
                </span>
                {readCount > 0 && (
                  <button
                    type="button"
                    onClick={onResetRead}
                    aria-label={t.resetProgress}
                    title={t.resetProgress}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t.reset}</span>
                  </button>
                )}
              </div>
            </div>

            <div
              role="progressbar"
              aria-label={t.dailyProgress}
              aria-valuenow={readCount}
              aria-valuemin={0}
              aria-valuemax={totalCount}
              className="h-1.5 w-full min-w-[100px] flex-1 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800"
            >
              <motion.div
                initial={false}
                animate={{ scaleX: progressRatio }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 shadow-[0_0_12px_rgba(99,102,241,0.45)]"
              />
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant={unreadOnly ? 'dark' : 'outline'}
              size="sm"
              aria-pressed={unreadOnly}
              onClick={onToggleUnreadOnly}
              className="flex-1 whitespace-nowrap sm:flex-none"
            >
              <EyeOff className="h-3.5 w-3.5" />
              {t.unreadOnly}
            </Button>

            <Button
              variant={copied ? 'subtle' : 'outline'}
              size="sm"
              onClick={onCopyDigest}
              className="flex-1 whitespace-nowrap sm:flex-none"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {t.copyDailyDigest}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Row 2: Full-Width 6 Beat Tiles */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => {
            const catItems = items.filter((item) => item.category === cat.id);
            const catRead = catItems.filter((item) => readIds.includes(item.id)).length;
            const isComplete = catItems.length > 0 && catRead === catItems.length;
            const isSelected = selectedCategory === cat.id;
            const localizedCat = getLocalizedCategory(cat, lang);

            return (
              <motion.button
                key={cat.id}
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ y: 1, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                aria-pressed={isSelected}
                onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                className={cn(
                  'group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                  'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_3px_rgba(15,23,42,0.05)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/90 ring-1 ring-indigo-500/35 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : 'border-[var(--ax-border)] bg-[var(--ax-surface-muted)]/80 hover:border-[var(--ax-border-strong)] hover:bg-[var(--ax-surface)]',
                )}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-stone-700 dark:text-slate-200">
                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', cat.dotClass)} />
                    <span>{localizedCat.shortLabel}</span>
                  </span>
                  <span
                    className={cn(
                      'font-mono-label text-[11px] font-semibold',
                      isComplete
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-stone-600 dark:text-slate-400',
                    )}
                  >
                    {catRead}/{catItems.length}
                  </span>
                </div>
                <CategoryIcon
                  category={cat.id}
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform group-hover:scale-110',
                    isSelected
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-500 dark:text-zinc-400',
                  )}
                />
              </motion.button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
