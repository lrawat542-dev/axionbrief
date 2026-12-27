import { UI_COPY, localizeSignalLabel, type Language } from '@/i18n';
import type { SignalLabelKey } from '@/lib/signalScore';
import { cn } from '@/lib/utils';

export interface SignalBadgeProps {
  score: number;
  labelKey: SignalLabelKey;
  lang: Language;
  isTopSignal?: boolean;
  compact?: boolean;
  showLabel?: boolean;
  showMeter?: boolean;
  className?: string;
}

const GOLD_BADGE_STYLE =
  'border-amber-400/80 bg-amber-50 text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-100';

const GOLD_BAR_FILL_STYLE = 'bg-amber-500 dark:bg-amber-400';

const BADGE_STYLE: Record<SignalLabelKey, string> = {
  futureDefining: GOLD_BADGE_STYLE,
  highSignal:
    'border-indigo-200/90 bg-indigo-50 text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-100',
  worthKnowing:
    'border-slate-300/85 bg-slate-100 text-slate-800 dark:border-slate-600/70 dark:bg-slate-800/85 dark:text-slate-200',
  routine:
    'border-stone-200 bg-stone-100/90 text-stone-600 dark:border-slate-700/80 dark:bg-slate-800/55 dark:text-slate-400',
  lowSignal:
    'border-stone-200/70 bg-stone-50 text-stone-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-500',
};

const BAR_FILL_STYLE: Record<SignalLabelKey, string> = {
  futureDefining: GOLD_BAR_FILL_STYLE,
  highSignal: 'bg-indigo-600 dark:bg-indigo-400',
  worthKnowing: 'bg-slate-500 dark:bg-slate-400',
  routine: 'bg-stone-400 dark:bg-slate-500',
  lowSignal: 'bg-stone-300 dark:bg-slate-600',
};

export function SignalBadge({
  score,
  labelKey,
  lang,
  isTopSignal = false,
  compact = false,
  showLabel = true,
  showMeter = true,
  className,
}: SignalBadgeProps) {
  const t = UI_COPY[lang];
  const formattedScore = score.toFixed(1);
  const localizedLabel = localizeSignalLabel(labelKey, lang);
  const useGold = isTopSignal || labelKey === 'futureDefining';
  const filledSegments = Math.max(1, Math.min(10, Math.round(score)));
  const ariaLabel =
    lang === 'hi'
      ? `${isTopSignal ? `${t.topSignalTag}, ` : ''}सिग्नल स्कोर 10 में से ${formattedScore}, ${localizedLabel}`
      : `${isTopSignal ? `${t.topSignalTag}, ` : ''}Signal score ${formattedScore} out of 10, ${localizedLabel.toLowerCase()}`;

  return (
    <span
      role="status"
      aria-label={ariaLabel}
      data-signal-gold={useGold ? 'true' : undefined}
      className={cn(
        'inline-flex max-w-full min-w-0 flex-wrap items-center gap-1.5 rounded-full border font-medium',
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
        useGold ? GOLD_BADGE_STYLE : BADGE_STYLE[labelKey],
        className,
      )}
    >
      {useGold && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400"
        />
      )}
      <span className="font-mono-label whitespace-nowrap font-bold tabular-nums">
        {`${t.signalPrefix} ${formattedScore}`}
      </span>
      {showMeter && (
        <span
          aria-hidden="true"
          className="hidden shrink-0 items-center gap-[2px] sm:inline-flex"
        >
          {Array.from({ length: 10 }, (_, idx) => (
            <span
              key={idx}
              className={cn(
                compact ? 'h-1.5 w-[2.5px] rounded-full' : 'h-2 w-[3px] rounded-full',
                idx < filledSegments
                  ? useGold
                    ? GOLD_BAR_FILL_STYLE
                    : BAR_FILL_STYLE[labelKey]
                  : 'bg-stone-300/80 dark:bg-white/15',
              )}
            />
          ))}
        </span>
      )}
      {showLabel && (
        <span className="whitespace-nowrap font-semibold">
          {`· ${localizedLabel}`}
        </span>
      )}
    </span>
  );
}
