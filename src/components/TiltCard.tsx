import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import type { CategoryId } from '@/data/dailyBriefing';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  accentColor?: CategoryId;
}

const ACCENT_AURA: Record<CategoryId, string> = {
  ai: 'rgba(139, 92, 246, 0.24)',
  cyber: 'rgba(244, 63, 94, 0.24)',
  health: 'rgba(16, 185, 129, 0.22)',
  space: 'rgba(14, 165, 233, 0.24)',
  world: 'rgba(245, 158, 11, 0.22)',
  india: 'rgba(249, 115, 22, 0.25)',
};

function getFinePointerMatch(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function TiltCard({
  children,
  className,
  maxTilt = 6,
  accentColor,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [canHoverTilt, setCanHoverTilt] = useState<boolean>(getFinePointerMatch);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handleChange = (event: MediaQueryListEvent) => setCanHoverTilt(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const enabled = canHoverTilt && !prefersReducedMotion;

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);

  const springX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.4 });

  const rotateY = useTransform(springX, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(springY, [0, 1], [maxTilt, -maxTilt]);

  const spotX = useTransform(springX, (v) => `${v * 100}%`);
  const spotY = useTransform(springY, (v) => `${v * 100}%`);

  const sheenLight = useMotionTemplate`radial-gradient(320px circle at ${spotX} ${spotY}, rgba(255, 255, 255, 0.32), rgba(99, 102, 241, 0.05) 45%, transparent 72%)`;
  const sheenDark = useMotionTemplate`radial-gradient(340px circle at ${spotX} ${spotY}, rgba(255, 255, 255, 0.14), rgba(129, 140, 248, 0.06) 45%, transparent 72%)`;
  const auraColor = accentColor ? ACCENT_AURA[accentColor] : 'rgba(99, 102, 241, 0.2)';

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    rawX.set((event.clientX - rect.left) / rect.width);
    rawY.set((event.clientY - rect.top) / rect.height);
  };

  const handleMouseEnter = () => {
    if (!enabled) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rawX.set(0.5);
    rawY.set(0.5);
  };

  return (
    <div
      style={enabled ? { perspective: 1100 } : undefined}
      className={cn('h-full min-w-0 max-w-full', className)}
    >
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          enabled
            ? {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        className="relative h-full min-w-0 max-w-full will-change-transform"
      >
        {/* Subtle beat-color outer glow aura on hover */}
        {enabled && (
          <motion.div
            aria-hidden="true"
            animate={{ opacity: isHovered ? 1 : 0 }}
            transition={{ duration: 0.22 }}
            style={{
              boxShadow: `0 18px 38px -18px ${auraColor}, 0 0 0 1px ${auraColor}`,
            }}
            className="pointer-events-none absolute -inset-px rounded-2xl"
          />
        )}

        {children}

        {/* Dynamic cursor-following specular glass sheen */}
        {enabled && (
          <>
            <motion.div
              aria-hidden="true"
              style={{ background: sheenLight }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute inset-0 rounded-2xl mix-blend-soft-light dark:hidden"
            />
            <motion.div
              aria-hidden="true"
              style={{ background: sheenDark }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute inset-0 hidden rounded-2xl dark:block"
            />
          </>
        )}
      </motion.div>
    </div>
  );
}
