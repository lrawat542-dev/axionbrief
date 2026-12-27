import { Suspense, lazy, useEffect, useState, type RefObject } from 'react';
import type { CategoryId } from '@/data/dailyBriefing';
import { UI_COPY, type Language } from '@/i18n';
import { BeatGraphic } from '@/components/BeatGraphic';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { cn } from '@/lib/utils';
import {
  canUseThreeBanner,
  hasFinePointer,
  isReducedMotionPreferred,
} from './capabilities';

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
  lang?: Language;
  className?: string;
}

/**
 * Lightweight non-Three entry point that keeps `three` out of the initial
 * bundle. Always paints `<BeatGraphic />` first (CLS = 0), loads Three.js on
 * desktop idle (`requestIdleCallback` / timeout fallback), or on explicit user
 * tap on touch devices.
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
  lang = 'en',
  className,
}: ThreeBannerSlotProps) {
  const t = UI_COPY[lang];
  const [eligible, setEligible] = useState<boolean>(() => canUseThreeBanner());
  const [readyToLoad, setReadyToLoad] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setEligible(canUseThreeBanner());
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Load Three.js lazily on idle on desktop fine pointers only.
  // On touch/coarse pointers, stay on SVG BeatGraphic until the user taps 3D.
  useEffect(() => {
    if (!enabled || !eligible || readyToLoad || !hasFinePointer()) return;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => setReadyToLoad(true), { timeout: 2000 });
      return () => {
        w.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(() => setReadyToLoad(true), 1200);
    return () => window.clearTimeout(timerId);
  }, [enabled, eligible, readyToLoad]);

  const shouldMountThree =
    enabled && eligible && readyToLoad && !isReducedMotionPreferred();

  if (!shouldMountThree) {
    const canActivate = eligible && !isReducedMotionPreferred();
    return (
      <div className={cn('relative w-full overflow-hidden', className)}>
        <BeatGraphic category={category} variant={variant} lang={lang} />
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          {previewLabel && (
            <span className="font-mono-label pointer-events-none rounded-full border border-white/25 bg-black/45 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white backdrop-blur-md">
              {t.bannerPreviewPrefix} · {previewLabel}
            </span>
          )}
          {canActivate && (
            <button
              type="button"
              aria-pressed={false}
              aria-label={t.bannerSwitchTo3D}
              onClick={(e) => {
                e.stopPropagation();
                setReadyToLoad(true);
                if (!enabled) onToggleEnabled();
              }}
              className="font-mono-label cursor-pointer rounded-full border border-white/30 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white uppercase backdrop-blur-md transition hover:border-white/55 hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
            >
              {t.bannerClassic}
            </button>
          )}
        </div>
      </div>
    );
  }

  const fallbackGraphic = (
    <div className={cn('relative w-full overflow-hidden', className)}>
      <BeatGraphic category={category} variant={variant} lang={lang} />
    </div>
  );

  return (
    <ErrorBoundary fallback={fallbackGraphic}>
      <Suspense fallback={fallbackGraphic}>
        <LazyThreeBeatBanner
          category={category}
          variant={variant}
          enabled={enabled}
          onToggleEnabled={onToggleEnabled}
          isAudioActive={isAudioActive}
          readProgress={readProgress}
          previewLabel={previewLabel}
          pointerTargetRef={pointerTargetRef}
          lang={lang}
          className={className}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
