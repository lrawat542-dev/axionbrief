import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Link2, Maximize2, Minimize2, Pin } from 'lucide-react';
import type { CategoryMeta, NewsItem } from '@/data/dailyBriefing';
import {
  UI_COPY,
  formatLocalizedReadTime,
  formatLocalizedShortDate,
  getLocalizedCategory,
  getLocalizedStory,
  localizeSignalReason,
  type Language,
} from '@/i18n';
import { SignalBadge } from '@/components/SignalBadge';
import { computeSignalScore } from '@/lib/signalScore';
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
  topSignalStoryId?: string;
  speechSupported: boolean;
  isThisArticleActive: boolean;
  isSpeechPlaying: boolean;
  readerTextSize?: ReaderTextSize;
  referenceMs?: number;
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
  topSignalStoryId,
  speechSupported,
  isThisArticleActive,
  isSpeechPlaying,
  readerTextSize = 'normal',
  referenceMs,
  lang,
  onClose,
  onToggleSave,
  onListenArticle,
  onStopSpeech,
  onCloseAutoFocus,
}: QuickBriefDialogProps) {
  const t = UI_COPY[lang];
  const [focusExpanded, setFocusExpanded] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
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
  const articleSignal = article ? computeSignalScore(article, referenceMs) : null;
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
          setScoreOpen(false);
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
                    className="border-indigo-200/90 bg-indigo-50/90 py-0.5 text-[10px] font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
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
                  {articleSignal && (
                    <div className="pt-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <SignalBadge
                          score={articleSignal.score}
                          labelKey={articleSignal.labelKey}
                          isTopSignal={article.id === topSignalStoryId}
                          lang={lang}
                        />
                        <button
                          type="button"
                          aria-expanded={scoreOpen}
                          aria-controls="signal-score-reasons"
                          onClick={() => setScoreOpen((v) => !v)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-indigo-700 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none dark:text-indigo-400"
                        >
                          <span>{t.whyThisScore}</span>
                          <ChevronDown
                            className={cn(
                              'h-3.5 w-3.5 transition-transform',
                              scoreOpen && 'rotate-180',
                            )}
                          />
                        </button>
                      </div>
                      {scoreOpen && (
                        <div
                          id="signal-score-reasons"
                          className="mt-2 space-y-2.5 rounded-xl border border-[var(--ax-border)] bg-[var(--ax-surface-muted)] p-3 text-xs text-stone-700 dark:text-slate-200"
                        >
                          <ul className="space-y-1">
                            {articleSignal.reasons.map((reason, rIdx) => (
                              <li
                                key={`${reason.key}-${rIdx}`}
                                className="flex items-center justify-between gap-2"
                              >
                                <span>{localizeSignalReason(reason, lang)}</span>
                                <span className="font-mono-label shrink-0 font-semibold tabular-nums text-stone-900 dark:text-white">
                                  {reason.key === 'beatBase'
                                    ? reason.delta.toFixed(1)
                                    : reason.delta > 0
                                      ? `+${reason.delta.toFixed(1)}`
                                      : reason.delta.toFixed(1)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="border-t border-[var(--ax-border)] pt-2">
                            <p className="font-mono-label mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-stone-500 uppercase dark:text-slate-400">
                              {t.signalLegendTitle}
                            </p>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-600 dark:text-slate-300">
                              {t.signalLegendItems.map((entry) => (
                                <span key={entry.key} className="inline-flex items-center gap-1.5">
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      'h-2 w-2 shrink-0 rounded-full',
                                      entry.key === 'gold' && 'bg-amber-500 dark:bg-amber-400',
                                      entry.key === 'highSignal' && 'bg-indigo-600 dark:bg-indigo-400',
                                      entry.key === 'worthKnowing' && 'bg-slate-500 dark:bg-slate-400',
                                      entry.key === 'routine' && 'bg-stone-400 dark:bg-slate-500',
                                      entry.key === 'lowSignal' && 'bg-stone-300 dark:bg-slate-600',
                                    )}
                                  />
                                  <span>{entry.label}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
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
                          ? 'text-indigo-700 dark:text-indigo-300'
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
