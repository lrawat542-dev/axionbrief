import { useEffect, useRef, useState } from 'react';
import { Check, Link2, Maximize2, Minimize2, Pin } from 'lucide-react';
import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  formatLocalizedReadTime,
  formatLocalizedShortDate,
  getLocalizedCategory,
  getLocalizedStory,
  type Language,
} from '@/i18n';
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
import {
  cn,
  sanitizeExternalUrl,
  splitLeadSentence,
  type ReaderTextSize,
} from '@/lib/utils';

const READER_TEXT_SIZE_CLASS: Record<ReaderTextSize, string> = {
  normal: 'text-[15px] sm:text-base leading-[1.75]',
  large: 'text-base sm:text-[17px] leading-[1.75]',
  xl: 'text-[17px] sm:text-lg leading-[1.75]',
};

interface QuickBriefDialogProps {
  article: NewsItem | null;
  category: CategoryMeta | null;
  isSaved: boolean;
  speechSupported: boolean;
  isThisArticleActive: boolean;
  isSpeechPlaying: boolean;
  readerTextSize?: ReaderTextSize;
  lang: Language;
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
  readerTextSize = 'normal',
  lang,
  onClose,
  onToggleSave,
  onListenArticle,
  onStopSpeech,
  onCloseAutoFocus,
}: QuickBriefDialogProps) {
  const t = UI_COPY[lang];
  const [focusExpanded, setFocusExpanded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyLinkTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyLinkTimerRef.current !== null) {
        window.clearTimeout(copyLinkTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    if (!article) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#/story/${encodeURIComponent(article.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    if (copyLinkTimerRef.current !== null) {
      window.clearTimeout(copyLinkTimerRef.current);
    }
    copyLinkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const isExpanded = Boolean(article) && focusExpanded;
  const safeArticleUrl = article ? sanitizeExternalUrl(article.sourceUrl) : null;
  const safeLicenseUrl =
    article && article.licenseUrl ? sanitizeExternalUrl(article.licenseUrl) : null;
  const isTranslated = Boolean(article && lang === 'hi' && article.hi?.title);
  const localizedArticle = article ? getLocalizedStory(article, lang) : null;
  const localizedCategory = category ? getLocalizedCategory(category, lang) : null;
  const normalizeLine = (text: string) =>
    text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const rawParagraphs = localizedArticle
    ? localizedArticle.fullContent && localizedArticle.fullContent.length > 0
      ? localizedArticle.fullContent
      : [localizedArticle.summary]
    : [];
  const normHeadline = localizedArticle ? normalizeLine(localizedArticle.title) : '';
  const readerParagraphs = rawParagraphs.filter(
    (p, idx) => !(idx === 0 && normHeadline && normalizeLine(p) === normHeadline),
  );

  return (
    <Dialog
      open={Boolean(article)}
      onOpenChange={(open) => {
        if (!open) {
          setFocusExpanded(false);
          onClose();
        }
      }}
    >
      <DialogContent
        closeLabel={t.close}
        className={cn(
          'flex flex-col overflow-hidden p-5 transition-[max-width,max-height] duration-200 sm:p-7',
          isExpanded ? 'max-h-[94vh] sm:max-w-4xl' : 'max-h-[90vh] max-w-2xl',
        )}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {article && category && localizedArticle && localizedCategory && (
          <>
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-3 pr-10">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="category"
                  className={cn('px-2.5 py-0.5 text-[11px]', category.badgeClass)}
                >
                  <CategoryIcon category={article.category} className="h-3 w-3" />
                  {localizedCategory.label}
                </Badge>
                <Badge
                  variant="secondary"
                  className="font-mono-label py-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase"
                >
                  {localizedArticle.impactLabel}
                </Badge>
                {article.weightage === 'high' && (
                  <Badge
                    variant="outline"
                    className="border-amber-200/90 bg-amber-50/90 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    <Pin className="h-2.5 w-2.5" />
                    {t.pin24h}
                  </Badge>
                )}
                {isTranslated && (
                  <Badge
                    variant="outline"
                    className="border-indigo-200/90 bg-indigo-50/90 py-0.5 text-[10px] font-medium text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                  >
                    {t.translatedFromEnglish}
                  </Badge>
                )}
              </div>

              <button
                type="button"
                aria-pressed={isExpanded}
                aria-label={isExpanded ? t.compact : t.focus}
                onClick={() => setFocusExpanded((v) => !v)}
                className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:text-stone-950 focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:inline-flex dark:text-slate-300 dark:hover:text-white"
              >
                {isExpanded ? (
                  <>
                    <Minimize2 className="h-3 w-3" />
                    {t.compact}
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3 w-3" />
                    {t.focus}
                  </>
                )}
              </button>
            </div>

            <div className="ax-scrollbar min-h-0 flex-1 overflow-y-auto pr-2">
              <div className={cn('space-y-4', isExpanded && 'mx-auto max-w-[72ch] py-2')}>
                <DialogHeader className="pr-0">
                  <DialogTitle
                    className={cn(
                      'font-bold leading-[1.22] tracking-[-0.02em]',
                      isExpanded ? 'text-2xl sm:text-[1.9rem]' : 'text-xl sm:text-2xl',
                    )}
                  >
                    {localizedArticle.title}
                  </DialogTitle>
                  <DialogDescription className="pt-1 text-xs text-stone-600 dark:text-slate-400">
                    {t.courtesy}{' '}
                    <span className="font-semibold text-stone-800 dark:text-slate-200">
                      {article.sourceName}
                    </span>
                    {article.author ? ` · ${t.byAuthor} ${article.author}` : ''}
                    {article.publishedAt ? (
                      <span className="tabular-nums">{` · ${formatLocalizedShortDate(article.publishedAt, lang)}`}</span>
                    ) : null}
                    <span className="tabular-nums">{` · ${formatLocalizedReadTime(article.readTime, lang)}`}</span>
                  </DialogDescription>
                </DialogHeader>

                {readerParagraphs.map((paragraph, idx) => {
                  const parts = idx === 0 ? splitLeadSentence(paragraph) : null;
                  return (
                    <p
                      key={idx}
                      className={cn(
                        'text-stone-700 dark:text-slate-300',
                        isExpanded ? 'max-w-[72ch]' : 'max-w-[65ch]',
                        READER_TEXT_SIZE_CLASS[readerTextSize],
                      )}
                    >
                      {parts && parts.lead ? (
                        <>
                          <strong className="font-semibold text-stone-950 dark:text-white">
                            {parts.lead}
                          </strong>{' '}
                          {parts.rest}
                        </>
                      ) : (
                        paragraph
                      )}
                    </p>
                  );
                })}

                {localizedArticle.keyTakeaways.length > 0 && (
                  <div className="mt-4 rounded-xl border border-stone-200/80 bg-stone-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="font-mono-label mb-2.5 text-[10px] font-semibold tracking-[0.1em] text-stone-600 uppercase dark:text-slate-400">
                      {t.keyTakeaways}
                    </div>
                    <ul className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                      {localizedArticle.keyTakeaways.map((point, idx) => (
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
            </div>

            <DialogFooter className="shrink-0 mt-4 flex-col items-stretch gap-3">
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
                    {isSaved ? t.saved : t.saveForLater}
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
                            ? t.pause
                            : t.resume
                          : t.listen}
                      </Button>
                      {isThisArticleActive && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={onStopSpeech}
                          aria-label={t.stopAudio}
                        >
                          <StopIcon className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )}

                  <Button
                    variant="outline"
                    onClick={handleCopyLink}
                    className="font-medium"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        {t.linkCopied}
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4" />
                        {t.copyLink}
                      </>
                    )}
                  </Button>
                </div>

                {safeArticleUrl && (
                  <a
                    href={safeArticleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: 'default' })}
                  >
                    {t.readOriginalArticle}
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                )}
              </div>

              <p className="text-[11px] text-stone-600 dark:text-slate-400">
                {t.courtesy}{' '}
                <span className="font-semibold text-stone-800 dark:text-slate-200">
                  {article.sourceName}
                </span>
                {article.author ? ` · ${t.byAuthor} ${article.author}` : ''}
                {article.licenseName && safeLicenseUrl ? (
                  <>
                    {` · ${t.licenseLabel}: `}
                    <a
                      href={safeLicenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-stone-400 underline-offset-2 hover:text-indigo-700 dark:hover:text-indigo-300"
                    >
                      {article.licenseName}
                    </a>
                  </>
                ) : article.licenseName ? (
                  ` · ${t.licenseLabel}: ${article.licenseName}`
                ) : null}
                {isTranslated ? ` · ${t.translatedFromEnglish}` : ''}.{' '}
                {t.dialogAttributionSuffix}
              </p>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
