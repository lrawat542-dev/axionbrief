import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import { sanitizeExternalUrl } from '@/lib/utils';
import { bm25Score, extractBestSentence, tokenize } from './textAnalysis';
import type {
  AskAxionAnswer,
  AskAxionCitation,
  CrossDomainConnection,
  StorySignal,
} from './types';

const BEAT_KEYWORDS: Record<CategoryId, RegExp> = {
  ai: /\b(ai|artificial intelligence|machine learning|llm|neural|arxiv|model|reasoning)\b/i,
  cyber: /\b(cyber|cybersecurity|security|cve|cisa|ncsc|nist|ransomware|hack|zero[- ]day|breach)\b/i,
  health: /\b(health|medical|medicine|fitness|who|plos|clinical|disease|vaccine|public health)\b/i,
  space: /\b(space|nasa|esa|jpl|orbit|rocket|planet|asteroid|lunar|mars|telescope|star)\b/i,
  world: /\b(world|global|un|united nations|peace|climate|diplomacy|international|global voices)\b/i,
  india: /\b(india|indian|delhi|modi|rbi|dd news|wto|viksit bharat|national policy)\b/i,
};

const BEAT_LABEL: Record<CategoryId, string> = {
  ai: 'AI Developments',
  cyber: 'Cyber Threats & Security',
  health: 'Health & Fitness',
  space: 'Space',
  world: 'World News',
  india: 'India News',
};

function detectMentionedBeats(query: string): CategoryId[] {
  return (Object.keys(BEAT_KEYWORDS) as CategoryId[]).filter((cat) =>
    BEAT_KEYWORDS[cat].test(query),
  );
}

function toCitation(
  item: NewsItem,
  savedIdSet: Set<string>,
  queryTokens: string[],
): AskAxionCitation {
  return {
    item,
    isSaved: savedIdSet.has(item.id),
    snippet: extractBestSentence(item, queryTokens),
    safeUrl: sanitizeExternalUrl(item.sourceUrl),
  };
}

export function askAxionLocal({
  query,
  items,
  savedItems,
  signals,
  connections,
}: {
  query: string;
  items: NewsItem[];
  savedItems: NewsItem[];
  signals: StorySignal[];
  connections: CrossDomainConnection[];
}): AskAxionAnswer {
  const cleanQuery = query.trim();
  const savedIdSet = new Set(savedItems.map((s) => s.id));

  // Deduplicate combined pool (today's edition + saved snapshots).
  const poolMap = new Map<string, NewsItem>();
  for (const item of items) poolMap.set(item.id, item);
  for (const saved of savedItems) {
    if (!poolMap.has(saved.id)) poolMap.set(saved.id, saved);
  }
  const combinedPool = [...poolMap.values()];
  const queryTokens = tokenize(cleanQuery);
  const mentionedBeats = detectMentionedBeats(cleanQuery);

  // 1. Saved stories intent
  if (/\b(saved|bookmark|bookmarked|my list|my briefs)\b/i.test(cleanQuery)) {
    if (savedItems.length === 0) {
      return {
        query: cleanQuery,
        intent: 'saved',
        headline: 'No saved briefs yet',
        summary:
          'You have not bookmarked any articles yet. Save any story card or reader brief to compare it against today’s edition.',
        bullets: [],
        citations: [],
        sufficient: false,
      };
    }

    const todayIds = new Set(items.map((i) => i.id));
    const stillInToday = savedItems.filter((s) => todayIds.has(s.id));
    const archived = savedItems.filter((s) => !todayIds.has(s.id));

    return {
      query: cleanQuery,
      intent: 'saved',
      headline: `${savedItems.length} saved ${savedItems.length === 1 ? 'brief' : 'briefs'} on this device`,
      summary: `${stillInToday.length} match today’s edition and ${archived.length} are preserved snapshots from earlier editions.`,
      bullets: savedItems
        .slice(0, 5)
        .map(
          (s) =>
            `[${BEAT_LABEL[s.category]}] ${s.title} — Courtesy: ${s.sourceName}${todayIds.has(s.id) ? ' (in today’s edition)' : ' (saved snapshot)'}`,
        ),
      citations: savedItems.slice(0, 5).map((s) => toCitation(s, savedIdSet, queryTokens)),
      sufficient: true,
    };
  }

  // 2. Cross-beat / link intent
  if (
    mentionedBeats.length >= 2 ||
    /\b(connect|connection|connections|link|links|overlap|cross[- ]domain|between)\b/i.test(
      cleanQuery,
    )
  ) {
    const filteredConns =
      mentionedBeats.length >= 2
        ? connections.filter(
            (c) =>
              mentionedBeats.includes(c.storyA.category) &&
              mentionedBeats.includes(c.storyB.category),
          )
        : connections;

    if (filteredConns.length === 0) {
      const pairLabel =
        mentionedBeats.length >= 2
          ? `${mentionedBeats.map((b) => BEAT_LABEL[b]).join(' and ')}`
          : 'the 6 beats';
      return {
        query: cleanQuery,
        intent: 'cross',
        headline: `No verified cross-beat overlap found`,
        summary: `Today’s 18 briefs do not contain strong enough shared entity or lexical overlap between ${pairLabel} to report a verified link.`,
        bullets: [],
        citations: [],
        sufficient: false,
      };
    }

    const picked = filteredConns.slice(0, 4);
    const citationMap = new Map<string, NewsItem>();
    for (const c of picked) {
      citationMap.set(c.storyA.id, c.storyA);
      citationMap.set(c.storyB.id, c.storyB);
    }

    return {
      query: cleanQuery,
      intent: 'cross',
      headline: `${picked.length} verified cross-beat ${picked.length === 1 ? 'link' : 'links'}`,
      summary:
        'Detected strictly from shared extracted entities and TF-IDF similarity across today’s edition.',
      bullets: picked.map((c) => `${c.strength}: ${c.explanation}`),
      citations: [...citationMap.values()]
        .slice(0, 5)
        .map((item) => toCitation(item, savedIdSet, queryTokens)),
      sufficient: true,
    };
  }

  // 3. Top developments intent
  if (
    mentionedBeats.length === 0 &&
    /\b(top|biggest|most important|lead|highlights|summary|overview|brief me)\b/i.test(
      cleanQuery,
    )
  ) {
    const topFive = signals.slice(0, 5);
    return {
      query: cleanQuery,
      intent: 'top',
      headline: `Top ${topFive.length} signals in today’s edition`,
      summary:
        'Ranked by algorithmic signal score across recency, pins, policy/risk terms, cross-beat links, and briefing depth.',
      bullets: topFive.map(
        (sig) =>
          `[${sig.score}/100 · ${BEAT_LABEL[sig.item.category]}] ${sig.item.title} — Courtesy: ${sig.item.sourceName}`,
      ),
      citations: topFive.map((sig) => toCitation(sig.item, savedIdSet, queryTokens)),
      sufficient: topFive.length > 0,
    };
  }

  // 4. Single-beat intent
  if (mentionedBeats.length === 1) {
    const beat = mentionedBeats[0];
    const beatSignals = signals.filter((s) => s.item.category === beat);
    const beatSaved = savedItems.filter(
      (s) => s.category === beat && !beatSignals.some((bs) => bs.item.id === s.id),
    );
    const pickedItems = [
      ...beatSignals.map((s) => s.item),
      ...beatSaved,
    ].slice(0, 5);

    if (pickedItems.length === 0) {
      return {
        query: cleanQuery,
        intent: 'beat',
        headline: `No ${BEAT_LABEL[beat]} stories available`,
        summary:
          'Today’s edition and saved briefs do not currently contain entries for this beat.',
        bullets: [],
        citations: [],
        sufficient: false,
      };
    }

    return {
      query: cleanQuery,
      intent: 'beat',
      headline: `What stands out in ${BEAT_LABEL[beat]}`,
      summary: `Grounded in ${beatSignals.length} current ${BEAT_LABEL[beat]} ${beatSignals.length === 1 ? 'brief' : 'briefs'}${beatSaved.length > 0 ? ` plus ${beatSaved.length} saved snapshot(s)` : ''}.`,
      bullets: pickedItems.map(
        (item) => `${item.title} — ${extractBestSentence(item, queryTokens)}`,
      ),
      citations: pickedItems.map((item) => toCitation(item, savedIdSet, queryTokens)),
      sufficient: true,
    };
  }

  // 5. General BM25 keyword search across all 18 briefs + saved snapshots
  const scores = bm25Score(queryTokens, combinedPool);
  const ranked = combinedPool
    .map((item) => ({ item, score: scores.get(item.id) ?? 0 }))
    .filter((entry) => entry.score >= 0.85)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (ranked.length === 0) {
    return {
      query: cleanQuery,
      intent: 'search',
      headline: 'Not enough information in today’s briefs',
      summary: `Today’s ${items.length} briefs and ${savedItems.length} saved ${savedItems.length === 1 ? 'story' : 'stories'} do not contain enough matching information to answer “${cleanQuery}”. Try asking about a beat (AI, Cyber, Health, Space, World, India) or specific headline terms.`,
      bullets: [],
      citations: [],
      sufficient: false,
    };
  }

  return {
    query: cleanQuery,
    intent: 'search',
    headline: `${ranked.length} matching ${ranked.length === 1 ? 'brief' : 'briefs'} found`,
    summary: 'Verbatim excerpts matched locally using BM25 relevance scoring.',
    bullets: ranked.map(
      ({ item }) => `${item.title} — ${extractBestSentence(item, queryTokens)}`,
    ),
    citations: ranked.map(({ item }) => toCitation(item, savedIdSet, queryTokens)),
    sufficient: true,
  };
}
