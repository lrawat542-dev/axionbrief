import type { CategoryId, NewsItem } from '@/data/dailyBriefing';

export type SignalLabelKey =
  | 'futureDefining'
  | 'highSignal'
  | 'worthKnowing'
  | 'routine'
  | 'lowSignal';

export type SignalReasonKey =
  | 'beatBase'
  | 'breakthrough'
  | 'policyRisk'
  | 'researchUpgrade'
  | 'lowSignalTopic'
  | 'officialSource'
  | 'publishedToday'
  | 'publishedYesterday'
  | 'older3Days'
  | 'older7Days';

export interface SignalReason {
  key: SignalReasonKey;
  delta: number;
  label: string;
  beat?: CategoryId;
  matched?: string;
}

export interface SignalScoreResult {
  score: number;
  labelKey: SignalLabelKey;
  label: string;
  reasons: SignalReason[];
}

const BEAT_BASE_SCORE: Record<CategoryId, { score: number; label: string }> = {
  ai: { score: 6.5, label: 'AI beat' },
  cyber: { score: 6.0, label: 'Cyber beat' },
  space: { score: 5.5, label: 'Space beat' },
  health: { score: 5.5, label: 'Health beat' },
  world: { score: 5.0, label: 'World beat' },
  india: { score: 5.0, label: 'India beat' },
};

const BREAKTHROUGH_RE =
  /\b(breakthrough|first[- ]ever|record|launch of new model|agi|quantum|cure|vaccine approval|(?:moon|mars)\s+mission)\b/i;

const POLICY_RISK_RE =
  /\b(regulation|law|ban|policy|election|war|treaty|vulnerability actively exploited|actively exploited|zero[- ]day|ransomware)\b/i;

const RESEARCH_UPGRADE_RE =
  /\b(research|study|trial|funding|partnership|upgrade)\b/i;

const LOW_SIGNAL_RE =
  /\b(opinion|review|rumor|speculation|celebrity|sports entertainment|routine update)\b/i;

const OFFICIAL_SOURCE_RE =
  /\b(nasa|esa|cisa|uk ncsc|ncsc|nist|who|un\b|united nations|rbi|government|gov|plos|arxiv|peer[- ]reviewed)\b/i;

const DAY_MS = 24 * 60 * 60 * 1000;

export function getSignalLabel(labelKey: SignalLabelKey): string {
  switch (labelKey) {
    case 'futureDefining':
      return 'Future-defining';
    case 'highSignal':
      return 'High signal';
    case 'worthKnowing':
      return 'Worth knowing';
    case 'routine':
      return 'Routine';
    case 'lowSignal':
      return 'Low signal';
  }
}

export function getSignalLabelKey(score: number): SignalLabelKey {
  if (score >= 8.5) return 'futureDefining';
  if (score >= 7.0) return 'highSignal';
  if (score >= 5.5) return 'worthKnowing';
  if (score >= 4.0) return 'routine';
  return 'lowSignal';
}

/** Single helper if any internal ranker needs an integer representation of the 1–10 score. */
export function getSignalRankInt(score: number): number {
  return Math.round(score * 10);
}

function getUtcDayDiff(publishedMs: number, referenceMs: number): number {
  const pubDate = new Date(publishedMs);
  const refDate = new Date(referenceMs);
  const pubUtc = Date.UTC(
    pubDate.getUTCFullYear(),
    pubDate.getUTCMonth(),
    pubDate.getUTCDate(),
  );
  const refUtc = Date.UTC(
    refDate.getUTCFullYear(),
    refDate.getUTCMonth(),
    refDate.getUTCDate(),
  );
  return Math.max(0, Math.round((refUtc - pubUtc) / DAY_MS));
}

function formatMatchedTerm(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Pure, deterministic, explainable 1.0–10.0 Signal Score.
 * Never inflates scores from text length or briefing depth.
 */
export function computeSignalScore(
  story: NewsItem,
  referenceMs?: number,
): SignalScoreResult {
  const base = BEAT_BASE_SCORE[story.category];
  let total = base.score;
  const reasons: SignalReason[] = [
    {
      key: 'beatBase',
      delta: base.score,
      label: base.label,
      beat: story.category,
    },
  ];

  const text = `${story.title} ${story.summary}`;

  const breakthroughMatch = BREAKTHROUGH_RE.exec(text);
  if (breakthroughMatch) {
    total += 1.5;
    reasons.push({
      key: 'breakthrough',
      delta: 1.5,
      label: `${formatMatchedTerm(breakthroughMatch[0])} keyword`,
      matched: breakthroughMatch[0].toLowerCase(),
    });
  }

  const policyMatch = POLICY_RISK_RE.exec(text);
  if (policyMatch) {
    total += 1.0;
    reasons.push({
      key: 'policyRisk',
      delta: 1.0,
      label: `${formatMatchedTerm(policyMatch[0])} keyword`,
      matched: policyMatch[0].toLowerCase(),
    });
  }

  const researchMatch = RESEARCH_UPGRADE_RE.exec(text);
  if (researchMatch) {
    total += 0.5;
    reasons.push({
      key: 'researchUpgrade',
      delta: 0.5,
      label: `${formatMatchedTerm(researchMatch[0])} keyword`,
      matched: researchMatch[0].toLowerCase(),
    });
  }

  const lowMatch = LOW_SIGNAL_RE.exec(text);
  if (lowMatch) {
    total -= 1.0;
    reasons.push({
      key: 'lowSignalTopic',
      delta: -1.0,
      label: `${formatMatchedTerm(lowMatch[0])} indicator`,
      matched: lowMatch[0].toLowerCase(),
    });
  }

  const authorityText = `${story.sourceName} ${story.licenseName ?? ''}`;
  if (OFFICIAL_SOURCE_RE.test(authorityText)) {
    total += 0.5;
    reasons.push({
      key: 'officialSource',
      delta: 0.5,
      label: 'Official source',
    });
  }

  if (typeof referenceMs === 'number' && story.publishedAtIso) {
    const pubMs = Date.parse(story.publishedAtIso);
    if (Number.isFinite(pubMs)) {
      const diffDays = getUtcDayDiff(pubMs, referenceMs);
      if (diffDays === 0) {
        total += 0.5;
        reasons.push({
          key: 'publishedToday',
          delta: 0.5,
          label: 'Published today',
        });
      } else if (diffDays === 1) {
        reasons.push({
          key: 'publishedYesterday',
          delta: 0,
          label: 'Published yesterday',
        });
      } else if (diffDays >= 7) {
        total -= 1.0;
        reasons.push({
          key: 'older7Days',
          delta: -1.0,
          label: '7+ days old',
        });
      } else if (diffDays >= 3) {
        total -= 0.5;
        reasons.push({
          key: 'older3Days',
          delta: -0.5,
          label: '3+ days old',
        });
      }
    }
  }

  const clamped = Math.max(1.0, Math.min(10.0, total));
  const score = Math.round(clamped * 10) / 10;
  const labelKey = getSignalLabelKey(score);

  return {
    score,
    labelKey,
    label: getSignalLabel(labelKey),
    reasons,
  };
}
