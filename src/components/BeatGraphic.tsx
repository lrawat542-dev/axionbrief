import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { CategoryId } from '@/data/dailyBriefing';
import { cn } from '@/lib/utils';

interface BeatGraphicProps {
  category: CategoryId;
  variant?: 'hero' | 'card' | 'spotlight';
  seed?: number;
  badgeText?: string;
  className?: string;
}

const SURFACE_CLASS: Record<CategoryId, [string, string, string]> = {
  ai: [
    'bg-gradient-to-br from-violet-950 via-indigo-950 to-slate-950',
    'bg-gradient-to-tr from-indigo-950 via-violet-950 to-slate-950',
    'bg-gradient-to-r from-slate-950 via-violet-950 to-indigo-950',
  ],
  cyber: [
    'bg-gradient-to-br from-rose-950 via-slate-950 to-zinc-950',
    'bg-gradient-to-tr from-zinc-950 via-rose-950 to-slate-950',
    'bg-gradient-to-r from-slate-950 via-rose-950 to-zinc-950',
  ],
  health: [
    'bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950',
    'bg-gradient-to-tr from-teal-950 via-emerald-950 to-slate-950',
    'bg-gradient-to-r from-slate-950 via-emerald-950 to-teal-950',
  ],
  space: [
    'bg-gradient-to-br from-sky-950 via-slate-950 to-indigo-950',
    'bg-gradient-to-tr from-indigo-950 via-sky-950 to-slate-950',
    'bg-gradient-to-r from-slate-950 via-sky-950 to-indigo-950',
  ],
  world: [
    'bg-gradient-to-br from-amber-950 via-stone-950 to-zinc-950',
    'bg-gradient-to-tr from-zinc-950 via-amber-950 to-stone-950',
    'bg-gradient-to-r from-stone-950 via-amber-950 to-zinc-950',
  ],
  india: [
    'bg-gradient-to-br from-orange-950 via-stone-950 to-slate-950',
    'bg-gradient-to-tr from-slate-950 via-orange-950 to-emerald-950',
    'bg-gradient-to-r from-orange-950 via-slate-950 to-emerald-950',
  ],
};

const SLOT_GLOW_COLOR: Record<CategoryId, string> = {
  ai: 'rgba(167, 139, 250, 0.24)',
  cyber: 'rgba(251, 113, 133, 0.22)',
  health: 'rgba(52, 211, 153, 0.22)',
  space: 'rgba(56, 189, 248, 0.24)',
  world: 'rgba(251, 191, 36, 0.22)',
  india: 'rgba(249, 115, 22, 0.26)',
};

const SLOT_GLOW_POS: [string, string, string] = [
  '18% 35%',
  '50% 28%',
  '82% 40%',
];

const SLOT_FRAME_TRANSFORM: [string, string, string] = [
  '',
  'translate-x-[-14px] scale-[1.06] -rotate-[1.5deg]',
  'translate-x-[12px] scale-[0.96] rotate-[1.5deg]',
];

const LABEL_TEXT: Record<CategoryId, string> = {
  ai: 'Neural Systems',
  cyber: 'Threat Defense',
  health: 'Vitality & Science',
  space: 'Orbital & Deep Space',
  world: 'Global Dispatch',
  india: 'India Dispatch',
};

function AiArtwork({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="68%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#6366f1" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-left`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={`${uid}-top`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ede9fe" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      {/* Architectural perspective lines */}
      <g stroke="#a78bfa" strokeOpacity="0.18" strokeWidth="1">
        <path d="M0 96 L360 96" />
        <path d="M0 108 L360 108" />
        <path d="M40 120 L130 60" />
        <path d="M120 120 L190 60" />
        <path d="M260 120 L250 60" />
        <path d="M340 120 L290 60" />
      </g>
      {/* Neural connections */}
      <g stroke="#c4b5fd" strokeOpacity="0.5" strokeWidth="1.2">
        <path d="M180 62 L245 36 L304 54" />
        <path d="M180 62 L222 86 L286 84" />
        <path d="M245 36 L222 86" />
        <path d="M245 36 L286 84" />
        <path d="M150 38 L245 36" />
      </g>
      {/* 3D Isometric Neural Prism */}
      <g transform="translate(245 62)">
        <ellipse cx="0" cy="40" rx="44" ry="8" fill="#020617" fillOpacity="0.55" />
        <polygon points="0,-38 34,-18 0,2 -34,-18" fill={`url(#${uid}-top)`} />
        <polygon points="-34,-18 0,2 0,38 -34,18" fill={`url(#${uid}-left)`} />
        <polygon points="34,-18 0,2 0,38 34,18" fill={`url(#${uid}-right)`} />
        <polygon points="0,-24 18,-14 0,-4 -18,-14" fill="#ffffff" fillOpacity="0.28" />
        <path d="M0 -38 L0 38 M-34 -18 L34 18" stroke="#e9d5ff" strokeOpacity="0.35" strokeWidth="0.9" />
      </g>
      {/* Glowing nodes */}
      {[
        [150, 38, 3.2],
        [180, 62, 4.2],
        [222, 86, 3.6],
        [304, 54, 4.2],
        [286, 84, 3.2],
        [245, 24, 4],
      ].map(([cx, cy, r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r * 2.2} fill="#a78bfa" fillOpacity="0.22" />
          <circle cx={cx} cy={cy} r={r} fill="#f5f3ff" />
        </g>
      ))}
    </svg>
  );
}

function CyberArtwork({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="70%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#9f1239" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-shield-l`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fda4af" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#be123c" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${uid}-shield-r`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#4c0519" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${uid}-sweep`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      {/* Concentric radar rings */}
      <g transform="translate(248 62)">
        <ellipse cx="0" cy="0" rx="92" ry="42" stroke="#fda4af" strokeOpacity="0.18" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="66" ry="30" stroke="#fb7185" strokeOpacity="0.28" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="40" ry="18" stroke="#fecdd3" strokeOpacity="0.34" strokeWidth="1" />
        <path d="M0 0 L86 -16 A92 42 0 0 1 68 28 Z" fill={`url(#${uid}-sweep)`} />
      </g>
      {/* Layered 3D security shield */}
      <g transform="translate(248 60)">
        <path
          d="M0 -42 L34 -28 L29 8 C26 26 14 38 0 45 C-14 38 -26 26 -29 8 L-34 -28 Z"
          transform="translate(8 5)"
          fill="#4c0519"
          fillOpacity="0.55"
        />
        <path
          d="M0 -40 L0 42 C-13 35 -24 24 -27 7 L-31 -26 Z"
          fill={`url(#${uid}-shield-l)`}
        />
        <path
          d="M0 -40 L31 -26 L27 7 C24 24 13 35 0 42 Z"
          fill={`url(#${uid}-shield-r)`}
        />
        <path
          d="M0 -28 L20 -19 L17 4 C15 16 8 24 0 29 C-8 24 -15 16 -17 4 L-20 -19 Z"
          stroke="#ffe4e6"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          fill="#881337"
          fillOpacity="0.45"
        />
        <path d="M0 -14 L0 4 M0 11 L0 14" stroke="#fff1f2" strokeWidth="3.2" strokeLinecap="round" />
      </g>
      {/* Signal dots */}
      {[
        [168, 44],
        [192, 82],
        [314, 34],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="6" fill="#fb7185" fillOpacity="0.22" />
          <circle cx={cx} cy={cy} r="2.2" fill="#ffe4e6" />
        </g>
      ))}
    </svg>
  );
}

function HealthArtwork({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="68%" cy="50%" r="54%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#0d9488" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#022c22" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-wave`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.1" />
          <stop offset="45%" stopColor="#6ee7b7" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      {/* 3D tilted vitality pulse rings */}
      <g transform="translate(248 64)">
        <ellipse cx="0" cy="0" rx="88" ry="26" stroke="#34d399" strokeOpacity="0.22" strokeWidth="1.2" />
        <ellipse cx="0" cy="-6" rx="64" ry="20" stroke="#5eead4" strokeOpacity="0.3" strokeWidth="1.2" />
        <ellipse cx="0" cy="-12" rx="40" ry="13" fill="#10b981" fillOpacity="0.14" stroke="#a7f3d0" strokeOpacity="0.5" strokeWidth="1.2" />
        <ellipse cx="0" cy="-16" rx="18" ry="6" fill="#6ee7b7" fillOpacity="0.45" />
      </g>
      {/* Back depth ECG shadow wave */}
      <path
        d="M18 76 L156 76 L174 52 L192 94 L214 34 L234 86 L252 62 L270 76 L350 76"
        stroke="#0f766e"
        strokeOpacity="0.5"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Primary luminous ECG wave */}
      <path
        d="M18 68 L158 68 L176 44 L194 86 L216 24 L236 78 L254 54 L272 68 L350 68"
        stroke={`url(#${uid}-wave)`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Peak node */}
      <circle cx="216" cy="24" r="9" fill="#6ee7b7" fillOpacity="0.25" />
      <circle cx="216" cy="24" r="3.4" fill="#ecfdf5" />
    </svg>
  );
}

function SpaceArtwork({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="72%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#0284c7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-planet`} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="35%" stopColor="#38bdf8" />
          <stop offset="75%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#082f49" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.25" />
          <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      {/* Starfield depth layers */}
      {[
        [36, 22, 1.3, 0.7],
        [92, 48, 0.9, 0.45],
        [146, 20, 1.6, 0.85],
        [174, 86, 1.1, 0.55],
        [324, 24, 1.5, 0.8],
        [338, 78, 1, 0.5],
        [296, 98, 1.2, 0.65],
        [118, 92, 1.4, 0.5],
      ].map(([cx, cy, r, o], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#e0f2fe" fillOpacity={o} />
      ))}
      {/* Back orbital arc */}
      <g transform="translate(248 60) rotate(-14)">
        <ellipse cx="0" cy="0" rx="84" ry="20" stroke="#7dd3fc" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 5" />
        <path d="M-64 -2 A64 15 0 0 1 64 -2" stroke={`url(#${uid}-ring)`} strokeWidth="2.4" strokeOpacity="0.55" />
      </g>
      {/* 3D planet sphere */}
      <circle cx="248" cy="60" r="30" fill={`url(#${uid}-planet)`} />
      <circle cx="248" cy="60" r="30" fill="#082f49" fillOpacity="0.18" />
      {/* Front ring arc */}
      <g transform="translate(248 60) rotate(-14)">
        <path d="M-64 0 A64 15 0 0 0 64 0" stroke={`url(#${uid}-ring)`} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="52" cy="8" r="4.5" fill="#bae6fd" />
        <circle cx="52" cy="8" r="9" fill="#38bdf8" fillOpacity="0.22" />
      </g>
    </svg>
  );
}

function WorldArtwork({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="70%" cy="52%" r="54%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.4" />
          <stop offset="58%" stopColor="#b45309" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-sphere`} cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#d97706" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      {/* 3D wireframe meridian globe */}
      <g transform="translate(250 62)">
        <circle cx="0" cy="0" r="42" fill={`url(#${uid}-sphere)`} stroke="#fcd34d" strokeOpacity="0.48" strokeWidth="1.2" />
        <ellipse cx="0" cy="0" rx="22" ry="42" stroke="#fbbf24" strokeOpacity="0.34" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="38" ry="14" stroke="#fbbf24" strokeOpacity="0.28" strokeWidth="1" />
        <path d="M-42 0 H42 M-36 -20 H36 M-36 20 H36" stroke="#fde68a" strokeOpacity="0.25" strokeWidth="0.9" />
        {/* Signal arcs */}
        <path d="M-28 -10 Q0 -48 26 -14" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.88" />
        <path d="M-16 20 Q16 -12 34 8" stroke="#f59e0b" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.72" />
        {[
          [-28, -10],
          [26, -14],
          [-16, 20],
          [34, 8],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r="5.5" fill="#fbbf24" fillOpacity="0.26" />
            <circle cx={cx} cy={cy} r="2.2" fill="#fffbeb" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function IndiaArtwork({ uid }: { uid: string }) {
  const spokes = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 360 120" fill="none" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="70%" cy="50%" r="54%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.46" />
          <stop offset="52%" stopColor="#ea580c" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-green`} cx="82%" cy="80%" r="44%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#022c22" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fdba74" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#fff7ed" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#${uid}-glow)`} />
      <rect width="360" height="120" fill={`url(#${uid}-green)`} />
      {/* Subtle architectural perspective meridian lines */}
      <g stroke="#fed7aa" strokeOpacity="0.14" strokeWidth="1">
        <path d="M0 98 L360 98" />
        <path d="M40 120 L165 60" />
        <path d="M330 120 L250 60" />
      </g>
      {/* 3D concentric saffron/ivory/emerald chakra emblem */}
      <g transform="translate(248 60)">
        <ellipse cx="0" cy="0" rx="82" ry="24" transform="rotate(-14)" stroke="#fb923c" strokeOpacity="0.34" strokeWidth="1.2" />
        <ellipse cx="0" cy="0" rx="68" ry="20" transform="rotate(16)" stroke="#34d399" strokeOpacity="0.32" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="38" fill="#431407" fillOpacity="0.4" stroke={`url(#${uid}-ring)`} strokeWidth="2.2" />
        <circle cx="0" cy="0" r="28" stroke="#fed7aa" strokeOpacity="0.38" strokeWidth="0.9" strokeDasharray="3 4" />
        {spokes.map((deg) => (
          <line
            key={deg}
            x1="0"
            y1="0"
            x2="0"
            y2="-36"
            transform={`rotate(${deg})`}
            stroke="#ffedd5"
            strokeOpacity="0.58"
            strokeWidth="1.1"
          />
        ))}
        <circle cx="0" cy="0" r="7.5" fill="#fff7ed" fillOpacity="0.92" />
        <circle cx="0" cy="0" r="4" fill="#ea580c" />
        {/* Accent orbital nodes */}
        <circle cx="-62" cy="-12" r="3" fill="#fdba74" />
        <circle cx="64" cy="14" r="3" fill="#6ee7b7" />
      </g>
    </svg>
  );
}

export function BeatGraphic({
  category,
  variant = 'card',
  seed = 0,
  badgeText,
  className,
}: BeatGraphicProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const isCard = variant === 'card';
  const slot = isCard ? (((seed % 3) + 3) % 3) as 0 | 1 | 2 : 0;

  const heightClass =
    variant === 'hero'
      ? 'h-28 sm:h-32'
      : variant === 'spotlight'
        ? 'h-20 sm:h-24'
        : 'h-20';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative w-full overflow-hidden',
        SURFACE_CLASS[category][slot],
        heightClass,
        className,
      )}
    >
      {isCard && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(ellipse 56% 85% at ${SLOT_GLOW_POS[slot]}, ${SLOT_GLOW_COLOR[category]}, transparent 70%)`,
          }}
        />
      )}

      <motion.div
        initial={false}
        animate={prefersReducedMotion ? undefined : { y: [0, -2.5, 0] }}
        transition={{
          duration: 6.5,
          delay: isCard ? slot * 1.1 : 0,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={cn(
          'h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]',
          isCard && SLOT_FRAME_TRANSFORM[slot],
        )}
      >
        {category === 'ai' && <AiArtwork uid={uid} />}
        {category === 'cyber' && <CyberArtwork uid={uid} />}
        {category === 'health' && <HealthArtwork uid={uid} />}
        {category === 'space' && <SpaceArtwork uid={uid} />}
        {category === 'world' && <WorldArtwork uid={uid} />}
        {category === 'india' && <IndiaArtwork uid={uid} />}
      </motion.div>

      {/* Laminated glass reflection & crisp inner rims */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.04)_34%,transparent_52%)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/5" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/25" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/15" />

      {isCard && badgeText && (
        <span className="font-mono-label pointer-events-none absolute top-2.5 right-3 rounded-md border border-white/15 bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-white/80 backdrop-blur-xs">
          {badgeText}
        </span>
      )}

      {variant !== 'spotlight' && (
        <span className="font-mono-label pointer-events-none absolute bottom-2 left-3.5 text-[10px] font-semibold tracking-[0.12em] text-white/85 uppercase">
          {LABEL_TEXT[category]}
        </span>
      )}
    </div>
  );
}
