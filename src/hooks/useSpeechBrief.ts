import { useCallback, useEffect, useRef, useState } from 'react';
import { readStorageValue, writeStorageValue } from '@/lib/utils';

export type PlaybackRate = 1 | 1.25 | 1.5;

export interface NarratorVoice {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface SpeechQueueItem {
  id: string;
  label: string;
  title: string;
  text: string;
  dotClass?: string;
}

const RATES: PlaybackRate[] = [1, 1.25, 1.5];
const VOICE_STORAGE_KEY = 'axionbrief-voice';
const NATURAL_VOICE_RE =
  /\b(natural|neural|enhanced|premium|online|google|samantha|daniel|aria|jenny|sonia|neerja|prabhat)\b/i;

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

function getPreferredEnglishVoices(): NarratorVoice[] {
  if (!checkSpeechSupport()) return [];
  const raw = window.speechSynthesis.getVoices();
  if (!Array.isArray(raw) || raw.length === 0) return [];

  const seen = new Set<string>();
  const english = raw.filter((voice) => {
    if (!voice || !voice.voiceURI || seen.has(voice.voiceURI)) return false;
    if (!/^en([-_]|$)/i.test(voice.lang || '')) return false;
    seen.add(voice.voiceURI);
    return true;
  });

  const scoreVoice = (voice: SpeechSynthesisVoice): number => {
    const lang = (voice.lang || '').toLowerCase();
    let score = 0;
    if (lang.startsWith('en-us')) score += 4;
    else if (lang.startsWith('en-gb') || lang.startsWith('en-in')) score += 3;
    if (NATURAL_VOICE_RE.test(voice.name || '')) score += 3;
    if (voice.localService) score += 1;
    return score;
  };

  return english
    .sort((a, b) => scoreVoice(b) - scoreVoice(a) || a.name.localeCompare(b.name))
    .slice(0, 8)
    .map((voice) => ({
      voiceURI: voice.voiceURI,
      name: voice.name,
      lang: voice.lang,
      localService: voice.localService,
    }));
}

export function useSpeechBrief() {
  const [isSupported] = useState<boolean>(checkSpeechSupport);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [rate, setRate] = useState<PlaybackRate>(1);
  const [voices, setVoices] = useState<NarratorVoice[]>(() => getPreferredEnglishVoices());
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(
    () => readStorageValue(VOICE_STORAGE_KEY) ?? '',
  );
  const [queue, setQueue] = useState<SpeechQueueItem[]>([]);
  const [mode, setMode] = useState<'digest' | 'article' | null>(null);

  const sessionRef = useRef(0);
  const queueRef = useRef<SpeechQueueItem[]>([]);
  const chunksRef = useRef<string[]>([]);
  const chunkIndexRef = useRef(0);
  const rateRef = useRef<PlaybackRate>(1);
  const selectedVoiceURIRef = useRef<string>(selectedVoiceURI);
  const settingsDirtyWhilePausedRef = useRef(false);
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
    settingsDirtyWhilePausedRef.current = false;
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

      const targetURI = selectedVoiceURIRef.current;
      const chosenVoice = targetURI
        ? window.speechSynthesis.getVoices().find((v) => v.voiceURI === targetURI)
        : undefined;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }

      currentIndexRef.current = itemIndex;
      chunkIndexRef.current = chunkIdx;
      setCurrentIndex(itemIndex);
      isPlayingRef.current = true;
      isPausedRef.current = false;
      settingsDirtyWhilePausedRef.current = false;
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
      settingsDirtyWhilePausedRef.current = false;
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
      if (settingsDirtyWhilePausedRef.current) {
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
      settingsDirtyWhilePausedRef.current = true;
    }
  }, [speakChunk]);

  const selectVoice = useCallback(
    (voiceURI: string) => {
      selectedVoiceURIRef.current = voiceURI;
      setSelectedVoiceURI(voiceURI);
      writeStorageValue(VOICE_STORAGE_KEY, voiceURI);

      if (!checkSpeechSupport()) return;
      const idx = currentIndexRef.current;
      if (isPlayingRef.current && idx >= 0 && idx < queueRef.current.length) {
        sessionRef.current += 1;
        const sessionId = sessionRef.current;
        cancelSpeechCleanly();
        speakChunk(idx, chunkIndexRef.current, sessionId, rateRef.current);
      } else if (isPausedRef.current) {
        settingsDirtyWhilePausedRef.current = true;
      }
    },
    [speakChunk],
  );

  useEffect(() => {
    if (!checkSpeechSupport()) return;

    const handleVoicesChanged = () => {
      setVoices(getPreferredEnglishVoices());
    };

    const handleUnload = () => {
      cancelSpeechCleanly();
    };

    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
    }
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      }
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
    voices,
    selectedVoiceURI,
    mode,
    playQueue,
    togglePlayPause,
    stop,
    cycleRate,
    selectVoice,
  };
}
