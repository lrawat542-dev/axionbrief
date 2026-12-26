import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { NarratorVoice, PlaybackRate, SpeechQueueItem } from '@/hooks/useSpeechBrief';
import { UI_COPY, type Language } from '@/i18n';
import { PauseIcon, PlayIcon, StopIcon } from '@/components/Icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AudioMiniPlayerProps {
  visible: boolean;
  currentItem: SpeechQueueItem | null;
  currentIndex: number;
  totalItems: number;
  isPlaying: boolean;
  isPaused: boolean;
  rate: PlaybackRate;
  voices: NarratorVoice[];
  selectedVoiceURI: string;
  lang: Language;
  onSelectVoice: (uri: string) => void;
  onCycleRate: () => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
}

function formatVoiceLabel(name: string): string {
  const cleaned = name
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s*-\s*English.*$/i, '')
    .trim();
  return cleaned || name;
}

const EQ_BARS = [
  { rest: 5, frames: [5, 16, 8, 14, 5], duration: 0.85 },
  { rest: 8, frames: [8, 18, 6, 15, 8], duration: 0.72 },
  { rest: 10, frames: [10, 19, 7, 17, 10], duration: 0.94 },
  { rest: 7, frames: [7, 15, 5, 18, 7], duration: 0.78 },
  { rest: 4, frames: [4, 13, 7, 12, 4], duration: 0.88 },
];

export function AudioMiniPlayer({
  visible,
  currentItem,
  currentIndex,
  totalItems,
  isPlaying,
  isPaused,
  rate,
  voices,
  selectedVoiceURI,
  lang,
  onSelectVoice,
  onCycleRate,
  onTogglePlayPause,
  onStop,
}: AudioMiniPlayerProps) {
  const t = UI_COPY[lang];
  const prefersReducedMotion = useReducedMotion();
  const isAnimatingEq = isPlaying && !isPaused && !prefersReducedMotion;

  return (
    <AnimatePresence>
      {visible && currentItem && (
        <motion.div
          key="audio-mini-player"
          role="region"
          aria-label={t.audioPlayerLabel}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed inset-x-0 bottom-[72px] z-40 px-3 md:bottom-4 md:px-4"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5 rounded-2xl border border-stone-700/90 bg-stone-950/95 px-3.5 py-2.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_40px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3 dark:border-slate-700 dark:bg-slate-900/95">
            {/* Compact 5-bar Motion Equalizer */}
            <div
              aria-hidden="true"
              className="hidden h-5 w-6 shrink-0 items-end justify-between gap-[2px] sm:flex"
            >
              {EQ_BARS.map((bar, idx) => (
                <motion.span
                  key={idx}
                  initial={false}
                  animate={{ height: isAnimatingEq ? bar.frames : bar.rest }}
                  transition={
                    isAnimatingEq
                      ? {
                          duration: bar.duration,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                  className={cn(
                    'w-[3px] rounded-full',
                    currentItem.dotClass ?? 'bg-indigo-400',
                    !isPlaying || isPaused ? 'opacity-45' : 'opacity-95',
                  )}
                />
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-stone-300">
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full sm:hidden',
                    currentItem.dotClass ?? 'bg-indigo-400',
                    isPlaying && !isPaused ? 'animate-pulse motion-reduce:animate-none' : 'opacity-60',
                  )}
                />
                <span className="font-mono-label truncate tracking-[0.06em] uppercase">
                  {totalItems > 1
                    ? `${currentIndex + 1} / ${totalItems} · ${currentItem.label}`
                    : currentItem.label}
                </span>
                {isPaused && (
                  <span className="hidden rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-300 sm:inline">
                    {t.paused}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs font-medium text-stone-100 sm:text-sm">
                {currentItem.title}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {voices.length > 1 && (
                <select
                  aria-label={t.narratorVoice}
                  value={selectedVoiceURI}
                  onChange={(e) => onSelectVoice(e.target.value)}
                  className="hidden max-w-[130px] cursor-pointer truncate rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium text-slate-200 transition hover:border-slate-600 focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:outline-none sm:block"
                >
                  <option value="">{t.defaultVoice}</option>
                  {voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {formatVoiceLabel(voice.name)}
                    </option>
                  ))}
                </select>
              )}

              <Button
                variant="player"
                size="sm"
                onClick={onCycleRate}
                aria-label={t.playbackSpeedAria(rate)}
                title={t.playbackSpeedTitle}
                className="font-mono-label rounded-lg px-2 sm:px-2.5"
              >
                {rate}x
              </Button>

              <Button
                size="icon"
                onClick={onTogglePlayPause}
                aria-label={isPlaying ? t.pauseAudioAria : t.resumeAudioAria}
                className="bg-indigo-600 hover:bg-indigo-500"
              >
                {isPlaying ? (
                  <PauseIcon className="h-4 w-4" />
                ) : (
                  <PlayIcon className="h-4 w-4" />
                )}
              </Button>

              <Button
                variant="player"
                size="icon"
                onClick={onStop}
                aria-label={t.stopAudio}
              >
                <StopIcon className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
