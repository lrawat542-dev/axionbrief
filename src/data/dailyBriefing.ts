export type CategoryId = 'ai' | 'cyber' | 'health' | 'space' | 'world' | 'india';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  tagline: string;
  badgeClass: string;
  dotClass: string;
  borderAccentClass: string;
}

export interface LocalizedNewsContent {
  title: string;
  summary: string;
  keyTakeaways: string[];
  fullContent?: string[];
  impactLabel?: string;
  sourceHash?: string;
}

export interface NewsItem {
  id: string;
  category: CategoryId;
  title: string;
  summary: string;
  fullContent?: string[];
  keyTakeaways: string[];
  sourceName: string;
  sourceUrl: string;
  author?: string;
  licenseName?: string;
  licenseUrl?: string;
  publishedAt: string;
  publishedAtIso?: string;
  readTime: string;
  impactLabel: string;
  featured?: boolean;
  weightage?: 'high' | 'standard';
  pinnedUntil?: string;
  hi?: LocalizedNewsContent;
}

export interface DailyEdition {
  editionId?: string;
  dateLabel: string;
  editionNumber: string;
  updatedAt: string;
  items: NewsItem[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'ai',
    label: 'AI Developments',
    shortLabel: 'AI',
    tagline: 'Frontier models, robotics, policy & research',
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
    dotClass: 'bg-violet-500',
    borderAccentClass: 'bg-violet-500',
  },
  {
    id: 'cyber',
    label: 'Cyber Threats & Security',
    shortLabel: 'Cyber',
    tagline: 'Zero-days, CISA alerts, encryption & defense',
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
    dotClass: 'bg-rose-500',
    borderAccentClass: 'bg-rose-500',
  },
  {
    id: 'health',
    label: 'Health & Fitness',
    shortLabel: 'Health',
    tagline: 'Longevity, clinical studies & exercise science',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
    borderAccentClass: 'bg-emerald-500',
  },
  {
    id: 'space',
    label: 'Space',
    shortLabel: 'Space',
    tagline: 'Launches, ISS missions & deep-space astronomy',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    borderAccentClass: 'bg-sky-500',
  },
  {
    id: 'world',
    label: 'World News',
    shortLabel: 'World',
    tagline: 'Global diplomacy, maritime security & policy',
    badgeClass:
      'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
    dotClass: 'bg-amber-500',
    borderAccentClass: 'bg-amber-500',
  },
  {
    id: 'india',
    label: 'India News',
    shortLabel: 'India',
    tagline: 'National policy, governance & civic dispatches',
    badgeClass:
      'bg-orange-100 text-orange-900 dark:bg-orange-500/15 dark:text-orange-300',
    dotClass: 'bg-orange-600 dark:bg-orange-500',
    borderAccentClass: 'bg-orange-500',
  },
];

export const EMPTY_EDITION: DailyEdition = {
  editionId: '',
  dateLabel: '',
  editionNumber: '',
  updatedAt: '',
  items: [],
};

export function readEmbeddedEdition(): DailyEdition {
  if (typeof document === 'undefined') return EMPTY_EDITION;
  try {
    const el = document.getElementById('axionbrief-edition');
    if (!el || !el.textContent) return EMPTY_EDITION;
    const parsed = JSON.parse(el.textContent) as Partial<DailyEdition>;
    if (!parsed || !Array.isArray(parsed.items)) return EMPTY_EDITION;
    return {
      editionId: typeof parsed.editionId === 'string' ? parsed.editionId : '',
      dateLabel: typeof parsed.dateLabel === 'string' ? parsed.dateLabel : '',
      editionNumber: typeof parsed.editionNumber === 'string' ? parsed.editionNumber : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      items: parsed.items,
    };
  } catch {
    return EMPTY_EDITION;
  }
}

export type EditionFetchResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'stale'; editionId: string }
  | { status: 'error' };

export async function fetchFullEnglishContents(
  expectedEditionId: string,
): Promise<EditionFetchResult<Record<string, string[]>>> {
  if (!expectedEditionId || typeof fetch !== 'function') return { status: 'error' };
  try {
    const res = await fetch('./data/edition-full.json', { cache: 'no-cache' });
    if (!res.ok) return { status: 'error' };
    const data = (await res.json()) as {
      editionId?: string;
      fullContents?: Record<string, string[]>;
    };
    if (!data || typeof data.editionId !== 'string' || !data.fullContents) {
      return { status: 'error' };
    }
    if (data.editionId !== expectedEditionId) {
      return { status: 'stale', editionId: data.editionId };
    }
    return { status: 'ok', data: data.fullContents };
  } catch {
    return { status: 'error' };
  }
}

export async function fetchHindiTranslations(
  expectedEditionId: string,
): Promise<EditionFetchResult<Record<string, LocalizedNewsContent>>> {
  if (!expectedEditionId || typeof fetch !== 'function') return { status: 'error' };
  try {
    const res = await fetch('./data/edition-hi.json', { cache: 'no-cache' });
    if (!res.ok) return { status: 'error' };
    const data = (await res.json()) as {
      editionId?: string;
      translations?: Record<string, LocalizedNewsContent>;
    };
    if (!data || typeof data.editionId !== 'string' || !data.translations) {
      return { status: 'error' };
    }
    if (data.editionId !== expectedEditionId) {
      return { status: 'stale', editionId: data.editionId };
    }
    return { status: 'ok', data: data.translations };
  } catch {
    return { status: 'error' };
  }
}
