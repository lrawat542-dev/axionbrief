import { Check, Copy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { HeadphonesIcon, PauseIcon, PlayIcon } from '@/components/Icons';
import { Button } from '@/components/ui/button';

interface AudioBriefCtaProps {
  speechSupported: boolean;
  isDigestActive: boolean;
  isSpeechPlaying: boolean;
  copied: boolean;
  onListenDigest: () => void;
  onCopyDigest: () => void;
}

export function AudioBriefCta({
  speechSupported,
  isDigestActive,
  isSpeechPlaying,
  copied,
  onListenDigest,
  onCopyDigest,
}: AudioBriefCtaProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="Daily audio edition"
      className="relative mt-14 overflow-hidden rounded-3xl border border-indigo-300/20 bg-gradient-to-r from-[#0f172a] via-[#1e2952] to-[#1e1b4b] p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_22px_50px_-20px_rgba(15,23,42,0.5)] sm:p-8"
    >
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={prefersReducedMotion ? undefined : { opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-16 -right-12 h-72 w-96 rounded-full bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.22),rgba(168,85,247,0.14)_40%,rgba(34,211,238,0.14)_70%,transparent_85%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-sky-400/15 blur-3xl"
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono-label text-[11px] font-semibold tracking-[0.14em] text-indigo-300 uppercase">
            Daily Audio Edition
          </p>
          <h2 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Short on time? Hear all 6 beats in 2 minutes.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
            Hands-free browser audio covering today&apos;s top signal across AI, Cyber
            Security, Health, Space, World, and India News.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          {speechSupported && (
            <Button
              variant="ghost"
              size="lg"
              aria-pressed={isDigestActive && isSpeechPlaying}
              onClick={onListenDigest}
              className="bg-white text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_18px_-6px_rgba(15,23,42,0.45)] hover:bg-indigo-50 hover:text-slate-950 focus-visible:ring-indigo-300 focus-visible:ring-offset-[#1e2952]"
            >
              {isDigestActive ? (
                isSpeechPlaying ? (
                  <PauseIcon className="h-4 w-4" />
                ) : (
                  <PlayIcon className="h-4 w-4" />
                )
              ) : (
                <HeadphonesIcon className="h-4 w-4" />
              )}
              {isDigestActive
                ? isSpeechPlaying
                  ? 'Pause Brief'
                  : 'Resume Brief'
                : 'Listen to 6-Beat Brief'}
            </Button>
          )}

          <Button
            variant="ghost"
            size="lg"
            onClick={onCopyDigest}
            className="border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/15 hover:text-white focus-visible:ring-indigo-300 focus-visible:ring-offset-[#1e2952]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Daily Digest
              </>
            )}
          </Button>
        </div>
      </div>
    </section>
  );
}
