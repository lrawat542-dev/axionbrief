import {
  Bookmark,
  Brain,
  ExternalLink,
  Globe,
  Headphones,
  HeartPulse,
  Landmark,
  Moon,
  Pause,
  Play,
  Rocket,
  Search,
  ShieldAlert,
  Square,
  Sun,
  X,
} from 'lucide-react';
import type { CategoryId } from '@/data/dailyBriefing';

export function AxionLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="axionBrandGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id="axionDotGrad" x1="40" y1="10" x2="54" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#axionBrandGrad)" />
      <path d="M32 13L49 49H40.8L37.4 41.2H26.6L23.2 49H15L32 13Z" fill="white" />
      <path d="M32 23.8L29.1 34.6H34.9L32 23.8Z" fill="url(#axionBrandGrad)" />
      <circle cx="48" cy="16" r="4.5" fill="url(#axionDotGrad)" />
    </svg>
  );
}

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: CategoryId;
  className?: string;
}) {
  switch (category) {
    case 'ai':
      return <Brain className={className} aria-hidden="true" />;
    case 'cyber':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'health':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'space':
      return <Rocket className={className} aria-hidden="true" />;
    case 'world':
      return <Globe className={className} aria-hidden="true" />;
    case 'india':
      return <Landmark className={className} aria-hidden="true" />;
  }
}

export function SearchIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Search className={className} aria-hidden="true" />;
}

export function SunIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Sun className={className} aria-hidden="true" />;
}

export function MoonIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Moon className={className} aria-hidden="true" />;
}

export function BookmarkIcon({
  filled = false,
  className = 'w-4 h-4',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <Bookmark
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
    />
  );
}

export function ExternalLinkIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <ExternalLink className={className} aria-hidden="true" />;
}

export function CloseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return <X className={className} aria-hidden="true" />;
}

export function HeadphonesIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Headphones className={className} aria-hidden="true" />;
}

export function PlayIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Play className={className} fill="currentColor" aria-hidden="true" />;
}

export function PauseIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Pause className={className} fill="currentColor" aria-hidden="true" />;
}

export function StopIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return <Square className={className} fill="currentColor" aria-hidden="true" />;
}
