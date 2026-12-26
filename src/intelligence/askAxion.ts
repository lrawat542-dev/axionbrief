import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import { getLocalizedStory, type Language } from '@/i18n';
import { sanitizeExternalUrl } from '@/lib/utils';
import { bm25ScoreDetailed, extractBestSentence, tokenize } from './textAnalysis';
import type {
  AskAxionAnswer,
  AskAxionCitation,
  CrossDomainConnection,
  StorySignal,
} from './types';

interface BeatPattern {
  en?: RegExp;
  caseSensitiveEn?: RegExp;
  hi?: string[];
}

// Short acronyms (WHO, UN, AI, ML, RBI, WTO, ISRO, NASA, ESA, JPL, CVE, CISA, NCSC, NIST)
// are matched case-sensitively in English so common words like "who" never route to Health.
const BEAT_PATTERNS: Record<CategoryId, BeatPattern> = {
  ai: {
    en: /\b(artificial intelligence|machine learning|llm|neural|arxiv|model|reasoning)\b/i,
    caseSensitiveEn: /\b(?:AI|ML|LLM|LLMs|NLP)\b/,
    hi: ['एआई', 'कृत्रिम बुद्धिमत्ता', 'मशीन लर्निंग', 'न्यूरल', 'मॉडल'],
  },
  cyber: {
    en: /\b(cyber|cybersecurity|security|ransomware|hack|zero[- ]day|breach)\b/i,
    caseSensitiveEn: /\b(?:CVE|CISA|NCSC|NIST|KEV|ICS)\b/,
    hi: ['साइबर', 'सुरक्षा', 'रैंसमवेयर', 'हैक', 'ज़ीरो-डे', 'सीवीई'],
  },
  health: {
    en: /\b(health|medical|medicine|fitness|clinical|disease|vaccine|public health)\b/i,
    caseSensitiveEn: /\b(?:WHO|PLOS|CDC|FDA|NIH)\b/,
    hi: ['स्वास्थ्य', 'चिकित्सा', 'फिटनेस', 'वैक्सीन', 'टीका', 'बीमारी', 'डब्ल्यूएचओ'],
  },
  space: {
    en: /\b(space|orbit|rocket|planet|asteroid|lunar|mars|telescope|star)\b/i,
    caseSensitiveEn: /\b(?:NASA|ESA|JPL|ISRO|ISS)\b/,
    hi: ['अंतरिक्ष', 'नासा', 'ईएसए', 'इसरो', 'ग्रह', 'कक्षा', 'उपग्रह', 'मंगल', 'चंद्र', 'रॉकेट', 'क्षुद्रग्रह'],
  },
  world: {
    en: /\b(world|global|united nations|peace|climate|diplomacy|international|global voices)\b/i,
    caseSensitiveEn: /\b(?:UN|WTO|IMF|NATO|OCHA)\b/,
    hi: ['विश्व', 'दुनिया', 'वैश्विक', 'संयुक्त राष्ट्र', 'जलवायु', 'कूटनीति', 'अंतरराष्ट्रीय', 'शांति'],
  },
  india: {
    en: /\b(india|indian|delhi|modi|dd news|viksit bharat|national policy)\b/i,
    caseSensitiveEn: /\b(?:RBI|ISRO)\b/,
    hi: ['भारत', 'भारतीय', 'दिल्ली', 'मोदी', 'आरबीआई', 'राष्ट्रीय नीति'],
  },
};

const BEAT_LABEL: Record<CategoryId, string> = {
  ai: 'AI Developments',
  cyber: 'Cyber Threats & Security',
  health: 'Health & Fitness',
  space: 'Space',
  world: 'World News',
  india: 'India News',
};

const BEAT_LABEL_HI: Record<CategoryId, string> = {
  ai: 'एआई विकास',
  cyber: 'साइबर सुरक्षा और खतरे',
  health: 'स्वास्थ्य और फिटनेस',
  space: 'अंतरिक्ष',
  world: 'विश्व समाचार',
  india: 'भारत समाचार',
};

const SAVED_INTENT_EN = /\b(saved|bookmark|bookmarked|my list|my briefs)\b/i;
const SAVED_INTENT_HI = ['सहेजे', 'सहेजा', 'बुकमार्क', 'मेरी सूची'];

const CROSS_INTENT_EN =
  /\b(connect|connection|connections|link|links|overlap|cross[- ]domain|between)\b/i;
const CROSS_INTENT_HI = ['जुड़ाव', 'संबंध', 'आपस', 'क्रॉस-बीट', 'क्रॉस बीट'];

const TOP_INTENT_EN =
  /\b(top|biggest|most important|lead|highlights|summary|overview|brief me)\b/i;
const TOP_INTENT_HI = ['सबसे बड़ी', 'प्रमुख', 'शीर्ष', 'मुख्य', 'महत्वपूर्ण', 'सारांश'];

function getBeatLabel(cat: CategoryId, lang: Language): string {
  return lang === 'hi' ? BEAT_LABEL_HI[cat] : BEAT_LABEL[cat];
}

function detectMentionedBeats(query: string): CategoryId[] {
  return (Object.keys(BEAT_PATTERNS) as CategoryId[]).filter((cat) => {
    const p = BEAT_PATTERNS[cat];
    if (p.caseSensitiveEn && p.caseSensitiveEn.test(query)) return true;
    if (p.en && p.en.test(query)) return true;
    if (p.hi && p.hi.some((term) => query.includes(term))) return true;
    return false;
  });
}

function matchesAny(text: string, terms: string[]): boolean {
  return terms.some((t) => text.includes(t));
}

function toCitation(
  item: NewsItem,
  savedIdSet: Set<string>,
  queryTokens: string[],
  lang: Language,
): AskAxionCitation {
  return {
    item,
    isSaved: savedIdSet.has(item.id),
    snippet: extractBestSentence(item, queryTokens, lang),
    safeUrl: sanitizeExternalUrl(item.sourceUrl),
  };
}

export function askAxionLocal({
  query,
  items,
  savedItems,
  signals,
  connections,
  lang = 'en',
}: {
  query: string;
  items: NewsItem[];
  savedItems: NewsItem[];
  signals: StorySignal[];
  connections: CrossDomainConnection[];
  lang?: Language;
}): AskAxionAnswer {
  const isHi = lang === 'hi';
  const courtesyLabel = isHi ? 'सौजन्य' : 'Courtesy';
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
  if (SAVED_INTENT_EN.test(cleanQuery) || matchesAny(cleanQuery, SAVED_INTENT_HI)) {
    if (savedItems.length === 0) {
      return {
        query: cleanQuery,
        intent: 'saved',
        headline: isHi ? 'अभी कोई सहेजा गया लेख नहीं' : 'No saved briefs yet',
        summary: isHi
          ? 'आपने अभी तक कोई लेख बुकमार्क नहीं किया है। आज के संस्करण से तुलना करने के लिए किसी भी लेख को सहेजें।'
          : 'You have not bookmarked any articles yet. Save any story card or reader brief to compare it against today’s edition.',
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
      headline: isHi
        ? `इस डिवाइस पर ${savedItems.length} सहेजे गए लेख`
        : `${savedItems.length} saved ${savedItems.length === 1 ? 'brief' : 'briefs'} on this device`,
      summary: isHi
        ? `${stillInToday.length} लेख आज के संस्करण में हैं और ${archived.length} पिछले संस्करणों के सहेजे गए स्नैपशॉट हैं।`
        : `${stillInToday.length} match today’s edition and ${archived.length} are preserved snapshots from earlier editions.`,
      bullets: savedItems.slice(0, 5).map((s) => {
        const loc = getLocalizedStory(s, lang);
        const status = todayIds.has(s.id)
          ? isHi
            ? ' (आज के संस्करण में)'
            : ' (in today’s edition)'
          : isHi
            ? ' (सहेजा गया स्नैपशॉट)'
            : ' (saved snapshot)';
        return `[${getBeatLabel(s.category, lang)}] ${loc.title} — ${courtesyLabel}: ${s.sourceName}${status}`;
      }),
      citations: savedItems.slice(0, 5).map((s) => toCitation(s, savedIdSet, queryTokens, lang)),
      sufficient: true,
    };
  }

  // 2. Cross-beat / link intent
  if (
    mentionedBeats.length >= 2 ||
    CROSS_INTENT_EN.test(cleanQuery) ||
    matchesAny(cleanQuery, CROSS_INTENT_HI)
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
          ? `${mentionedBeats.map((b) => getBeatLabel(b, lang)).join(isHi ? ' और ' : ' and ')}`
          : isHi
            ? '6 श्रेणियों'
            : 'the 6 beats';
      return {
        query: cleanQuery,
        intent: 'cross',
        headline: isHi
          ? 'कोई सत्यापित क्रॉस-बीट जुड़ाव नहीं मिला'
          : 'No verified cross-beat overlap found',
        summary: isHi
          ? `आज के ${items.length} समाचारों में ${pairLabel} के बीच कोई मजबूत साझा संस्था या समानता नहीं मिली।`
          : `Today’s ${items.length} briefs do not contain strong enough shared entity or lexical overlap between ${pairLabel} to report a verified link.`,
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
      headline: isHi
        ? `${picked.length} सत्यापित क्रॉस-बीट जुड़ाव`
        : `${picked.length} verified cross-beat ${picked.length === 1 ? 'link' : 'links'}`,
      summary: isHi
        ? 'आज के संस्करण में साझा संस्थाओं और TF-IDF समानता के आधार पर पाया गया।'
        : 'Detected strictly from shared curated entities and TF-IDF similarity across today’s edition.',
      bullets: picked.map((c) => {
        if (isHi) {
          const strengthHi = c.strength === 'Strong' ? 'मज़बूत' : 'मध्यम';
          return `${strengthHi}: ${getBeatLabel(c.storyA.category, lang)} और ${getBeatLabel(c.storyB.category, lang)} दोनों में ${c.sharedEntities.join(', ')} का उल्लेख है (${Math.round(c.similarity * 100)}% समानता)।`;
        }
        return `${c.strength}: ${c.explanation}`;
      }),
      citations: [...citationMap.values()]
        .slice(0, 5)
        .map((item) => toCitation(item, savedIdSet, queryTokens, lang)),
      sufficient: true,
    };
  }

  // 3. Top developments intent
  if (
    mentionedBeats.length === 0 &&
    (TOP_INTENT_EN.test(cleanQuery) || matchesAny(cleanQuery, TOP_INTENT_HI))
  ) {
    const topFive = signals.slice(0, 5);
    return {
      query: cleanQuery,
      intent: 'top',
      headline: isHi
        ? `आज के शीर्ष ${topFive.length} संकेत`
        : `Top ${topFive.length} signals in today’s edition`,
      summary: isHi
        ? 'ताज़ापन, पिन, नीति/जोखिम शब्दों और क्रॉस-बीट जुड़ाव के आधार पर क्रमबद्ध।'
        : 'Ranked by algorithmic signal score across recency, pins, policy/risk terms, and cross-beat links.',
      bullets: topFive.map((sig) => {
        const loc = getLocalizedStory(sig.item, lang);
        return `[${sig.score.toFixed(1)}/10 · ${getBeatLabel(sig.item.category, lang)}] ${loc.title} — ${courtesyLabel}: ${sig.item.sourceName}`;
      }),
      citations: topFive.map((sig) => toCitation(sig.item, savedIdSet, queryTokens, lang)),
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
        headline: isHi
          ? `${getBeatLabel(beat, lang)} में कोई समाचार उपलब्ध नहीं`
          : `No ${BEAT_LABEL[beat]} stories available`,
        summary: isHi
          ? 'आज के संस्करण और सहेजे गए लेखों में इस श्रेणी के लिए कोई प्रविष्टि नहीं है।'
          : 'Today’s edition and saved briefs do not currently contain entries for this beat.',
        bullets: [],
        citations: [],
        sufficient: false,
      };
    }

    return {
      query: cleanQuery,
      intent: 'beat',
      headline: isHi
        ? `${getBeatLabel(beat, lang)} की प्रमुख खबरें`
        : `What stands out in ${BEAT_LABEL[beat]}`,
      summary: isHi
        ? `इस श्रेणी के ${beatSignals.length} वर्तमान समाचारों${beatSaved.length > 0 ? ` व ${beatSaved.length} सहेजे गए लेखों` : ''} पर आधारित।`
        : `Grounded in ${beatSignals.length} current ${BEAT_LABEL[beat]} ${beatSignals.length === 1 ? 'brief' : 'briefs'}${beatSaved.length > 0 ? ` plus ${beatSaved.length} saved snapshot(s)` : ''}.`,
      bullets: pickedItems.map((item) => {
        const loc = getLocalizedStory(item, lang);
        return isHi
          ? `${loc.title} — ${extractBestSentence(item, queryTokens, 'hi')}`
          : `${item.title} — ${extractBestSentence(item, queryTokens, 'en')}`;
      }),
      citations: pickedItems.map((item) => toCitation(item, savedIdSet, queryTokens, lang)),
      sufficient: true,
    };
  }

  // 5. General BM25 keyword search with minimum query-term match share (>= 50%).
  const minMatchShare = 0.5;
  const detailed = bm25ScoreDetailed(queryTokens, combinedPool);
  const ranked = combinedPool
    .map((item) => {
      const entry = detailed.get(item.id);
      return {
        item,
        score: entry?.score ?? 0,
        matchedTerms: entry?.matchedTerms ?? 0,
        matchShare: entry?.matchShare ?? 0,
      };
    })
    .filter(
      (entry) =>
        entry.matchedTerms >= 1 &&
        entry.matchShare >= minMatchShare &&
        entry.score >= 0.65,
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (ranked.length === 0) {
    return {
      query: cleanQuery,
      intent: 'search',
      headline: isHi
        ? 'आज के समाचारों में पर्याप्त जानकारी नहीं'
        : 'Not enough information in today’s briefs',
      summary: isHi
        ? `आज के ${items.length} समाचारों और ${savedItems.length} सहेजे गए लेखों में “${cleanQuery}” का उत्तर देने के लिए पर्याप्त जानकारी नहीं मिली।`
        : `Today’s ${items.length} briefs and ${savedItems.length} saved ${savedItems.length === 1 ? 'story' : 'stories'} do not contain enough matching information to answer “${cleanQuery}”. Try asking about a beat (AI, Cyber, Health, Space, World, India) or specific headline terms.`,
      bullets: [],
      citations: [],
      sufficient: false,
    };
  }

  return {
    query: cleanQuery,
    intent: 'search',
    headline: isHi
      ? `${ranked.length} मेल खाने वाले समाचार मिले`
      : `${ranked.length} matching ${ranked.length === 1 ? 'brief' : 'briefs'} found`,
    summary: isHi
      ? 'BM25 प्रासंगिकता स्कोरिंग द्वारा स्थानीय रूप से खोजे गए मूल अंश।'
      : 'Verbatim excerpts matched locally using BM25 relevance scoring.',
    bullets: ranked.map(({ item }) => {
      const loc = getLocalizedStory(item, lang);
      return isHi
        ? `${loc.title} — ${extractBestSentence(item, queryTokens, 'hi')}`
        : `${item.title} — ${extractBestSentence(item, queryTokens, 'en')}`;
    }),
    citations: ranked.map(({ item }) => toCitation(item, savedIdSet, queryTokens, lang)),
    sufficient: true,
  };
}
