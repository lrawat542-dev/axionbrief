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
  | 'keywordCap'
  | 'lowSignalTopic'
  | 'officialSource'
  | 'establishedSource'
  | 'crossBeat'
  | 'publishedToday'
  | 'publishedYesterday'
  | 'older3Days'
  | 'older7Days'
  | 'scaleClamp';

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
  ai: { score: 5.5, label: 'AI beat' },
  cyber: { score: 5.2, label: 'Cyber beat' },
  space: { score: 4.8, label: 'Space beat' },
  health: { score: 4.8, label: 'Health beat' },
  world: { score: 4.5, label: 'World beat' },
  india: { score: 4.5, label: 'India beat' },
};

const BREAKTHROUGH_RE =
  /\b(breakthrough|first[- ]ever|record|frontier model|agi|quantum|cure|(?:moon|mars)\s+landing)\b/i;

const POLICY_RISK_RE =
  /\b(launch(?:es|ed)?|release(?:s|d)?|approval|law|ban|treaty|zero[- ]day|actively exploited)\b/i;

const RESEARCH_UPGRADE_RE =
  /\b(study|trial|funding|partnership)\b/i;

const LOW_SIGNAL_RE =
  /\b(opinion|rumor|speculation|celebrity|routine update)\b/i;

const OFFICIAL_SOURCE_RE =
  /\b(nasa|esa|cisa|uk ncsc|ncsc|nist|who|un\b|united nations|rbi|government|gov|plos|arxiv|peer[- ]reviewed)\b/i;

const ESTABLISHED_SOURCE_RE =
  /\b(global voices|dd news|reuters|ap news|bbc|guardian|bloomberg|prasar bharati)\b/i;

const CROSS_BEAT_PATTERNS: Array<{ beat: CategoryId; label: string; re: RegExp }> = [
  {
    beat: 'ai',
    label: 'AI',
    re: /\b(ai|artificial intelligence|machine learning|llm|language model|neural)\b/i,
  },
  {
    beat: 'cyber',
    label: 'Cyber',
    re: /\b(cyber|cybersecurity|ransomware|zero[- ]day|malware|vulnerability|encryption|cisa|ncsc)\b/i,
  },
  {
    beat: 'space',
    label: 'Space',
    re: /\b(spacecraft|orbit(?:al)?|satellite|rocket|moon|mars|asteroid|telescope|nasa|esa|isro)\b/i,
  },
  {
    beat: 'health',
    label: 'Health',
    re: /\b(health|medical|vaccine|clinical|disease|cancer|diabetes|protein|dna|hospital|who|plos)\b/i,
  },
  {
    beat: 'world',
    label: 'World',
    re: /\b(treaty|ceasefire|diplomacy|climate|sanctions|united nations|humanitarian|global)\b/i,
  },
  {
    beat: 'india',
    label: 'India',
    re: /\b(india|indian|isro|rbi|new delhi|viksit bharat|lok sabha|parliament)\b/i,
  },
];

const POSITIVE_KEYWORD_CAP = 3.0;
const DAY_MS = 24 * 60 * 60 * 1000;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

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
 * Displayed signed deltas in `reasons[]` always sum strictly to `score`.
 */
export function computeSignalScore(
  story: NewsItem,
  referenceMs?: number,
): SignalScoreResult {
  const base = BEAT_BASE_SCORE[story.category];
  const reasons: SignalReason[] = [
    {
      key: 'beatBase',
      delta: base.score,
      label: base.label,
      beat: story.category,
    },
  ];

  const text = `${story.title} ${story.summary}`;
  let positiveKeywords = 0;

  const breakthroughMatch = BREAKTHROUGH_RE.exec(text);
  if (breakthroughMatch) {
    positiveKeywords = round1(positiveKeywords + 2.0);
    reasons.push({
      key: 'breakthrough',
      delta: 2.0,
      label: `${formatMatchedTerm(breakthroughMatch[0])} keyword`,
      matched: breakthroughMatch[0].toLowerCase(),
    });
  }

  const policyMatch = POLICY_RISK_RE.exec(text);
  if (policyMatch) {
    positiveKeywords = round1(positiveKeywords + 1.2);
    reasons.push({
      key: 'policyRisk',
      delta: 1.2,
      label: `${formatMatchedTerm(policyMatch[0])} keyword`,
      matched: policyMatch[0].toLowerCase(),
    });
  }

  const researchMatch = RESEARCH_UPGRADE_RE.exec(text);
  if (researchMatch) {
    positiveKeywords = round1(positiveKeywords + 0.6);
    reasons.push({
      key: 'researchUpgrade',
      delta: 0.6,
      label: `${formatMatchedTerm(researchMatch[0])} keyword`,
      matched: researchMatch[0].toLowerCase(),
    });
  }

  if (positiveKeywords > POSITIVE_KEYWORD_CAP) {
    const capAdjustment = round1(POSITIVE_KEYWORD_CAP - positiveKeywords);
    reasons.push({
      key: 'keywordCap',
      delta: capAdjustment,
      label: 'Positive keyword cap (+3.0 max)',
    });
  }

  const lowMatch = LOW_SIGNAL_RE.exec(text);
  if (lowMatch) {
    reasons.push({
      key: 'lowSignalTopic',
      delta: -1.2,
      label: `${formatMatchedTerm(lowMatch[0])} indicator`,
      matched: lowMatch[0].toLowerCase(),
    });
  }

  const authorityText = `${story.sourceName} ${story.licenseName ?? ''}`;
  if (OFFICIAL_SOURCE_RE.test(authorityText)) {
    reasons.push({
      key: 'officialSource',
      delta: 0.7,
      label: 'Official / primary source',
    });
  } else if (ESTABLISHED_SOURCE_RE.test(authorityText)) {
    reasons.push({
      key: 'establishedSource',
      delta: 0.3,
      label: 'Established publisher',
    });
  }

  // Cross-beat bonus: award +0.5 when story text clearly spans >= 2 distinct beats.
  const matchedOtherBeat = CROSS_BEAT_PATTERNS.find(
    (entry) => entry.beat !== story.category && entry.re.test(text),
  );
  if (matchedOtherBeat) {
    const ownLabel =
      CROSS_BEAT_PATTERNS.find((entry) => entry.beat === story.category)?.label ??
      story.category;
    reasons.push({
      key: 'crossBeat',
      delta: 0.5,
      label: `Cross-beat (${ownLabel} + ${matchedOtherBeat.label})`,
      matched: `${ownLabel} + ${matchedOtherBeat.label}`,
    });
  }

  if (typeof referenceMs === 'number' && story.publishedAtIso) {
    const pubMs = Date.parse(story.publishedAtIso);
    if (Number.isFinite(pubMs)) {
      const diffDays = getUtcDayDiff(pubMs, referenceMs);
      if (diffDays === 0) {
        reasons.push({
          key: 'publishedToday',
          delta: 0.6,
          label: 'Published today',
        });
      } else if (diffDays === 1) {
        reasons.push({
          key: 'publishedYesterday',
          delta: 0.2,
          label: 'Published yesterday',
        });
      } else if (diffDays >= 7) {
        reasons.push({
          key: 'older7Days',
          delta: -0.8,
          label: '7+ days old',
        });
      } else if (diffDays >= 3) {
        reasons.push({
          key: 'older3Days',
          delta: -0.4,
          label: '3+ days old',
        });
      }
    }
  }

  const rawTotal = round1(reasons.reduce((sum, r) => sum + r.delta, 0));
  const score = round1(Math.max(1.0, Math.min(10.0, rawTotal)));
  if (score !== rawTotal) {
    reasons.push({
      key: 'scaleClamp',
      delta: round1(score - rawTotal),
      label: score === 10.0 ? 'Capped at 10.0 max' : 'Floored at 1.0 min',
    });
  }

  const labelKey = getSignalLabelKey(score);

  return {
    score,
    labelKey,
    label: getSignalLabel(labelKey),
    reasons,
  };
}
