import { useCallback, useEffect, useRef, useState } from 'react';

export type PlaybackRate = 1 | 1.25 | 1.5;

export interface SpeechQueueItem {
  id: string;
  label: string;
  title: string;
  text: string;
  dotClass?: string;
}

const RATES: PlaybackRate[] = [1, 1.25, 1.5];

function checkSpeechSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Splits longer speech scripts into sentence-sized utterances so browser TTS
 * engines don't silently truncate or drop long paragraphs.
 */
function splitIntoChunks(text: string, maxChunkLen = 190): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const protectedText = cleaned
    .replace(/\b(U\.S|U\.K|E\.U)\./g, '$1<DOT>')
    .replace(
      /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\./g,
      '$1<DOT>',
    );

  const sentences = protectedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxChunkLen) {
      chunks.push(sentence);
      continue;
    }

    // Fallback split at word boundaries for very long sentences.
    const words = sentence.split(' ');
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxChunkLen && current) {
        chunks.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks;
}

function cancelSpeechCleanly() {
  if (!checkSpeechSupport()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  // Spec quirk: cancel() may not clear a paused queue in some browsers.
  if (typeof synth.resume === 'function') {
    synth.resume();
  }
}

export function useSpeechBrief() {
  const [isSupported] = useState<boolean>(checkSpeechSupport);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [rate, setRate] = useState<PlaybackRate>(1);
  const [queue, setQueue] = useState<SpeechQueueItem[]>([]);
  const [mode, setMode] = useState<'digest' | 'article' | null>(null);

  const sessionRef = useRef(0);
  const queueRef = useRef<SpeechQueueItem[]>([]);
  const chunksRef = useRef<string[]>([]);
  const chunkIndexRef = useRef(0);
  const rateRef = useRef<PlaybackRate>(1);
  const rateDirtyWhilePausedRef = useRef(false);
  const currentIndexRef = useRef(-1);
  const isPlayingRef = useRef(false);
  const isPausedRef = useRef(false);

  const resetState = useCallback(() => {
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentIndex(-1);
    setQueue([]);
    setMode(null);
    queueRef.current = [];
    chunksRef.current = [];
    chunkIndexRef.current = 0;
    currentIndexRef.current = -1;
    rateDirtyWhilePausedRef.current = false;
    isPlayingRef.current = false;
    isPausedRef.current = false;
  }, []);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    cancelSpeechCleanly();
    resetState();
  }, [resetState]);

  const speakChunkRef = useRef<
    (itemIndex: number, chunkIdx: number, sessionId: number, overrideRate?: PlaybackRate) => void
  >(() => {});

  const speakChunk = useCallback(
    (itemIndex: number, chunkIdx: number, sessionId: number, overrideRate?: PlaybackRate) => {
      if (!checkSpeechSupport() || sessionId !== sessionRef.current) return;

      const items = queueRef.current;
      if (itemIndex < 0 || itemIndex >= items.length) {
        resetState();
        return;
      }

      if (chunkIdx === 0 || currentIndexRef.current !== itemIndex) {
        chunksRef.current = splitIntoChunks(items[itemIndex].text);
      }

      const chunks = chunksRef.current;
      if (chunkIdx >= chunks.length) {
        if (itemIndex + 1 < items.length) {
          speakChunkRef.current(itemIndex + 1, 0, sessionId);
        } else {
          resetState();
        }
        return;
      }

      const utterance = new window.SpeechSynthesisUtterance(chunks[chunkIdx]);
      utterance.rate = overrideRate ?? rateRef.current;
      utterance.lang = 'en-US';

      currentIndexRef.current = itemIndex;
      chunkIndexRef.current = chunkIdx;
      setCurrentIndex(itemIndex);
      isPlayingRef.current = true;
      isPausedRef.current = false;
      rateDirtyWhilePausedRef.current = false;
      setIsPlaying(true);
      setIsPaused(false);

      const advance = () => {
        if (sessionId !== sessionRef.current) return;
        if (chunkIdx + 1 < chunksRef.current.length) {
          speakChunkRef.current(itemIndex, chunkIdx + 1, sessionId);
        } else if (itemIndex + 1 < queueRef.current.length) {
          speakChunkRef.current(itemIndex + 1, 0, sessionId);
        } else {
          resetState();
        }
      };

      utterance.onend = advance;
      utterance.onerror = (event) => {
        if (sessionId !== sessionRef.current) return;
        if (event.error === 'canceled' || event.error === 'interrupted') return;
        advance();
      };

      window.speechSynthesis.speak(utterance);
    },
    [resetState],
  );

  useEffect(() => {
    speakChunkRef.current = speakChunk;
  }, [speakChunk]);

  const playQueue = useCallback(
    (items: SpeechQueueItem[], nextMode: 'digest' | 'article' = 'digest') => {
      if (!checkSpeechSupport() || items.length === 0) return;

      sessionRef.current += 1;
      const sessionId = sessionRef.current;
      cancelSpeechCleanly();

      queueRef.current = items;
      chunksRef.current = [];
      chunkIndexRef.current = 0;
      rateDirtyWhilePausedRef.current = false;
      setQueue(items);
      setMode(nextMode);
      speakChunk(0, 0, sessionId);
    },
    [speakChunk],
  );

  const togglePlayPause = useCallback(() => {
    if (!checkSpeechSupport()) return;
    if (!isPlayingRef.current && !isPausedRef.current) return;

    const synth = window.speechSynthesis;
    if (isPausedRef.current || synth.paused) {
      if (rateDirtyWhilePausedRef.current) {
        sessionRef.current += 1;
        const sessionId = sessionRef.current;
        cancelSpeechCleanly();
        speakChunk(currentIndexRef.current, chunkIndexRef.current, sessionId, rateRef.current);
        return;
      }
      synth.resume();
      isPausedRef.current = false;
      isPlayingRef.current = true;
      setIsPaused(false);
      setIsPlaying(true);
    } else {
      synth.pause();
      isPausedRef.current = true;
      isPlayingRef.current = false;
      setIsPaused(true);
      setIsPlaying(false);
    }
  }, [speakChunk]);

  const cycleRate = useCallback(() => {
    const nextRate = RATES[(RATES.indexOf(rateRef.current) + 1) % RATES.length];
    rateRef.current = nextRate;
    setRate(nextRate);

    if (!checkSpeechSupport()) return;
    const idx = currentIndexRef.current;
    if (isPlayingRef.current && idx >= 0 && idx < queueRef.current.length) {
      sessionRef.current += 1;
      const sessionId = sessionRef.current;
      cancelSpeechCleanly();
      speakChunk(idx, chunkIndexRef.current, sessionId, nextRate);
    } else if (isPausedRef.current) {
      // Apply the new rate cleanly when playback resumes.
      rateDirtyWhilePausedRef.current = true;
    }
  }, [speakChunk]);

  useEffect(() => {
    if (!checkSpeechSupport()) return;

    const handleUnload = () => {
      cancelSpeechCleanly();
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      sessionRef.current += 1;
      cancelSpeechCleanly();
    };
  }, []);

  const currentItem =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  const isActive = isPlaying || isPaused;

  return {
    isSupported,
    isPlaying,
    isPaused,
    isActive,
    currentIndex,
    totalItems: queue.length,
    currentItem,
    activeId: currentItem?.id ?? null,
    rate,
    mode,
    playQueue,
    togglePlayPause,
    stop,
    cycleRate,
  };
}
