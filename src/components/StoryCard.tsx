import { Check, Pin } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import { BeatGraphic } from '@/components/BeatGraphic';
import { BookmarkIcon, CategoryIcon } from '@/components/Icons';
import { TiltCard } from '@/components/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StoryCardProps {
  item: NewsItem;
  category: CategoryMeta;
  index: number;
  isSaved: boolean;
  isRead: boolean;
  onOpen: (story: NewsItem) => void;
  onToggleSave: (story: NewsItem) => void;
}

export function StoryCard({
  item,
  category,
  index,
  isSaved,
  isRead,
  onOpen,
  onToggleSave,
}: StoryCardProps) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 12, scale: 0.99 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        opacity: { duration: 0.24, delay: Math.min(index * 0.025, 0.18) },
        y: { duration: 0.24, delay: Math.min(index * 0.025, 0.18), ease: 'easeOut' },
        layout: { type: 'spring', stiffness: 320, damping: 32 },
      }}
      className="h-full"
    >
      <TiltCard maxTilt={6} accentColor={item.category}>
        <Card
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('button, a')) return;
            onOpen(item);
          }}
          className={cn(
            'group relative flex h-full cursor-pointer flex-col overflow-hidden transition-[border-color,box-shadow] hover:border-[var(--ax-border-strong)] hover:shadow-md',
            isRead && 'opacity-[0.92]',
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]',
              category.borderAccentClass,
            )}
          />

          <BeatGraphic
            category={item.category}
            variant="card"
            seed={index}
            badgeText={String((index % 3) + 1).padStart(2, '0')}
          />

          <div className="flex flex-1 flex-col justify-between p-5 pt-4">
          <div>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="category"
                  className={cn('px-2 py-0.5 text-[11px]', category.badgeClass)}
                >
                  <CategoryIcon category={item.category} className="h-3 w-3" />
                  {category.shortLabel}
                </Badge>
                {isRead && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    title="Opened today"
                  >
                    <Check className="h-2.5 w-2.5" />
                    Read
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {item.weightage === 'high' && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-md border border-amber-200/90 bg-amber-50/90 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                    title="High-impact story pinned for 24 hours"
                  >
                    <Pin className="h-2.5 w-2.5" />
                    24h Pin
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-pressed={isSaved}
                  onClick={() => onToggleSave(item)}
                  aria-label={isSaved ? 'Remove bookmark' : 'Save article'}
                  className={cn(
                    isSaved
                      ? 'text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-500/10'
                      : 'text-stone-600 dark:text-slate-400',
                  )}
                >
                  <BookmarkIcon filled={isSaved} className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <h3
              data-story-card-heading
              className="font-editorial mb-2 text-[1.06rem] font-bold leading-[1.3] tracking-[-0.015em] text-stone-950 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300"
            >
              <button
                type="button"
                title={item.title}
                onClick={() => onOpen(item)}
                className="line-clamp-3 cursor-pointer text-left focus-visible:rounded focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none"
              >
                {item.title}
              </button>
            </h3>
            <p className="line-clamp-3 text-sm leading-[1.6] text-stone-700 dark:text-slate-300">
              {item.summary}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[var(--ax-border)] pt-3.5 text-xs">
            <div
              title={`Courtesy: ${item.sourceName}`}
              className="min-w-0 truncate pr-2 text-zinc-600 dark:text-zinc-400"
            >
              Courtesy:{' '}
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {item.sourceName}
              </span>
              {item.publishedAt ? (
                <span className="font-mono-label text-[11px]">{` · ${item.publishedAt}`}</span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="shrink-0 cursor-pointer text-xs font-semibold text-indigo-700 transition-transform hover:underline active:scale-[0.98] focus-visible:underline focus-visible:outline-none dark:text-indigo-400"
            >
              Brief →
            </button>
          </div>
          </div>
        </Card>
      </TiltCard>
    </motion.div>
  );
}
