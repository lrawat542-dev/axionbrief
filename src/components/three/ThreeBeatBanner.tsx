import { useEffect, useRef, useState, type RefObject } from 'react';
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { CategoryId } from '@/data/dailyBriefing';
import { GRAPHIC_LABELS, UI_COPY, type Language } from '@/i18n';
import { BeatGraphic } from '@/components/BeatGraphic';
import { cn } from '@/lib/utils';
import {
  canUseWebGL,
  hasFinePointer,
  isConstrainedDevice,
  isReducedMotionPreferred,
} from './capabilities';
import { createAiScene } from './scenes/aiScene';
import { createCyberScene } from './scenes/cyberScene';
import { createHealthScene } from './scenes/healthScene';
import { createIndiaScene } from './scenes/indiaScene';
import { createSpaceScene } from './scenes/spaceScene';
import { createWorldScene } from './scenes/worldScene';
import type { ProceduralSceneHandle } from './types';

export interface ThreeBeatBannerProps {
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

const SURFACE_CLASS: Record<CategoryId, string> = {
  ai: 'bg-gradient-to-br from-violet-950 via-indigo-950 to-slate-950',
  cyber: 'bg-gradient-to-br from-rose-950 via-slate-950 to-zinc-950',
  health: 'bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950',
  space: 'bg-gradient-to-br from-sky-950 via-slate-950 to-indigo-950',
  world: 'bg-gradient-to-br from-amber-950 via-stone-950 to-zinc-950',
  india: 'bg-gradient-to-br from-orange-950 via-stone-950 to-slate-950',
};

function createSceneForCategory(category: CategoryId): ProceduralSceneHandle {
  switch (category) {
    case 'ai':
      return createAiScene();
    case 'cyber':
      return createCyberScene();
    case 'health':
      return createHealthScene();
    case 'space':
      return createSpaceScene();
    case 'world':
      return createWorldScene();
    case 'india':
      return createIndiaScene();
  }
}

export function ThreeBeatBanner({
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
}: ThreeBeatBannerProps) {
  const t = UI_COPY[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    isReducedMotionPreferred(),
  );
  const [webglReady] = useState<boolean>(
    () => !isConstrainedDevice() && canUseWebGL(),
  );
  const [contextLost, setContextLost] = useState(false);
  const [initFailed, setInitFailed] = useState(false);

  // Live refs consumed inside the rAF loop so state updates never recreate WebGL.
  const stateRef = useRef({
    category,
    variant,
    isAudioActive,
    readProgress,
  });
  const activeSceneRef = useRef<ProceduralSceneHandle | null>(null);
  const threeSceneRef = useRef<Scene | null>(null);
  const mountedCategoryRef = useRef<CategoryId | null>(null);
  const layoutSceneRef = useRef<(aspect: number) => void>(() => {});
  const syncLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    stateRef.current = { category, variant, isAudioActive, readProgress };
  }, [category, variant, isAudioActive, readProgress]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const shouldRenderCanvas = enabled && webglReady && !reducedMotion;

  // Initialize and manage the single WebGL renderer lifecycle.
  useEffect(() => {
    if (!shouldRenderCanvas) return;
    const container = containerRef.current;
    const canvasHost = canvasHostRef.current;
    if (!container || !canvasHost) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      queueMicrotask(() => setInitFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.className = 'pointer-events-none block h-full w-full';
    canvas.setAttribute('aria-hidden', 'true');
    canvasHost.appendChild(canvas);

    const scene = new Scene();
    threeSceneRef.current = scene;

    const camera = new PerspectiveCamera(38, 4, 0.1, 40);
    camera.position.set(0, 0, 6.2);

    const mountCategoryScene = (cat: CategoryId) => {
      if (activeSceneRef.current) {
        scene.remove(activeSceneRef.current.group);
        activeSceneRef.current.dispose();
        activeSceneRef.current = null;
      }
      const next = createSceneForCategory(cat);
      activeSceneRef.current = next;
      mountedCategoryRef.current = cat;
      scene.add(next.group);

      const rect = container.getBoundingClientRect();
      const aspect = rect.height > 0 ? rect.width / rect.height : 4;
      layoutSceneRef.current(aspect);
    };

    const layoutScene = (aspect: number) => {
      const currentVariant = stateRef.current.variant;
      const active = activeSceneRef.current;
      if (!active) return;

      if (currentVariant === 'spotlight') {
        const scale = aspect < 3.6 ? 0.68 : aspect < 5 ? 0.8 : 0.9;
        active.group.scale.setScalar(scale);
        active.group.position.x = aspect < 3.2 ? 0.55 : aspect < 4.8 ? 1.15 : 1.75;
        active.group.position.y = 0;
      } else {
        const scale = aspect < 2.8 ? 0.72 : aspect < 3.8 ? 0.88 : 1.02;
        active.group.scale.setScalar(scale);
        active.group.position.x = aspect < 2.8 ? 0.35 : aspect < 3.8 ? 0.95 : 1.65;
        active.group.position.y = 0;
      }
    };
    layoutSceneRef.current = layoutScene;

    mountCategoryScene(stateRef.current.category);

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width < 2 || height < 2) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      layoutScene(width / height);
      renderer.render(scene, camera);
    };
    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pause rendering when scrolled offscreen or tab is hidden.
    // Cap decorative scenes at 30 fps to reduce GPU/battery load.
    const MIN_FRAME_MS = 1000 / 30;
    let inView = true;
    let tabVisible = !document.hidden;
    let isContextLost = false;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let lastRenderedAt = 0;
    let elapsed = 0;
    let smoothedAudioBoost = stateRef.current.isAudioActive ? 1 : 0;

    // Desktop-only pointer parallax (zero scroll/touch hijacking).
    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerX = 0;
    let pointerY = 0;
    const finePointer = hasFinePointer();
    const parallaxHost = pointerTargetRef?.current ?? container;

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer) return;
      const rect = parallaxHost.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetPointerX = Math.max(-1, Math.min(1, nx));
      targetPointerY = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
    };

    if (finePointer) {
      parallaxHost.addEventListener('pointermove', handlePointerMove, { passive: true });
      parallaxHost.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    const renderFrame = (now: number) => {
      rafId = null;
      if (!inView || !tabVisible || isContextLost) return;

      if (lastRenderedAt !== 0 && now - lastRenderedAt < MIN_FRAME_MS - 1) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }
      lastRenderedAt = now;

      const delta = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += delta;

      const desiredAudioBoost = stateRef.current.isAudioActive ? 1 : 0;
      smoothedAudioBoost += (desiredAudioBoost - smoothedAudioBoost) * Math.min(1, delta * 4);

      const damp = Math.min(1, delta * 5);
      pointerX += (targetPointerX - pointerX) * damp;
      pointerY += (targetPointerY - pointerY) * damp;

      // Subtle spring-damped camera parallax on desktop fine pointers.
      camera.position.x = pointerX * 0.42;
      camera.position.y = -pointerY * 0.22;
      camera.lookAt(0, 0, 0);

      activeSceneRef.current?.update({
        elapsed,
        delta,
        audioBoost: smoothedAudioBoost,
        readProgress: Math.max(0, Math.min(1, stateRef.current.readProgress)),
        pointerX,
        pointerY,
      });

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      if (inView && tabVisible && !isContextLost) {
        if (rafId === null) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    syncLoopRef.current = syncLoop;

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        inView = entry ? entry.isIntersecting : true;
        syncLoop();
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      tabVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      setContextLost(true);
      syncLoop();
    };

    const handleContextRestored = () => {
      isContextLost = false;
      setContextLost(false);
      handleResize();
      syncLoop();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    syncLoop();

    return () => {
      syncLoopRef.current = () => {};
      layoutSceneRef.current = () => {};
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      if (finePointer) {
        parallaxHost.removeEventListener('pointermove', handlePointerMove);
        parallaxHost.removeEventListener('pointerleave', handlePointerLeave);
      }

      if (activeSceneRef.current) {
        scene.remove(activeSceneRef.current.group);
        activeSceneRef.current.dispose();
        activeSceneRef.current = null;
      }
      threeSceneRef.current = null;
      mountedCategoryRef.current = null;
      renderer.dispose();
      renderer.forceContextLoss();
      if (canvas.parentNode === canvasHost) {
        canvasHost.removeChild(canvas);
      }
    };
  }, [shouldRenderCanvas, pointerTargetRef]);

  // Swap only the active procedural scene group when the displayed beat changes.
  useEffect(() => {
    if (!shouldRenderCanvas) return;
    if (mountedCategoryRef.current === category) return;
    const scene = threeSceneRef.current;
    const container = containerRef.current;
    if (!scene || !container) return;

    if (activeSceneRef.current) {
      scene.remove(activeSceneRef.current.group);
      activeSceneRef.current.dispose();
      activeSceneRef.current = null;
    }

    const next = createSceneForCategory(category);
    activeSceneRef.current = next;
    mountedCategoryRef.current = category;
    scene.add(next.group);

    const aspect =
      container.clientHeight > 0 ? container.clientWidth / container.clientHeight : 4;
    layoutSceneRef.current(aspect);
    syncLoopRef.current();
  }, [category, shouldRenderCanvas]);

  const heightClass = variant === 'hero' ? 'h-48 sm:h-56 lg:h-64' : 'h-20 sm:h-24';
  const showFallback = !shouldRenderCanvas || contextLost || initFailed;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full overflow-hidden transition-colors duration-300',
        SURFACE_CLASS[category],
        heightClass,
        className,
      )}
    >
      {/* Keep canvas host mounted while context is lost so webglcontextrestored can fire */}
      {shouldRenderCanvas && (
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0',
            contextLost && 'opacity-0',
          )}
        />
      )}

      {showFallback ? (
        <div className="relative z-10 h-full w-full">
          <BeatGraphic
            category={category}
            variant={variant}
            lang={lang}
            className="h-full"
          />
        </div>
      ) : (
        <>
          {/* Laminated glass reflection & crisp inner rims matching BeatGraphic */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.04)_34%,transparent_52%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/15"
          />

          {variant !== 'spotlight' && (
            <span className="font-mono-label pointer-events-none absolute bottom-2 left-3.5 text-[10px] font-semibold tracking-[0.12em] text-white/90 uppercase">
              {GRAPHIC_LABELS[lang][category]}
            </span>
          )}
        </>
      )}

      {/* Subtle status & interactive 3D / Classic toggle pills */}
      <div className="absolute top-2.5 right-3 z-20 flex items-center gap-1.5">
        {previewLabel && (
          <span className="font-mono-label pointer-events-none rounded-full border border-white/20 bg-black/35 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white/95 backdrop-blur-md">
            {t.bannerPreviewPrefix} · {previewLabel}
          </span>
        )}
        {!previewLabel && isAudioActive && !showFallback && (
          <span className="font-mono-label pointer-events-none inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-black/35 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-emerald-200 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
            {t.bannerLiveSignal}
          </span>
        )}
        {webglReady && !reducedMotion && (
          <button
            type="button"
            aria-pressed={enabled && !contextLost && !initFailed}
            aria-label={enabled ? t.bannerSwitchToClassic : t.bannerSwitchTo3D}
            onClick={(e) => {
              e.stopPropagation();
              onToggleEnabled();
            }}
            className="font-mono-label cursor-pointer rounded-full border border-white/30 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white uppercase backdrop-blur-md transition hover:border-white/55 hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
          >
            {enabled && !contextLost && !initFailed ? '3D' : t.bannerClassic}
          </button>
        )}
      </div>
    </div>
  );
}
