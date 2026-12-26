import type { NewsItem } from '@/data/dailyBriefing';
import { extractEntities } from './textAnalysis';
import type { CrossDomainConnection, ImpactFactor, StorySignal } from './types';

const URGENCY_SIGNALS: Array<{ pattern: RegExp; points: number; label: string }> = [
  {
    pattern: /\bactive(?:ly)?\s+exploit(?:ed|ing|ation)\b|\bknown exploited\b/i,
    points: 14,
    label: 'Active exploitation alert',
  },
  {
    pattern: /\bzero[- ]day\b|\bcve-\d{4}-\d+\b/i,
    points: 10,
    label: 'CVE / zero-day signal',
  },
  {
    pattern: /\bransomware\b|\bbreach\b|\bemergency\b|\bcrisis\b|\boutbreak\b/i,
    points: 9,
    label: 'High-risk event',
  },
  {
    pattern: /\bceasefire\b|\btreaty\b|\bsanctions?\b|\bsummit\b|\bwar\b|\bconflict\b/i,
    points: 9,
    label: 'Policy / geopolitical shift',
  },
  {
    pattern: /\bbreakthrough\b|\bclinical trial\b|\bconference\b|\bdeal(?:s)?\b|\bagreement\b/i,
    points: 6,
    label: 'Major milestone / policy',
  },
  {
    pattern: /\bcritical\b|\bwarning\b|\balert(?:s)?\b|\blaunch(?:es|ed)?\b|\bmission\b/i,
    points: 5,
    label: 'Urgency / operational signal',
  },
];

const HOUR_MS = 60 * 60 * 1000;

function scoreRecency(publishedAtIso: string | undefined, nowMs: number): ImpactFactor | null {
  if (!publishedAtIso) return null;
  const pubMs = Date.parse(publishedAtIso);
  if (Number.isNaN(pubMs)) return null;
  const ageHours = Math.max(0, (nowMs - pubMs) / HOUR_MS);

  if (ageHours <= 12) return { label: 'Published ≤ 12h ago', points: 20 };
  if (ageHours <= 24) return { label: 'Published ≤ 24h ago', points: 16 };
  if (ageHours <= 48) return { label: 'Published ≤ 48h ago', points: 12 };
  if (ageHours <= 72) return { label: 'Published ≤ 72h ago', points: 8 };
  if (ageHours <= 7 * 24) return { label: 'Published within 7d', points: 4 };
  return null;
}

function scoreBriefingDepth(item: NewsItem): ImpactFactor {
  const paragraphs = item.fullContent?.length ?? 0;
  const fullChars = (item.fullContent ?? []).join(' ').length;
  const hasTakeaways = (item.keyTakeaways?.length ?? 0) > 0;

  let points = 2;
  let label = 'Headline summary';
  if (paragraphs >= 4 && fullChars >= 1400) {
    points = 14;
    label = 'In-depth brief';
  } else if (paragraphs >= 2 && fullChars >= 500) {
    points = 10;
    label = 'Multi-paragraph brief';
  } else if (item.summary.length >= 140) {
    points = 6;
    label = 'Standard summary';
  }

  if (hasTakeaways) {
    points = Math.min(16, points + 2);
  }
  return { label, points };
}

export function scoreAllStories(
  items: NewsItem[],
  connections: CrossDomainConnection[],
  nowMs = Date.now(),
): StorySignal[] {
  // Count distinct connected beats per story ID.
  const connectedBeatsById = new Map<string, Set<string>>();
  for (const conn of connections) {
    let setA = connectedBeatsById.get(conn.storyA.id);
    if (!setA) {
      setA = new Set<string>();
      connectedBeatsById.set(conn.storyA.id, setA);
    }
    setA.add(conn.storyB.category);

    let setB = connectedBeatsById.get(conn.storyB.id);
    if (!setB) {
      setB = new Set<string>();
      connectedBeatsById.set(conn.storyB.id, setB);
    }
    setB.add(conn.storyA.category);
  }

  const signals: StorySignal[] = items.map((item) => {
    const factors: ImpactFactor[] = [];
    const text = `${item.title}. ${item.summary}`;

    if (item.weightage === 'high') {
      factors.push({ label: '24h High-Impact Pin', points: 26 });
    }

    let urgencyPoints = 0;
    const matchedUrgencyLabels = new Set<string>();
    for (const signal of URGENCY_SIGNALS) {
      if (signal.pattern.test(text) && !matchedUrgencyLabels.has(signal.label)) {
        const room = 22 - urgencyPoints;
        if (room <= 0) break;
        const awarded = Math.min(signal.points, room);
        urgencyPoints += awarded;
        matchedUrgencyLabels.add(signal.label);
        factors.push({ label: signal.label, points: awarded });
      }
    }

    const recencyFactor = scoreRecency(item.publishedAtIso, nowMs);
    if (recencyFactor) {
      factors.push(recencyFactor);
    }

    const crossBeatCount = connectedBeatsById.get(item.id)?.size ?? 0;
    if (crossBeatCount > 0) {
      factors.push({
        label: `Links ${crossBeatCount} other ${crossBeatCount === 1 ? 'beat' : 'beats'}`,
        points: Math.min(16, crossBeatCount * 6),
      });
    }

    factors.push(scoreBriefingDepth(item));

    const rawSum = factors.reduce((sum, f) => sum + f.points, 0);
    const score = Math.max(0, Math.min(100, Math.round(rawSum)));
    const tier = score >= 65 ? 'High Signal' : score >= 42 ? 'Elevated' : 'Standard';

    return {
      item,
      score,
      tier,
      factors: factors.sort((a, b) => b.points - a.points),
      entities: extractEntities(item, 8),
      crossBeatCount,
    };
  });

  return signals.sort(
    (a, b) =>
      b.score - a.score ||
      (Date.parse(b.item.publishedAtIso ?? '') || 0) -
        (Date.parse(a.item.publishedAtIso ?? '') || 0),
  );
}
