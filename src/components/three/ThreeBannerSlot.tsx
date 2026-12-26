import { Suspense, lazy, useEffect, useState, type RefObject } from 'react';
import type { CategoryId } from '@/data/dailyBriefing';
import { BeatGraphic } from '@/components/BeatGraphic';
import { cn } from '@/lib/utils';
import { canUseThreeBanner, isReducedMotionPreferred } from './capabilities';

const LazyThreeBeatBanner = lazy(() =>
  import('./ThreeBeatBanner').then((mod) => ({ default: mod.ThreeBeatBanner })),
);

export interface ThreeBannerSlotProps {
  category: CategoryId;
  variant?: 'hero' | 'spotlight';
  enabled: boolean;
  onToggleEnabled: () => void;
  isAudioActive?: boolean;
  readProgress?: number;
  previewLabel?: string | null;
  pointerTargetRef?: RefObject<HTMLElement | null>;
  className?: string;
}

/**
 * Lightweight non-Three entry point that keeps `three` out of the initial
 * bundle and falls back immediately to `<BeatGraphic />` (CLS = 0) when 3D is
 * disabled, unsupported, constrained, or under prefers-reduced-motion.
 */
export function ThreeBannerSlot({
  category,
  variant = 'hero',
  enabled,
  onToggleEnabled,
  isAudioActive = false,
  readProgress = 0,
  previewLabel = null,
  pointerTargetRef,
  className,
}: ThreeBannerSlotProps) {
  const [eligible, setEligible] = useState<boolean>(() => canUseThreeBanner());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setEligible(canUseThreeBanner());
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  if (!enabled || !eligible || isReducedMotionPreferred()) {
    return (
      <div className={cn('relative w-full', className)}>
        <BeatGraphic category={category} variant={variant} />
        <div className="absolute top-2.5 right-3 z-20 flex items-center gap-1.5">
          {previewLabel && (
            <span className="font-mono-label pointer-events-none rounded-full border border-white/20 bg-black/35 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white/95 backdrop-blur-md">
              Preview · {previewLabel}
            </span>
          )}
          {eligible && (
            <button
              type="button"
              aria-pressed={false}
              aria-label="Switch banner to live 3D mode"
              onClick={(e) => {
                e.stopPropagation();
                onToggleEnabled();
              }}
              className="font-mono-label cursor-pointer rounded-full border border-white/25 bg-black/35 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white/95 uppercase backdrop-blur-md transition hover:border-white/45 hover:bg-black/50 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
            >
              Classic
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={<BeatGraphic category={category} variant={variant} className={className} />}
    >
      <LazyThreeBeatBanner
        category={category}
        variant={variant}
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        isAudioActive={isAudioActive}
        readProgress={readProgress}
        previewLabel={previewLabel}
        pointerTargetRef={pointerTargetRef}
        className={className}
      />
    </Suspense>
  );
}
