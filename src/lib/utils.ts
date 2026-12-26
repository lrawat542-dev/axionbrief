import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { CategoryId, NewsItem } from '@/data/dailyBriefing';

export type GlassMode = 'clear' | 'frosted' | 'solid';
export type ReaderTextSize = 'normal' | 'large' | 'xl';

const VALID_CATEGORIES = new Set<CategoryId>([
  'ai',
  'cyber',
  'health',
  'space',
  'world',
  'india',
]);
const LEGACY_POSITIONAL_ID_RE = /^(ai|cyber|health|space|world|india)-\d+$/i;
const ABBREV_DOT_RE =
  /\b(U\.S|U\.K|E\.U|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\./g;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Splits a multi-sentence paragraph into its opening lead sentence and the
 * remainder, preserving common abbreviations. Single-sentence text returns
 * an empty lead so short summaries aren't entirely bolded.
 */
export function splitLeadSentence(text: string): { lead: string; rest: string } {
  const trimmed = text.trim();
  if (!trimmed) return { lead: '', rest: '' };

  const masked = trimmed.replace(ABBREV_DOT_RE, (match) => {
    // Replace dots with single null chars so indices stay 1:1 with `trimmed`.
    return match.replace(/\./g, '\u0000');
  });

  const match = /^([\s\S]*?[.!?])(?=\s+[\s\S])/.exec(masked);
  if (!match) {
    return { lead: '', rest: trimmed };
  }

  const endIdx = match[1].length;
  const lead = trimmed.slice(0, endIdx).trim();
  const rest = trimmed.slice(endIdx).trim();
  if (!lead || !rest) {
    return { lead: '', rest: trimmed };
  }

  return { lead, rest };
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isLegacyPositionalId(id: string): boolean {
  return LEGACY_POSITIONAL_ID_RE.test(id.trim());
}

export function readStorageValue(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function removeStorageValue(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors.
  }
}

export function readStoredStringArray(key: string): string[] {
  const stored = readStorageValue(key);
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function readSavedItems(key: string): NewsItem[] {
  const stored = readStorageValue(key);
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    const valid: NewsItem[] = [];
    const seenIds = new Set<string>();

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Partial<NewsItem>;
      if (typeof item.id !== 'string' || !item.id || isLegacyPositionalId(item.id)) {
        continue;
      }
      if (seenIds.has(item.id)) continue;
      if (typeof item.title !== 'string' || !item.title.trim()) continue;
      if (
        typeof item.category !== 'string' ||
        !VALID_CATEGORIES.has(item.category as CategoryId)
      ) {
        continue;
      }
      const safeUrl =
        typeof item.sourceUrl === 'string' ? sanitizeExternalUrl(item.sourceUrl) : null;
      if (!safeUrl) continue;

      seenIds.add(item.id);
      valid.push({
        id: item.id,
        category: item.category as CategoryId,
        title: item.title,
        summary: typeof item.summary === 'string' ? item.summary : '',
        keyTakeaways: Array.isArray(item.keyTakeaways)
          ? item.keyTakeaways.filter((t): t is string => typeof t === 'string')
          : [],
        sourceName: typeof item.sourceName === 'string' ? item.sourceName : 'Publisher',
        sourceUrl: safeUrl,
        ...(typeof item.author === 'string' && item.author.trim()
          ? { author: item.author.trim() }
          : {}),
        ...(typeof item.licenseName === 'string' && item.licenseName.trim()
          ? { licenseName: item.licenseName.trim() }
          : {}),
        ...(typeof item.licenseUrl === 'string' && sanitizeExternalUrl(item.licenseUrl)
          ? { licenseUrl: sanitizeExternalUrl(item.licenseUrl)! }
          : {}),
        publishedAt: typeof item.publishedAt === 'string' ? item.publishedAt : '',
        ...(typeof item.publishedAtIso === 'string'
          ? { publishedAtIso: item.publishedAtIso }
          : {}),
        readTime: typeof item.readTime === 'string' ? item.readTime : '2 min brief',
        impactLabel: typeof item.impactLabel === 'string' ? item.impactLabel : 'Brief',
        ...(item.weightage === 'high' || item.weightage === 'standard'
          ? { weightage: item.weightage }
          : {}),
        ...(typeof item.pinnedUntil === 'string' ? { pinnedUntil: item.pinnedUntil } : {}),
        ...(item.hi &&
        typeof item.hi === 'object' &&
        typeof item.hi.title === 'string' &&
        typeof item.hi.summary === 'string'
          ? {
              hi: {
                title: item.hi.title,
                summary: item.hi.summary,
                keyTakeaways: Array.isArray(item.hi.keyTakeaways)
                  ? item.hi.keyTakeaways.filter((t): t is string => typeof t === 'string')
                  : [],
                ...(Array.isArray(item.hi.fullContent)
                  ? {
                      fullContent: item.hi.fullContent.filter(
                        (p): p is string => typeof p === 'string',
                      ),
                    }
                  : {}),
                ...(typeof item.hi.impactLabel === 'string'
                  ? { impactLabel: item.hi.impactLabel }
                  : {}),
              },
            }
          : {}),
      });
    }

    return valid;
  } catch {
    return [];
  }
}

export function pruneOldReadKeys(prefix: string, maxAgeDays = 7, now = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const datePart = key.slice(prefix.length).trim();
      const parsedTime = Date.parse(datePart);
      if (Number.isNaN(parsedTime) || now - parsedTime > maxAgeMs) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}
