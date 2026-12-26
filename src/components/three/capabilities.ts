import { readStorageValue, writeStorageValue } from '@/lib/utils';

export const THREE_PREF_STORAGE_KEY = 'axionbrief-3d';

interface NetworkInformationLike {
  saveData?: boolean;
}

export function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function hasFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: fine)').matches;
}

export function isConstrainedDevice(): boolean {
  if (typeof navigator === 'undefined') return true;
  if (
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 2
  ) {
    return true;
  }
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  if (connection?.saveData === true) {
    return true;
  }
  return false;
}

let cachedWebGLProbe: boolean | null = null;

export function canUseWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedWebGLProbe !== null) return cachedWebGLProbe;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { alpha: true, antialias: true }) ??
      canvas.getContext('webgl', { alpha: true, antialias: true }) ??
      canvas.getContext('experimental-webgl');
    if (!gl) {
      cachedWebGLProbe = false;
      return false;
    }
    const loseExt =
      'getExtension' in gl && typeof gl.getExtension === 'function'
        ? (gl.getExtension('WEBGL_lose_context') as { loseContext: () => void } | null)
        : null;
    loseExt?.loseContext();
    cachedWebGLProbe = true;
    return true;
  } catch {
    cachedWebGLProbe = false;
    return false;
  }
}

export function canUseThreeBanner(): boolean {
  if (isReducedMotionPreferred()) return false;
  if (isConstrainedDevice()) return false;
  return canUseWebGL();
}

export function readThreePreference(): boolean {
  const stored = readStorageValue(THREE_PREF_STORAGE_KEY);
  return stored !== 'false';
}

export function writeThreePreference(enabled: boolean): void {
  writeStorageValue(THREE_PREF_STORAGE_KEY, enabled ? 'true' : 'false');
}
