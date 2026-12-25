import { motion, useReducedMotion } from 'motion/react';

export function AmbientBackdrop() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle 3D architectural perspective grid */}
      <div
        className="absolute inset-x-[-20%] top-0 h-[56vh] opacity-55 dark:opacity-45"
        style={{
          perspective: '900px',
          maskImage:
            'radial-gradient(ellipse 78% 72% at 50% 0%, black 18%, transparent 82%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 72% at 50% 0%, black 18%, transparent 82%)',
        }}
      >
        <div
          className="h-full w-full origin-top [transform:rotateX(58deg)] dark:hidden"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(79,70,229,0.085) 1px, transparent 1px), linear-gradient(to bottom, rgba(79,70,229,0.085) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          className="hidden h-full w-full origin-top [transform:rotateX(58deg)] dark:block"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(129,140,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(129,140,248,0.12) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Softly drifting ambient orbs (kept low-opacity for >= 4.5:1 foreground contrast) */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 28, -14, 0], y: [0, 20, -10, 0], scale: [1, 1.06, 0.96, 1] }
        }
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 -left-24 h-[26rem] w-[26rem] rounded-full bg-indigo-400/18 blur-[96px] dark:bg-indigo-500/16"
      />

      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, -24, 16, 0], y: [0, 18, -18, 0], scale: [1, 0.95, 1.05, 1] }
        }
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[16vh] -right-28 h-[24rem] w-[24rem] rounded-full bg-cyan-400/16 blur-[100px] dark:bg-sky-500/14"
      />

      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 20, -20, 0], y: [0, -24, 12, 0] }
        }
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-[-8rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-violet-400/14 blur-[110px] dark:bg-violet-500/12"
      />
    </div>
  );
}
