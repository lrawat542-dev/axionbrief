import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import {
  GENERIC_ENTITY_KEYS,
  buildTfIdfVectors,
  cosineSimilarity,
  extractEntities,
} from './textAnalysis';
import type { CrossDomainConnection } from './types';

const BEAT_SHORT_LABEL: Record<CategoryId, string> = {
  ai: 'AI',
  cyber: 'Cyber',
  health: 'Health',
  space: 'Space',
  world: 'World',
  india: 'India',
};

/**
 * Detects genuine cross-beat relationships using shared curated EN-HI entities
 * and TF-IDF cosine similarity. Returns an empty list honestly when no real
 * specific overlaps exist in an edition.
 */
export function analyzeCrossDomainLinks(
  items: NewsItem[],
  maxConnections = 8,
): CrossDomainConnection[] {
  if (items.length < 2) return [];

  const { vectors } = buildTfIdfVectors(items);
  const entitySets = new Map<string, Map<string, string>>();

  for (const item of items) {
    const ents = extractEntities(item, 12);
    const map = new Map<string, string>();
    for (const label of ents) {
      map.set(label.toLowerCase(), label);
    }
    entitySets.set(item.id, map);
  }

  const connections: CrossDomainConnection[] = [];

  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    const entsA = entitySets.get(a.id);
    const vecA = vectors.get(a.id);

    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (a.category === b.category) continue;

      const entsB = entitySets.get(b.id);
      const vecB = vectors.get(b.id);
      const specificShared: string[] = [];

      if (entsA && entsB) {
        for (const [key, label] of entsA.entries()) {
          if (entsB.has(key) && !GENERIC_ENTITY_KEYS.has(key)) {
            specificShared.push(label);
          }
        }
      }

      // Require at least one specific curated EN-HI alias/entity overlap.
      if (specificShared.length === 0) continue;

      const similarity = cosineSimilarity(vecA, vecB);
      const meetsThreshold =
        specificShared.length >= 2 ||
        (specificShared.length >= 1 && similarity >= 0.05);

      if (!meetsThreshold) continue;

      const isStrong =
        (specificShared.length >= 2 && similarity >= 0.08) || similarity >= 0.16;
      const displayedEntities = specificShared.slice(0, 4);
      const joinedEntities = displayedEntities.join(', ');

      connections.push({
        id: `${a.id}__${b.id}`,
        storyA: a,
        storyB: b,
        sharedEntities: displayedEntities,
        similarity: Number(similarity.toFixed(3)),
        strength: isStrong ? 'Strong' : 'Moderate',
        explanation: `Matched terms between ${BEAT_SHORT_LABEL[a.category]} and ${BEAT_SHORT_LABEL[b.category]}: ${joinedEntities} (${Math.round(similarity * 100)}% lexical overlap).`,
      });
    }
  }

  return connections
    .sort((x, y) => {
      const scoreX = x.sharedEntities.length * 0.15 + x.similarity;
      const scoreY = y.sharedEntities.length * 0.15 + y.similarity;
      return scoreY - scoreX;
    })
    .slice(0, maxConnections);
}
