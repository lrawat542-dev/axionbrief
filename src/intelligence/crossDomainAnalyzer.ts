import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import {
  buildTfIdfVectors,
  cosineSimilarity,
  extractEntities,
} from './textAnalysis';
import type { CrossDomainConnection } from './types';

const GENERIC_SHARED_ENTITIES = new Set([
  'ai', 'un', 'us', 'uk', 'eu', 'security', 'policy', 'trade', 'data',
]);

const BEAT_SHORT_LABEL: Record<CategoryId, string> = {
  ai: 'AI',
  cyber: 'Cyber',
  health: 'Health',
  space: 'Space',
  world: 'World',
  india: 'India',
};

/**
 * Detects genuine cross-beat relationships using shared extracted entities and
 * TF-IDF cosine similarity above strict minimum thresholds. Returns an empty
 * or short list honestly when few real overlaps exist in an edition.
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
      const sharedEntities: string[] = [];

      if (entsA && entsB) {
        for (const [key, label] of entsA.entries()) {
          if (entsB.has(key)) {
            sharedEntities.push(label);
          }
        }
      }

      const specificShared = sharedEntities.filter(
        (label) => !GENERIC_SHARED_ENTITIES.has(label.toLowerCase()),
      );
      const similarity = cosineSimilarity(vecA, vecB);

      const meetsStrictThreshold =
        specificShared.length >= 2 ||
        (specificShared.length >= 1 && similarity >= 0.08) ||
        (sharedEntities.length >= 1 && similarity >= 0.14);

      if (!meetsStrictThreshold) continue;

      const isStrong =
        (specificShared.length >= 2 && similarity >= 0.1) || similarity >= 0.18;
      const displayedEntities = (specificShared.length > 0 ? specificShared : sharedEntities)
        .slice(0, 4);
      const joinedEntities = displayedEntities.join(', ');

      connections.push({
        id: `${a.id}__${b.id}`,
        storyA: a,
        storyB: b,
        sharedEntities: displayedEntities,
        similarity: Number(similarity.toFixed(3)),
        strength: isStrong ? 'Strong' : 'Moderate',
        explanation: `Both ${BEAT_SHORT_LABEL[a.category]} and ${BEAT_SHORT_LABEL[b.category]} briefs reference ${joinedEntities} (${Math.round(similarity * 100)}% lexical overlap).`,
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
