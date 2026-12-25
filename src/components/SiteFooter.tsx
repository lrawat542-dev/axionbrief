import { Mail, Scale, User } from 'lucide-react';
import type { CategoryId, CategoryMeta } from '@/data/dailyBriefing';
import type { InfoModalTab } from '@/components/InfoModal';
import { AxionLogo } from '@/components/Icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SiteFooterProps {
  categories: CategoryMeta[];
  extraBottomPadding: boolean;
  onSelectCategory: (category: CategoryId) => void;
  onOpenInfo: (tab: InfoModalTab) => void;
}

export function SiteFooter({
  categories,
  extraBottomPadding,
  onSelectCategory,
  onOpenInfo,
}: SiteFooterProps) {
  return (
    <footer
      className={cn(
        'mt-16 border-t border-[var(--ax-border)] bg-[var(--ax-surface)]',
        extraBottomPadding ? 'pb-40 md:pb-24' : 'pb-24 md:pb-10',
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-9 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <AxionLogo className="h-8 w-8 shrink-0" />
            <div className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
              <span className="font-editorial text-sm font-bold text-stone-950 dark:text-white">
                AxionBrief
              </span>{' '}
              — Daily briefing on AI, Cyber Security, Health &amp; Fitness, Space, and World News.
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant="outline"
                size="sm"
                onClick={() => onSelectCategory(cat.id)}
                className="h-7 rounded-lg px-2.5 text-xs font-medium"
              >
                {cat.shortLabel}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--ax-border)] pt-5 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              <span
                aria-hidden="true"
                className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none"
              />
              <span className="font-mono-label tracking-tight">
                15 Direct Sources · 30m Auto-Sync · 100% Static
              </span>
            </div>
            <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              © 2026 AxionBrief · Lokesh Rawat
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenInfo('about')}
              className="h-8 rounded-lg px-2.5 text-xs font-semibold"
            >
              <User className="h-3.5 w-3.5" />
              About Me
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenInfo('copyright')}
              className="h-8 rounded-lg px-2.5 text-xs font-semibold"
            >
              <Scale className="h-3.5 w-3.5" />
              Copyright
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenInfo('contact')}
              className="h-8 rounded-lg px-2.5 text-xs font-semibold"
            >
              <Mail className="h-3.5 w-3.5" />
              Contact Us
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
