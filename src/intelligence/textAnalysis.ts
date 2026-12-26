import type { NewsItem } from '@/data/dailyBriefing';
import type { Language } from '@/i18n';

const STOPWORDS = new Set([
  // English stopwords (including conversational question words like "tell", "me", "give")
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'between', 'both',
  'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'done', 'during',
  'each', 'even', 'for', 'from', 'get', 'gets', 'got', 'give', 'had', 'has',
  'have', 'having', 'he', 'her', 'here', 'hers', 'him', 'his', 'how', 'if',
  'in', 'into', 'is', 'it', 'its', 'just', 'know', 'like', 'list', 'look',
  'may', 'me', 'more', 'most', 'must', 'new', 'no', 'not', 'now', 'of', 'off',
  'on', 'once', 'one', 'only', 'or', 'other', 'our', 'out', 'over', 'own',
  'please', 'same', 'say', 'says', 'said', 'see', 'seen', 'she', 'should',
  'since', 'so', 'some', 'something', 'anything', 'everything', 'such', 'tell',
  'than', 'that', 'the', 'their', 'theirs', 'them', 'then', 'there', 'these',
  'they', 'things', 'this', 'those', 'through', 'to', 'too', 'under', 'until',
  'up', 'use', 'used', 'using', 'very', 'want', 'was', 'we', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with',
  'would', 'you', 'your', 'about', 'after', 'before', 'also', 'back', 'first',
  'second', 'third', 'make', 'makes', 'made', 'many', 'much', 'need', 'next',
  'part', 'report', 'reports', 'latest', 'open', 'link', 'full', 'coverage',
  'original', 'article', 'source', 'courtesy', 'read', 'today', 'week',
  'weeks', 'month', 'months', 'year', 'years', 'time', 'times', 'people',
  'study', 'studies', 'data', 'based', 'including', 'within', 'across',
  'against', 'among', 'around', 'still', 'well', 'well-known', 'two', 'three',
  'four', 'five', 'six', 'show', 'shows', 'shown', 'found', 'finds', 'find',
  'paper', 'results', 'result', 'approach', 'method', 'methods', 'however',
  'whether', 'whose', 'because', 'though', 'although', 'another', 'every',
  'explain', 'help', 'info', 'information', 'recent', 'current', 'global',
  'world', 'news', 'brief', 'briefs', 'edition', 'daily', 'update', 'updates',
  'published', 'originally', 'via',
  // Hindi (Devanagari) stopwords
  'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'और', 'या', 'है', 'हैं', 'था',
  'थी', 'थे', 'हूँ', 'हो', 'होता', 'होती', 'होते', 'हुआ', 'हुई', 'हुए', 'होगा',
  'होगी', 'होंगे', 'यह', 'वह', 'ये', 'वे', 'इस', 'उस', 'इन', 'उन', 'कि', 'तो',
  'भी', 'ही', 'ने', 'द्वारा', 'साथ', 'बाद', 'पहले', 'लिए', 'बारे', 'क्या',
  'कौन', 'कैसे', 'क्यों', 'कब', 'कहाँ', 'मुझे', 'मेरा', 'मेरी', 'मेरे', 'आप',
  'हम', 'एक', 'दो', 'नहीं', 'ना', 'कर', 'करना', 'करने', 'किया', 'किए', 'गया',
  'गई', 'गए', 'रहा', 'रही', 'रहे', 'सकता', 'सकती', 'सकते', 'जा', 'जाता',
  'जाती', 'जाते', 'दिया', 'दी', 'दिए', 'बताएं', 'बताओ', 'बताइए', 'आज', 'कल',
  'अब', 'तब', 'जब', 'तक', 'फिर', 'व', 'एवं', 'तथा', 'लेकिन', 'मगर', 'परंतु',
  'क्योंकि', 'अगर', 'यदि', 'सभी', 'कुछ', 'अधिक', 'कम', 'बहुत', 'सबसे', 'बड़ी',
  'बड़ा', 'बड़े', 'खबर', 'खबरें', 'समाचार', 'ताज़ा', 'प्रमुख', 'नया', 'नई',
  'नए', 'वाला', 'वाली', 'वाले', 'अपना', 'अपनी', 'अपने', 'उसे', 'इसे', 'उन्हें',
  'इन्हें', 'सौजन्य',
]);

/**
 * Curated bilingual EN-HI alias table.
 * Replaces fragile capitalized-phrase guessing so cross-beat links and trends
 * only count deliberate, verifiable entities & domain terms across both languages.
 */
interface EntityAlias {
  label: string;
  en?: RegExp;
  caseSensitiveEn?: RegExp;
  hi?: string[];
  generic?: boolean;
}

const CURATED_ENTITY_ALIASES: EntityAlias[] = [
  // Acronyms (case-sensitive in English so "who" != "WHO", "un" != "UN", "it" != "IT")
  { label: 'AI', caseSensitiveEn: /\bAI\b/, hi: ['एआई', 'कृत्रिम बुद्धिमत्ता'], generic: true },
  { label: 'ML', caseSensitiveEn: /\bML\b/, hi: ['मशीन लर्निंग'] },
  { label: 'LLM', caseSensitiveEn: /\bLLMs?\b/ },
  { label: 'NLP', caseSensitiveEn: /\bNLP\b/ },
  { label: 'CISA', caseSensitiveEn: /\bCISA\b/ },
  { label: 'NIST', caseSensitiveEn: /\bNIST\b/ },
  { label: 'NCSC', caseSensitiveEn: /\bNCSC\b/ },
  { label: 'KEV', caseSensitiveEn: /\bKEV\b/ },
  { label: 'CVE', caseSensitiveEn: /\bCVE\b/ },
  { label: 'ICS', caseSensitiveEn: /\bICS\b/ },
  { label: 'NASA', caseSensitiveEn: /\bNASA\b/, hi: ['नासा'] },
  { label: 'ESA', caseSensitiveEn: /\bESA\b/, hi: ['ईएसए'] },
  { label: 'JPL', caseSensitiveEn: /\bJPL\b/ },
  { label: 'ISRO', caseSensitiveEn: /\bISRO\b/, hi: ['इसरो'] },
  { label: 'ISS', caseSensitiveEn: /\bISS\b/ },
  { label: 'WHO', caseSensitiveEn: /\bWHO\b/, hi: ['डब्ल्यूएचओ', 'विश्व स्वास्थ्य संगठन'] },
  { label: 'WTO', caseSensitiveEn: /\bWTO\b/, hi: ['डब्ल्यूटीओ', 'विश्व व्यापार संगठन'] },
  { label: 'RBI', caseSensitiveEn: /\bRBI\b/, hi: ['आरबीआई', 'भारतीय रिज़र्व बैंक'] },
  { label: 'IMF', caseSensitiveEn: /\bIMF\b/, hi: ['आईएमएफ'] },
  { label: 'UN', caseSensitiveEn: /\bUN\b/, hi: ['संयुक्त राष्ट्र'], generic: true },
  { label: 'OCHA', caseSensitiveEn: /\bOCHA\b/ },
  { label: 'FDA', caseSensitiveEn: /\bFDA\b/ },
  { label: 'CDC', caseSensitiveEn: /\bCDC\b/ },
  { label: 'NIH', caseSensitiveEn: /\bNIH\b/ },
  { label: 'PLOS', caseSensitiveEn: /\bPLOS\b/ },
  { label: 'GDP', caseSensitiveEn: /\bGDP\b/, hi: ['जीडीपी'] },
  { label: 'CPI', caseSensitiveEn: /\bCPI\b/ },
  { label: 'G20', caseSensitiveEn: /\bG20\b/, hi: ['जी20'] },
  { label: 'BRICS', caseSensitiveEn: /\bBRICS\b/, hi: ['ब्रिक्स'] },
  { label: 'NATO', caseSensitiveEn: /\bNATO\b/, hi: ['नाटो'] },
  { label: 'EU', caseSensitiveEn: /\bEU\b/, hi: ['यूरोपीय संघ'], generic: true },
  { label: 'UK', caseSensitiveEn: /\bUK\b/, hi: ['ब्रिटेन', 'यूके'], generic: true },
  { label: 'US', caseSensitiveEn: /\bU\.?S\.?A?\b/, hi: ['अमेरिका', 'संयुक्त राज्य अमेरिका'], generic: true },
  { label: 'HIV', caseSensitiveEn: /\bHIV\b/, hi: ['एचआईवी'] },
  { label: 'AMR', caseSensitiveEn: /\bAMR\b/ },
  { label: 'GPU', caseSensitiveEn: /\bGPUs?\b/, hi: ['जीपीयू'] },
  { label: 'RNA', caseSensitiveEn: /\bRNA\b/ },
  { label: 'DNA', caseSensitiveEn: /\bDNA\b/ },

  // Countries & Regions (EN + HI)
  { label: 'India', en: /\bindia(?:n)?\b/i, hi: ['भारत', 'भारतीय'] },
  { label: 'China', en: /\bchina|chinese\b/i, hi: ['चीन', 'चीनी'] },
  { label: 'Russia', en: /\brussia(?:n)?\b/i, hi: ['रूस', 'रूसी'] },
  { label: 'Ukraine', en: /\bukraine|ukrainian\b/i, hi: ['यूक्रेन'] },
  { label: 'Japan', en: /\bjapan(?:ese)?\b/i, hi: ['जापान'] },
  { label: 'Germany', en: /\bgermany|german\b/i, hi: ['जर्मनी'] },
  { label: 'France', en: /\bfrance|french\b/i, hi: ['फ्रांस', 'फ़्रांस'] },
  { label: 'Israel', en: /\bisrael(?:i)?\b/i, hi: ['इज़राइल', 'इजराइल'] },
  { label: 'Iran', en: /\biran(?:ian)?\b/i, hi: ['ईरान'] },
  { label: 'Gaza', en: /\bgaza\b/i, hi: ['गाज़ा', 'गाजा'] },
  { label: 'Sudan', en: /\bsudan\b/i, hi: ['सूडान'] },
  { label: 'Peru', en: /\bperu\b/i, hi: ['पेरू'] },
  { label: 'Europe', en: /\beurope(?:an)?\b/i, hi: ['यूरोप', 'यूरोपीय'] },
  { label: 'Africa', en: /\bafrica(?:n)?\b/i, hi: ['अफ्रीका', 'अफ़्रीका'] },
  { label: 'Asia', en: /\basia(?:n)?\b/i, hi: ['एशिया'] },

  // Domain policy / technical / health / space concepts (EN + HI)
  { label: 'Zero-Day', en: /\bzero[- ]day\b/i, hi: ['ज़ीरो-डे', 'जीरो-डे'] },
  { label: 'Ransomware', en: /\bransomware\b/i, hi: ['रैंसमवेयर'] },
  { label: 'Cybersecurity', en: /\bcybersecurity\b/i, hi: ['साइबर सुरक्षा'] },
  { label: 'Vulnerability', en: /\bvulnerabilit(?:y|ies)\b/i, hi: ['कमज़ोरी', 'सुरक्षा खामी', 'खामी'] },
  { label: 'Exploitation', en: /\bexploit(?:ed|ation|ing)?\b/i, hi: ['शोषण'] },
  { label: 'Encryption', en: /\bencryption\b/i, hi: ['एन्क्रिप्शन'] },
  { label: 'Climate', en: /\bclimate\b/i, hi: ['जलवायु'] },
  { label: 'Emissions', en: /\bemissions?\b/i, hi: ['उत्सर्जन'] },
  { label: 'Renewable Energy', en: /\brenewable(?:s|\s+energy)?\b/i, hi: ['नवीकरणीय ऊर्जा'] },
  { label: 'Humanitarian', en: /\bhumanitarian\b/i, hi: ['मानवीय सहायता', 'मानवीय'] },
  { label: 'Peacekeeping', en: /\bpeacekeeping\b/i, hi: ['शांति स्थापना'] },
  { label: 'Diplomacy', en: /\bdiplomac(?:y|tic)\b/i, hi: ['कूटनीति', 'राजनयिक'] },
  { label: 'Ceasefire', en: /\bceasefire\b/i, hi: ['युद्धविराम'] },
  { label: 'Sanctions', en: /\bsanctions?\b/i, hi: ['प्रतिबंध'] },
  { label: 'Tariffs', en: /\btariffs?\b/i, hi: ['टैरिफ', 'शुल्क'] },
  { label: 'Trade', en: /\binternational trade|\btrade\b/i, hi: ['व्यापार'], generic: true },
  { label: 'Governance', en: /\bgovernance\b/i, hi: ['शासन'] },
  { label: 'Policy', en: /\bpolic(?:y|ies)\b/i, hi: ['नीति'], generic: true },
  { label: 'Gender', en: /\bgender equality|\bgender\b/i, hi: ['लैंगिक'] },
  { label: 'Vaccines', en: /\bvaccin(?:e|es|ation)\b/i, hi: ['वैक्सीन', 'टीका', 'टीके'] },
  { label: 'Clinical Trials', en: /\bclinical trials?\b/i, hi: ['क्लिनिकल परीक्षण'] },
  { label: 'Antibiotics', en: /\bantibiotics?\b/i, hi: ['एंटीबायोटिक'] },
  { label: 'Cancer', en: /\bcancer\b/i, hi: ['कैंसर'] },
  { label: 'Diabetes', en: /\bdiabetes\b/i, hi: ['मधुमेह'] },
  { label: 'Mortality', en: /\bmortality\b/i, hi: ['मृत्यु दर'] },
  { label: 'Mental Health', en: /\bmental health\b/i, hi: ['मानसिक स्वास्थ्य'] },
  { label: 'Public Health', en: /\bpublic health\b/i, hi: ['सार्वजनिक स्वास्थ्य'] },
  { label: 'Satellites', en: /\bsatellites?\b/i, hi: ['उपग्रह'] },
  { label: 'Mars', en: /\bmars\b/i, hi: ['मंगल'] },
  { label: 'Lunar', en: /\blunar|\bmoon\b/i, hi: ['चंद्र', 'चंद्रमा'] },
  { label: 'Asteroids', en: /\basteroids?\b/i, hi: ['क्षुद्रग्रह'] },
  { label: 'Telescope', en: /\btelescopes?\b/i, hi: ['टेलीस्कोप', 'दूरबीन'] },
  { label: 'Orbit', en: /\borbit(?:al|ing)?\b/i, hi: ['कक्षा', 'कक्षीय'] },
  { label: 'Spacecraft', en: /\bspacecraft\b/i, hi: ['अंतरिक्ष यान'] },
  { label: 'Solar', en: /\bsolar\b/i, hi: ['सौर'] },
  { label: 'Robotics', en: /\brobotics?\b/i, hi: ['रोबोटिक्स'] },
  { label: 'Transformers', en: /\btransformers?\b/i, hi: ['ट्रांसफॉर्मर'] },
  { label: 'Neuroscience', en: /\bneuroscience\b/i, hi: ['तंत्रिका विज्ञान'] },
  { label: 'Infrastructure', en: /\binfrastructure\b/i, hi: ['बुनियादी ढांचा'] },
  { label: 'Inflation', en: /\binflation\b/i, hi: ['मुद्रास्फीति', 'महंगाई'] },
  { label: 'Economy', en: /\beconom(?:y|ic)\b/i, hi: ['अर्थव्यवस्था', 'आर्थिक'] },
  { label: 'Supply Chain', en: /\bsupply chain\b/i, hi: ['आपूर्ति श्रृंखला'] },
];

export const GENERIC_ENTITY_KEYS = new Set(
  CURATED_ENTITY_ALIASES.filter((e) => e.generic).map((e) => e.label.toLowerCase()),
);

const ABBREV_DOT_RE =
  /\b(U\.S|U\.K|E\.U|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\./g;

export function getStoryText(item: NewsItem): string {
  const parts = [
    item.title,
    item.summary,
    ...(item.keyTakeaways ?? []),
    ...(item.fullContent ?? []),
    item.hi?.title,
    item.hi?.summary,
    ...(item.hi?.keyTakeaways ?? []),
    ...(item.hi?.fullContent ?? []),
  ];
  return parts.filter(Boolean).join(' ');
}

export function tokenize(text: string): string[] {
  const matches = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}-]+/gu);
  if (!matches) return [];
  return matches
    .map((tok) => tok.replace(/^-+|-+$/g, ''))
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

function matchesAlias(alias: EntityAlias, enText: string, hiText: string): boolean {
  if (alias.caseSensitiveEn && alias.caseSensitiveEn.test(enText)) return true;
  if (alias.en && alias.en.test(enText)) return true;
  if (alias.hi && hiText) {
    for (const term of alias.hi) {
      if (hiText.includes(term)) return true;
    }
  }
  return false;
}

export function extractEntities(item: NewsItem, maxEntities = 10): string[] {
  const enHeadlineAndSummary = `${item.title}. ${item.summary}`;
  const enFullText = [
    item.title,
    item.summary,
    ...(item.keyTakeaways ?? []),
    ...(item.fullContent ?? []),
  ]
    .filter(Boolean)
    .join(' ');
  const hiHeadlineAndSummary = `${item.hi?.title ?? ''}. ${item.hi?.summary ?? ''}`;
  const hiFullText = [
    item.hi?.title,
    item.hi?.summary,
    ...(item.hi?.keyTakeaways ?? []),
    ...(item.hi?.fullContent ?? []),
  ]
    .filter(Boolean)
    .join(' ');

  const scored = new Map<string, { label: string; weight: number }>();

  const bump = (label: string, weight: number) => {
    const clean = label.trim().replace(/[.,;:!?'"()]+$/g, '');
    if (!clean || clean.length < 2) return;
    const key = clean.toLowerCase();
    const prev = scored.get(key);
    if (prev) {
      prev.weight += weight;
    } else {
      scored.set(key, { label: clean, weight });
    }
  };

  // 1. Explicit CVEs
  const cveMatches = enFullText.match(/\bCVE-\d{4}-\d{4,}\b/gi) ?? [];
  for (const cve of cveMatches) {
    bump(cve.toUpperCase(), 8);
  }

  // 2. Curated EN-HI entity & alias list (no capitalized-phrase guessing)
  for (const alias of CURATED_ENTITY_ALIASES) {
    if (matchesAlias(alias, item.title, item.hi?.title ?? '')) {
      bump(alias.label, 5);
    } else if (matchesAlias(alias, enHeadlineAndSummary, hiHeadlineAndSummary)) {
      bump(alias.label, 3.2);
    } else if (matchesAlias(alias, enFullText, hiFullText)) {
      bump(alias.label, 1.4);
    }
  }

  return [...scored.values()]
    .sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label))
    .slice(0, maxEntities)
    .map((entry) => entry.label);
}

export interface TfIdfModel {
  vectors: Map<string, Map<string, number>>;
  idf: Map<string, number>;
}

export function buildTfIdfVectors(items: NewsItem[]): TfIdfModel {
  const docCount = items.length || 1;
  const docFreq = new Map<string, number>();
  const termFreqs = new Map<string, Map<string, number>>();

  for (const item of items) {
    // Weight title tokens higher for sharper signal & cross-domain matching.
    const tokens = [
      ...tokenize(item.title),
      ...tokenize(item.title),
      ...tokenize(item.summary),
      ...tokenize((item.keyTakeaways ?? []).join(' ')),
      ...tokenize((item.fullContent ?? []).slice(0, 4).join(' ')),
      ...tokenize(item.hi?.title ?? ''),
      ...tokenize(item.hi?.summary ?? ''),
    ];
    const tf = new Map<string, number>();
    for (const tok of tokens) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1);
    }
    termFreqs.set(item.id, tf);

    for (const uniqueTok of tf.keys()) {
      docFreq.set(uniqueTok, (docFreq.get(uniqueTok) ?? 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((docCount + 1) / (df + 1)) + 1);
  }

  const vectors = new Map<string, Map<string, number>>();
  for (const [id, tf] of termFreqs.entries()) {
    const vec = new Map<string, number>();
    let normSq = 0;
    for (const [term, count] of tf.entries()) {
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 1);
      vec.set(term, weight);
      normSq += weight * weight;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [term, weight] of vec.entries()) {
      vec.set(term, weight / norm);
    }
    vectors.set(id, vec);
  }

  return { vectors, idf };
}

export function cosineSimilarity(
  a: Map<string, number> | undefined,
  b: Map<string, number> | undefined,
): number {
  if (!a || !b || a.size === 0 || b.size === 0) return 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, weight] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) {
      dot += weight * other;
    }
  }
  return dot;
}

export interface Bm25Result {
  score: number;
  matchedTerms: number;
  matchShare: number;
}

export function bm25ScoreDetailed(
  queryTokens: string[],
  docs: NewsItem[],
): Map<string, Bm25Result> {
  const results = new Map<string, Bm25Result>();
  if (queryTokens.length === 0 || docs.length === 0) return results;

  const k1 = 1.5;
  const b = 0.75;
  const uniqueQuery = [...new Set(queryTokens)];

  const docTokenLists = docs.map((item) => {
    const titleToks = [
      ...tokenize(item.title),
      ...tokenize(item.hi?.title ?? ''),
    ];
    const bodyToks = tokenize(getStoryText(item));
    const combined = [...titleToks, ...titleToks, ...bodyToks];
    const tf = new Map<string, number>();
    for (const tok of combined) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1);
    }
    return { item, tf, length: combined.length };
  });

  const avgLen =
    docTokenLists.reduce((sum, d) => sum + d.length, 0) / docTokenLists.length || 1;

  const df = new Map<string, number>();
  for (const term of uniqueQuery) {
    let count = 0;
    for (const doc of docTokenLists) {
      if (doc.tf.has(term)) count += 1;
    }
    df.set(term, count);
  }

  const N = docTokenLists.length;
  for (const doc of docTokenLists) {
    let score = 0;
    let matchedTerms = 0;
    for (const term of uniqueQuery) {
      const freq = doc.tf.get(term) ?? 0;
      if (freq === 0) continue;
      matchedTerms += 1;
      const docFreq = df.get(term) ?? 0;
      const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
      const denom = freq + k1 * (1 - b + b * (doc.length / avgLen));
      score += idf * ((freq * (k1 + 1)) / denom);
    }
    results.set(doc.item.id, {
      score,
      matchedTerms,
      matchShare: uniqueQuery.length > 0 ? matchedTerms / uniqueQuery.length : 0,
    });
  }

  return results;
}

export function bm25Score(queryTokens: string[], docs: NewsItem[]): Map<string, number> {
  const detailed = bm25ScoreDetailed(queryTokens, docs);
  const scores = new Map<string, number>();
  for (const [id, entry] of detailed.entries()) {
    scores.set(id, entry.score);
  }
  return scores;
}

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const masked = cleaned.replace(ABBREV_DOT_RE, (m) => m.replace(/\./g, '<DOT>'));
  return masked
    .split(/(?<=[।॥])\s*|(?<=[.!?])\s+/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter((s) => s.length >= 24);
}

export function extractBestSentence(
  item: NewsItem,
  queryTokens: string[],
  lang: Language = 'en',
): string {
  const useHi = lang === 'hi' && Boolean(item.hi);
  const sourcePool = useHi
    ? item.hi?.fullContent && item.hi.fullContent.length > 0
      ? item.hi.fullContent.join(' ')
      : item.hi?.summary ?? item.summary
    : item.fullContent && item.fullContent.length > 0
      ? item.fullContent.join(' ')
      : item.summary;
  const sentences = splitSentences(sourcePool);
  if (sentences.length === 0) {
    return sourcePool.slice(0, 220).trim();
  }

  if (queryTokens.length === 0) {
    const first = sentences[0];
    return first.length > 230 ? `${first.slice(0, 227).replace(/\s+\S*$/, '')}…` : first;
  }

  const qSet = new Set(queryTokens);
  let bestSentence = sentences[0];
  let bestHits = -1;

  for (const sentence of sentences) {
    const sToks = tokenize(sentence);
    let hits = 0;
    for (const tok of sToks) {
      if (qSet.has(tok)) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestSentence = sentence;
    }
  }

  return bestSentence.length > 230
    ? `${bestSentence.slice(0, 227).replace(/\s+\S*$/, '')}…`
    : bestSentence;
}
