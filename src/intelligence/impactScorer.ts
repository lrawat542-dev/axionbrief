import type { NewsItem } from '@/data/dailyBriefing';
import { computeSignalScore, getSignalRankInt } from '@/lib/signalScore';
import { extractEntities } from './textAnalysis';
import type { CrossDomainConnection, StorySignal } from './types';

/**
 * Delegates scoring strictly to the unified 1–10 `computeSignalScore` helper
 * so Intelligence Center, StoryCard, LeadStoryHero, Snapshot, and QuickBriefDialog
 * always display the exact same score and label.
 */
export function scoreAllStories(
  items: NewsItem[],
  connections: CrossDomainConnection[],
  referenceMs?: number,
): StorySignal[] {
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
    const signal = computeSignalScore(item, referenceMs);
    const tier: StorySignal['tier'] =
      signal.labelKey === 'futureDefining' || signal.labelKey === 'highSignal'
        ? 'High Signal'
        : signal.labelKey === 'worthKnowing'
          ? 'Elevated'
          : 'Standard';

    return {
      item,
      score: signal.score,
      labelKey: signal.labelKey,
      label: signal.label,
      signal,
      tier,
      factors: signal.reasons.map((r) => ({ label: r.label, points: r.delta })),
      entities: extractEntities(item, 8),
      crossBeatCount: connectedBeatsById.get(item.id)?.size ?? 0,
    };
  });

  return signals.sort(
    (a, b) =>
      getSignalRankInt(b.score) - getSignalRankInt(a.score) ||
      (Date.parse(b.item.publishedAtIso ?? '') || 0) -
        (Date.parse(a.item.publishedAtIso ?? '') || 0),
  );
}
