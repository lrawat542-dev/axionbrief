import { Pin } from 'lucide-react';
import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  BookmarkIcon,
  CategoryIcon,
  ExternalLinkIcon,
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
} from '@/components/Icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn, sanitizeExternalUrl } from '@/lib/utils';

interface QuickBriefDialogProps {
  article: NewsItem | null;
  category: CategoryMeta | null;
  isSaved: boolean;
  speechSupported: boolean;
  isThisArticleActive: boolean;
  isSpeechPlaying: boolean;
  onClose: () => void;
  onToggleSave: (story: NewsItem) => void;
  onListenArticle: (story: NewsItem) => void;
  onStopSpeech: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export function QuickBriefDialog({
  article,
  category,
  isSaved,
  speechSupported,
  isThisArticleActive,
  isSpeechPlaying,
  onClose,
  onToggleSave,
  onListenArticle,
  onStopSpeech,
  onCloseAutoFocus,
}: QuickBriefDialogProps) {
  const safeArticleUrl = article ? sanitizeExternalUrl(article.sourceUrl) : null;
  const readerParagraphs = article
    ? article.fullContent && article.fullContent.length > 0
      ? article.fullContent
      : [article.summary]
    : [];

  return (
    <Dialog
      open={Boolean(article)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="flex max-h-[90vh] flex-col overflow-hidden p-5 sm:p-7"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {article && category && (
          <>
            <DialogHeader>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant="category"
                  className={cn('px-2.5 py-0.5 text-[11px]', category.badgeClass)}
                >
                  <CategoryIcon category={article.category} className="h-3 w-3" />
                  {category.label}
                </Badge>
                <Badge
                  variant="secondary"
                  className="font-mono-label py-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase"
                >
                  {article.impactLabel}
                </Badge>
                {article.weightage === 'high' && (
                  <Badge
                    variant="outline"
                    className="border-amber-200/90 bg-amber-50/90 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    <Pin className="h-2.5 w-2.5" />
                    24h Pin
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-2xl font-bold leading-[1.15] tracking-[-0.02em] sm:text-3xl lg:text-[2.1rem]">
                {article.title}
              </DialogTitle>
              <DialogDescription className="pt-1 pb-3 text-xs text-stone-600 dark:text-slate-400">
                <span className="font-semibold text-stone-800 dark:text-slate-200">
                  {article.sourceName}
                </span>
                {article.publishedAt ? (
                  <span className="tabular-nums">{` · ${article.publishedAt}`}</span>
                ) : null}
                <span className="tabular-nums">{` · ${article.readTime}`}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[55vh] flex-1 space-y-3.5 overflow-y-auto pr-2">
              {readerParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="max-w-[65ch] text-[15px] leading-[1.7] text-stone-700 sm:text-base dark:text-slate-300"
                >
                  {paragraph}
                </p>
              ))}

              {article.keyTakeaways.length > 0 && (
                <div className="mt-4 rounded-xl border border-stone-200/80 bg-stone-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="font-mono-label mb-2.5 text-[10px] font-semibold tracking-[0.1em] text-stone-600 uppercase dark:text-slate-400">
                    Key Takeaways
                  </div>
                  <ul className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                    {article.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className={cn(
                            'mt-2 h-1.5 w-1.5 shrink-0 rounded-full',
                            category.dotClass,
                          )}
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <DialogFooter className="mt-4 flex-col items-stretch gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    aria-pressed={isSaved}
                    onClick={() => onToggleSave(article)}
                    className="font-medium"
                  >
                    <BookmarkIcon
                      filled={isSaved}
                      className={cn(
                        'h-4 w-4',
                        isSaved
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-stone-600 dark:text-slate-400',
                      )}
                    />
                    {isSaved ? 'Saved' : 'Save for Later'}
                  </Button>

                  {speechSupported && (
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant={isThisArticleActive ? 'subtle' : 'outline'}
                        aria-pressed={isThisArticleActive && isSpeechPlaying}
                        onClick={() => onListenArticle(article)}
                        className="font-medium"
                      >
                        {isThisArticleActive ? (
                          isSpeechPlaying ? (
                            <PauseIcon className="h-4 w-4" />
                          ) : (
                            <PlayIcon className="h-4 w-4" />
                          )
                        ) : (
                          <HeadphonesIcon className="h-4 w-4" />
                        )}
                        {isThisArticleActive
                          ? isSpeechPlaying
                            ? 'Pause'
                            : 'Resume'
                          : 'Listen'}
                      </Button>
                      {isThisArticleActive && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={onStopSpeech}
                          aria-label="Stop audio briefing"
                        >
                          <StopIcon className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {safeArticleUrl && (
                  <a
                    href={safeArticleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: 'default' })}
                  >
                    Read Original Article
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                )}
              </div>

              <p className="text-[11px] text-stone-600 dark:text-slate-400">
                Excerpt sourced from{' '}
                <span className="font-semibold text-stone-800 dark:text-slate-200">
                  {article.sourceName}
                </span>
                . Use Read Original Article above for the full publication and figures.
              </p>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
