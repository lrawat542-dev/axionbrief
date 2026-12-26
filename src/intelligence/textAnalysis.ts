import type { NewsItem } from '@/data/dailyBriefing';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'between', 'both',
  'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'done', 'during',
  'each', 'even', 'for', 'from', 'get', 'gets', 'got', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'him', 'his', 'how', 'if', 'in', 'into',
  'is', 'it', 'its', 'just', 'like', 'may', 'more', 'most', 'must', 'new', 'no',
  'not', 'now', 'of', 'off', 'on', 'once', 'one', 'only', 'or', 'other', 'our',
  'out', 'over', 'own', 'same', 'say', 'says', 'said', 'see', 'seen', 'she',
  'should', 'since', 'so', 'some', 'such', 'than', 'that', 'the', 'their',
  'theirs', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'use', 'used', 'using', 'very', 'was',
  'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why',
  'will', 'with', 'would', 'you', 'your', 'about', 'after', 'before', 'also',
  'back', 'been', 'first', 'second', 'third', 'make', 'makes', 'made', 'many',
  'much', 'need', 'next', 'part', 'report', 'reports', 'latest', 'open', 'link',
  'full', 'coverage', 'original', 'article', 'source', 'courtesy', 'read',
  'today', 'week', 'weeks', 'month', 'months', 'year', 'years', 'time', 'times',
  'people', 'study', 'studies', 'data', 'based', 'including', 'within', 'across',
  'against', 'among', 'around', 'still', 'well', 'well-known', 'two', 'three',
  'four', 'five', 'six', 'show', 'shows', 'shown', 'found', 'finds', 'find',
  'paper', 'results', 'result', 'approach', 'method', 'methods', 'however',
  'whether', 'whose', 'because', 'though', 'although', 'another', 'every',
  'global', 'world', 'news', 'brief', 'briefs', 'edition', 'daily', 'update',
  'updates', 'published', 'originally', 'via',
]);

const KNOWN_ACRONYMS = new Set([
  'AI', 'ML', 'LLM', 'LLMs', 'NLP', 'API', 'APIs', 'CISA', 'NIST', 'NCSC',
  'KEV', 'CVE', 'ICS', 'OT', 'IT', 'SOC', 'RCE', 'XSS', 'SQL', 'TLS', 'DNS',
  'NASA', 'ESA', 'JPL', 'ISRO', 'ISS', 'LEO', 'GEO', 'WHO', 'WTO', 'RBI',
  'IMF', 'UN', 'OCHA', 'FDA', 'CDC', 'NIH', 'PLOS', 'GDP', 'CPI', 'G20',
  'EU', 'UK', 'US', 'USA', 'NATO', 'BRICS', 'HIV', 'AMR', 'PCR', 'RNA', 'DNA',
  'EV', 'EVs', 'ESG', 'DD', 'GPU', 'GPUs', 'TPU', 'CPU',
]);

const DOMAIN_KEY_TERMS: Array<[RegExp, string]> = [
  [/\bzero[- ]day\b/i, 'Zero-Day'],
  [/\bransomware\b/i, 'Ransomware'],
  [/\bcybersecurity\b/i, 'Cybersecurity'],
  [/\bvulnerabilit(?:y|ies)\b/i, 'Vulnerability'],
  [/\bexploit(?:ed|ation|ing)?\b/i, 'Exploitation'],
  [/\bencryption\b/i, 'Encryption'],
  [/\bclimate\b/i, 'Climate'],
  [/\bemissions?\b/i, 'Emissions'],
  [/\brenewable\b/i, 'Renewable Energy'],
  [/\bhumanitarian\b/i, 'Humanitarian'],
  [/\bpeacekeeping\b/i, 'Peacekeeping'],
  [/\bdiplomac(?:y|tic)\b/i, 'Diplomacy'],
  [/\bceasefire\b/i, 'Ceasefire'],
  [/\bsanctions?\b/i, 'Sanctions'],
  [/\btariffs?\b/i, 'Tariffs'],
  [/\binternational trade\b|\btrade\b/i, 'Trade'],
  [/\bgovernance\b/i, 'Governance'],
  [/\bpolic(?:y|ies)\b/i, 'Policy'],
  [/\bgender equality\b|\bgender\b/i, 'Gender'],
  [/\bvaccin(?:e|es|ation)\b/i, 'Vaccines'],
  [/\bclinical trial(?:s)?\b/i, 'Clinical Trials'],
  [/\bantibiotic(?:s)?\b/i, 'Antibiotics'],
  [/\bcancer\b/i, 'Cancer'],
  [/\bdiabetes\b/i, 'Diabetes'],
  [/\bmortality\b/i, 'Mortality'],
  [/\bmental health\b/i, 'Mental Health'],
  [/\bpublic health\b/i, 'Public Health'],
  [/\bsatellite(?:s)?\b/i, 'Satellites'],
  [/\bmars\b/i, 'Mars'],
  [/\blunar\b|\bmoon\b/i, 'Lunar'],
  [/\basteroid(?:s)?\b/i, 'Asteroids'],
  [/\btelescope(?:s)?\b/i, 'Telescope'],
  [/\borbit(?:al|ing)?\b/i, 'Orbit'],
  [/\bspacecraft\b/i, 'Spacecraft'],
  [/\bsolar\b/i, 'Solar'],
  [/\brobotic(?:s)?\b/i, 'Robotics'],
  [/\breasoning\b/i, 'Reasoning'],
  [/\btransformer(?:s)?\b/i, 'Transformers'],
  [/\bneuroscience\b/i, 'Neuroscience'],
  [/\binfrastructure\b/i, 'Infrastructure'],
  [/\binflation\b/i, 'Inflation'],
  [/\beconom(?:y|ic)\b/i, 'Economy'],
  [/\bsecurity\b/i, 'Security'],
  [/\bsupply chain\b/i, 'Supply Chain'],
  [/\bindia\b/i, 'India'],
  [/\bperu\b/i, 'Peru'],
  [/\beurope(?:an)?\b/i, 'Europe'],
  [/\bafrica(?:n)?\b/i, 'Africa'],
  [/\basia(?:n)?\b/i, 'Asia'],
];

const PROPER_NOUN_SKIP = new Set([
  'The', 'This', 'That', 'These', 'Those', 'Read Original', 'Original Article',
  'Open', 'Latest Report', 'Key Takeaways', 'Prime Minister', 'New Delhi',
  'United States', 'United Kingdom', 'Global Voices', 'India News',
  'Reserve Bank', 'Weekly Statistical', 'World Health',
]);

const LEADING_STOP_WORDS = new Set([
  'The', 'In', 'On', 'At', 'For', 'With', 'From', 'As', 'By', 'To', 'An', 'A',
  'And', 'But', 'Or', 'If', 'It', 'This', 'That', 'These', 'Those', 'How',
  'Why', 'When', 'Where', 'What', 'Who', 'After', 'Before', 'During', 'Over',
  'Under', 'Into', 'About', 'New', 'More', 'Most', 'First', 'Last', 'Next',
]);

const ABBREV_DOT_RE =
  /\b(U\.S|U\.K|E\.U|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\./g;

export function getStoryText(item: NewsItem): string {
  const parts = [
    item.title,
    item.summary,
    ...(item.keyTakeaways ?? []),
    ...(item.fullContent ?? []),
  ];
  return parts.filter(Boolean).join(' ');
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, ' ')
    .split(/\s+/)
    .map((tok) => tok.replace(/^-+|-+$/g, ''))
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

export function extractEntities(item: NewsItem, maxEntities = 10): string[] {
  const headlineAndSummary = `${item.title}. ${item.summary}`;
  const fullText = getStoryText(item);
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
  const cveMatches = fullText.match(/\bCVE-\d{4}-\d{4,}\b/gi) ?? [];
  for (const cve of cveMatches) {
    bump(cve.toUpperCase(), 8);
  }

  // 2. Recognized acronyms
  const acronymMatches = fullText.match(/\b[A-Z][A-Z0-9]{1,5}\b/g) ?? [];
  for (const acr of acronymMatches) {
    if (KNOWN_ACRONYMS.has(acr)) {
      const inTitle = item.title.includes(acr);
      bump(acr, inTitle ? 5 : 2);
    }
  }

  // 3. Domain policy / technical key terms
  for (const [pattern, label] of DOMAIN_KEY_TERMS) {
    if (pattern.test(headlineAndSummary)) {
      const inTitle = pattern.test(item.title);
      bump(label, inTitle ? 4.5 : 2.5);
    } else if (pattern.test(fullText)) {
      bump(label, 1.2);
    }
  }

  // 4. Capitalized multi-word proper nouns in title/summary
  const propMatches =
    headlineAndSummary.match(/\b[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){1,2}\b/g) ?? [];
  for (const rawPhrase of propMatches) {
    const words = rawPhrase.split(/\s+/);
    while (words.length > 1 && LEADING_STOP_WORDS.has(words[0])) {
      words.shift();
    }
    if (words.length < 2) continue;
    const phrase = words.join(' ');
    if (PROPER_NOUN_SKIP.has(phrase)) continue;
    if (phrase.toLowerCase() === item.sourceName.toLowerCase()) continue;
    bump(phrase, item.title.includes(phrase) ? 4 : 2);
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

export function bm25Score(queryTokens: string[], docs: NewsItem[]): Map<string, number> {
  const scores = new Map<string, number>();
  if (queryTokens.length === 0 || docs.length === 0) return scores;

  const k1 = 1.5;
  const b = 0.75;
  const uniqueQuery = [...new Set(queryTokens)];

  const docTokenLists = docs.map((item) => {
    const titleToks = tokenize(item.title);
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
    for (const term of uniqueQuery) {
      const freq = doc.tf.get(term) ?? 0;
      if (freq === 0) continue;
      const docFreq = df.get(term) ?? 0;
      const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
      const denom = freq + k1 * (1 - b + b * (doc.length / avgLen));
      score += idf * ((freq * (k1 + 1)) / denom);
    }
    scores.set(doc.item.id, score);
  }

  return scores;
}

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const masked = cleaned.replace(ABBREV_DOT_RE, (m) => m.replace(/\./g, '<DOT>'));
  return masked
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter((s) => s.length >= 24);
}

export function extractBestSentence(item: NewsItem, queryTokens: string[]): string {
  const sourcePool =
    item.fullContent && item.fullContent.length > 0
      ? item.fullContent.join(' ')
      : item.summary;
  const sentences = splitSentences(sourcePool);
  if (sentences.length === 0) {
    return item.summary.slice(0, 220).trim();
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
