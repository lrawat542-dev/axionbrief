import { UI_COPY, localizeSignalLabel, type Language } from '@/i18n';
import type { SignalLabelKey } from '@/lib/signalScore';
import { cn } from '@/lib/utils';

export interface SignalBadgeProps {
  score: number;
  labelKey: SignalLabelKey;
  lang: Language;
  compact?: boolean;
  showLabel?: boolean;
  showMeter?: boolean;
  className?: string;
}

const BADGE_STYLE: Record<SignalLabelKey, string> = {
  futureDefining:
    'border-amber-300/90 bg-gradient-to-r from-amber-50 via-indigo-50 to-violet-50 text-indigo-950 dark:border-amber-400/40 dark:from-amber-500/20 dark:via-indigo-500/25 dark:to-violet-500/20 dark:text-amber-100',
  highSignal:
    'border-indigo-200/90 bg-indigo-50 text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-100',
  worthKnowing:
    'border-amber-200/90 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200',
  routine:
    'border-stone-200 bg-stone-100 text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  lowSignal:
    'border-stone-200/90 bg-stone-100/80 text-stone-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-400',
};

const BAR_FILL_STYLE: Record<SignalLabelKey, string> = {
  futureDefining: 'bg-gradient-to-r from-amber-500 via-indigo-500 to-violet-500',
  highSignal: 'bg-indigo-600 dark:bg-indigo-400',
  worthKnowing: 'bg-amber-500 dark:bg-amber-400',
  routine: 'bg-stone-500 dark:bg-slate-400',
  lowSignal: 'bg-stone-400 dark:bg-slate-500',
};

export function SignalBadge({
  score,
  labelKey,
  lang,
  compact = false,
  showLabel = true,
  showMeter = true,
  className,
}: SignalBadgeProps) {
  const t = UI_COPY[lang];
  const formattedScore = score.toFixed(1);
  const localizedLabel = localizeSignalLabel(labelKey, lang);
  const filledSegments = Math.max(1, Math.min(10, Math.round(score)));
  const ariaLabel =
    lang === 'hi'
      ? `सिग्नल स्कोर 10 में से ${formattedScore}, ${localizedLabel}`
      : `Signal score ${formattedScore} out of 10, ${localizedLabel.toLowerCase()}`;

  return (
    <span
      role="status"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full min-w-0 flex-wrap items-center gap-1.5 rounded-full border font-medium',
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
        BADGE_STYLE[labelKey],
        className,
      )}
    >
      <span className="font-mono-label whitespace-nowrap font-bold tabular-nums">
        {compact ? formattedScore : `${t.signalPrefix} ${formattedScore}`}
      </span>
      {showMeter && (
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center gap-[2px]"
        >
          {Array.from({ length: 10 }, (_, idx) => (
            <span
              key={idx}
              className={cn(
                compact ? 'h-1.5 w-[2.5px] rounded-full' : 'h-2 w-[3px] rounded-full',
                idx < filledSegments
                  ? BAR_FILL_STYLE[labelKey]
                  : 'bg-stone-300/80 dark:bg-white/15',
              )}
            />
          ))}
        </span>
      )}
      {showLabel && (
        <span className="whitespace-nowrap font-semibold">
          {compact ? localizedLabel : `· ${localizedLabel}`}
        </span>
      )}
    </span>
  );
}
