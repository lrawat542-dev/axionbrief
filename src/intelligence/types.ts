import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import type { SignalLabelKey, SignalScoreResult } from '@/lib/signalScore';

export interface ImpactFactor {
  label: string;
  points: number;
}

export type SignalTier = 'High Signal' | 'Elevated' | 'Standard';

export interface StorySignal {
  item: NewsItem;
  /** Unified 1.0–10.0 Signal Score (matches StoryCard, Hero, Snapshot, and QuickBriefDialog). */
  score: number;
  labelKey: SignalLabelKey;
  label: string;
  signal: SignalScoreResult;
  tier: SignalTier;
  factors: ImpactFactor[];
  entities: string[];
  crossBeatCount: number;
}

export interface CrossDomainConnection {
  id: string;
  storyA: NewsItem;
  storyB: NewsItem;
  sharedEntities: string[];
  similarity: number;
  strength: 'Strong' | 'Moderate';
  explanation: string;
}

export interface TrendEntry {
  entity: string;
  editions: number;
  totalMentions: number;
  beats: CategoryId[];
  trend: 'Recurring' | 'Rising' | 'New';
}

export interface EntityCountRecord {
  count: number;
  beats: CategoryId[];
}

export interface EditionSnapshot {
  key: string;
  dateLabel: string;
  editionNumber: string;
  recordedAt: number;
  storyCount: number;
  beatCounts: Partial<Record<CategoryId, number>>;
  entityCounts: Record<string, EntityCountRecord>;
}

export interface TrendSummary {
  available: boolean;
  editionCount: number;
  maxEditions: number;
  trends: TrendEntry[];
}

export type AskAxionIntent = 'top' | 'beat' | 'cross' | 'saved' | 'search';

export interface AskAxionCitation {
  item: NewsItem;
  isSaved: boolean;
  snippet: string;
  safeUrl: string | null;
}

export interface AskAxionAnswer {
  query: string;
  intent: AskAxionIntent;
  headline: string;
  summary: string;
  bullets: string[];
  citations: AskAxionCitation[];
  sufficient: boolean;
}
