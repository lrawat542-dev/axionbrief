/**
 * AxionBrief — Free Daily RSS/Atom News Fetcher
 * Parses feeds via fast-xml-parser + he (devDependencies),
 * scores high-impact stories, enforces takedown blocklist,
 * hashes canonical URLs into stable IDs, and preserves previous
 * category items on transient outages.
 *
 * Run manually: npm run update-news
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { decode as decodeEntities } from 'he';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_FILE = path.resolve(__dirname, '../src/data/dailyBriefing.ts');
const DATA_DIR = path.resolve(__dirname, '../public/data');
const SLIM_EDITION_FILE = path.join(DATA_DIR, 'edition-slim.json');
const FULL_EDITION_FILE = path.join(DATA_DIR, 'edition-full.json');
const HI_EDITION_FILE = path.join(DATA_DIR, 'edition-hi.json');
const BLOCKLIST_FILE = path.resolve(__dirname, './blocklist.json');

const HOUR_MS = 60 * 60 * 1000;
const PIN_DURATION_MS = 24 * HOUR_MS;
const DEFAULT_MAX_AGE_MS = 72 * HOUR_MS;
const MAX_PINNED_PER_CATEGORY = 2;
const HIGH_WEIGHT_THRESHOLD = 2;
const MAX_FULL_CONTENT_PARAGRAPHS = 10;
const MAX_FULL_CONTENT_CHARS = 3500;
const ENRICH_MIN_CHARS = 450;
const ENRICH_TIMEOUT_MS = 8000;
const MIN_PARAGRAPH_CHARS = 35;

const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'yclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
  'at_medium',
  'at_campaign',
  'oc',
]);

export const FEEDS = [
  {
    category: 'ai',
    impactLabel: 'AI Research',
    maxAgeMs: 7 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'arXiv AI',
        url: 'https://rss.arxiv.org/rss/cs.AI',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'arXiv Machine Learning',
        url: 'https://rss.arxiv.org/rss/cs.LG',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'arXiv Language & AI',
        url: 'https://rss.arxiv.org/rss/cs.CL',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
    ],
  },
  {
    category: 'cyber',
    impactLabel: 'Gov Advisory',
    maxAgeMs: 14 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'CISA Advisories',
        url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml',
        licenseName: 'US Public Domain',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'UK NCSC',
        url: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml',
        licenseName: 'Open Government Licence v3.0',
        licenseUrl: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
        allowPageScrape: true,
      },
      {
        sourceName: 'NIST Cybersecurity',
        url: 'https://www.nist.gov/blogs/cybersecurity-insights/rss.xml',
        licenseName: 'US Public Domain',
        licenseUrl: '',
        allowPageScrape: false,
      },
    ],
    fallbackSource: {
      sourceName: 'CISA ICS Advisories',
      url: 'https://www.cisa.gov/cybersecurity-advisories/ics-advisories.xml',
      licenseName: 'US Public Domain',
      licenseUrl: '',
      allowPageScrape: false,
    },
  },
  {
    category: 'health',
    impactLabel: 'Public Health',
    maxAgeMs: 14 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'WHO News',
        url: 'https://www.who.int/rss-feeds/news-english.xml',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'PLOS Medicine',
        url: 'https://journals.plos.org/plosmedicine/feed/atom',
        licenseName: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        allowPageScrape: false,
      },
      {
        sourceName: 'PLOS Global Public Health',
        url: 'https://journals.plos.org/globalpublichealth/feed/atom',
        licenseName: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        allowPageScrape: true,
      },
    ],
    fallbackSource: {
      sourceName: 'PLOS ONE',
      url: 'https://journals.plos.org/plosone/feed/atom',
      licenseName: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      allowPageScrape: true,
    },
  },
  {
    category: 'space',
    impactLabel: 'Space Ops',
    maxAgeMs: 14 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'NASA',
        url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
        licenseName: 'US Public Domain',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'NASA JPL',
        url: 'https://www.nasa.gov/centers-and-facilities/jpl/feed/',
        licenseName: 'US Public Domain',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'ESA',
        url: 'https://www.esa.int/rssfeed/TopNews',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
    ],
    fallbackSource: {
      sourceName: 'NASA Science',
      url: 'https://science.nasa.gov/feed/',
      licenseName: 'US Public Domain',
      licenseUrl: '',
      allowPageScrape: false,
    },
  },
  {
    category: 'world',
    impactLabel: 'Global',
    maxAgeMs: 7 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'UN News',
        url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'Global Voices',
        url: 'https://globalvoices.org/feed/',
        licenseName: 'CC BY 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        allowPageScrape: false,
      },
      {
        sourceName: 'UN Peace & Security',
        url: 'https://news.un.org/feed/subscribe/en/news/topic/peace-and-security/feed/rss.xml',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
    ],
    fallbackSource: {
      sourceName: 'UN Climate',
      url: 'https://news.un.org/feed/subscribe/en/news/topic/climate-change/feed/rss.xml',
      licenseName: '',
      licenseUrl: '',
      allowPageScrape: false,
    },
  },
  {
    category: 'india',
    impactLabel: 'India Dispatch',
    maxAgeMs: 7 * 24 * HOUR_MS,
    sources: [
      {
        sourceName: 'DD News',
        url: 'https://ddnews.gov.in/en/category/national/feed/',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
      {
        sourceName: 'Global Voices India',
        url: 'https://globalvoices.org/-/world/south-asia/india/feed/',
        licenseName: 'CC BY 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        allowPageScrape: false,
      },
      {
        sourceName: 'DD News Business',
        url: 'https://ddnews.gov.in/en/category/business/feed/',
        licenseName: '',
        licenseUrl: '',
        allowPageScrape: false,
      },
    ],
    fallbackSource: {
      sourceName: 'RBI Press Releases',
      url: 'https://www.rbi.org.in/pressreleases_rss.xml',
      licenseName: '',
      licenseUrl: '',
      allowPageScrape: false,
    },
  },
];

// Strong impact signals (+2 title / +1 summary)
const STRONG_IMPACT_PATTERNS = [
  /zero-day/i,
  /\bcve-\d{4}-\d+/i,
  /\bcisa\b/i,
  /\bransomware\b/i,
  /\bbreach\b/i,
  /\bactive(?:ly)?\s+exploit(?:ed|ing|ation)\b/i,
  /\bcritical\b/i,
  /\bbreakthrough\b/i,
  /clinical trial/i,
  /\bfda\b/i,
  /\bWHO\b/,
  /world health organization/i,
  /\bstarship\b/i,
  /\bartemis\b/i,
  /\bceasefire\b/i,
  /\bwar\b/i,
  /\bsanctions\b/i,
  /\bemergency\b/i,
  /\bcrisis\b/i,
  /\bhistoric\b/i,
  /\btreaty\b/i,
  /\bsummit\b/i,
  /central bank/i,
];

// Lower-weight ambiguous words (+1 title / +0.5 summary) so they don't pin alone.
const MILD_IMPACT_PATTERNS = [/\brecord\b/i];

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  trimValues: true,
  processEntities: false,
});

export function normalizeUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    parsed.hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
    parsed.hash = '';

    for (const key of [...parsed.searchParams.keys()]) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.startsWith('utm_') || TRACKING_PARAMS.has(lowerKey)) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.searchParams.sort();

    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.replace(/\/+$/, '');
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export function hashStoryId(category, canonicalUrl) {
  const digest = crypto
    .createHash('sha256')
    .update(canonicalUrl)
    .digest('hex')
    .slice(0, 10);
  return `${category}-${digest}`;
}

export function loadBlocklist(filePath = BLOCKLIST_FILE) {
  if (!fs.existsSync(filePath)) return { urls: [], domains: [] };
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Invalid JSON in blocklist file (${filePath}): ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  return {
    urls: Array.isArray(parsed?.urls)
      ? parsed.urls.map((u) => normalizeUrl(u)).filter(Boolean)
      : [],
    domains: Array.isArray(parsed?.domains)
      ? parsed.domains
          .filter((d) => typeof d === 'string' && d.trim())
          .map((d) => d.trim().toLowerCase().replace(/^\.+/, ''))
      : [],
  };
}

export function isBlocked(rawUrl, blocklist = { urls: [], domains: [] }) {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return true;

  if (blocklist.urls?.some((blocked) => normalizeUrl(blocked) === normalized)) {
    return true;
  }

  const host = new URL(normalized).hostname.toLowerCase();
  return Boolean(
    blocklist.domains?.some((domain) => {
      const d = domain.toLowerCase().replace(/^\.+/, '');
      return host === d || host.endsWith(`.${d}`);
    }),
  );
}

// Strip full non-content blocks (<svg>, <script>, <style>, <noscript>) before stripping tags.
const NON_CONTENT_BLOCK_RE = /<(svg|script|style|noscript)\b[\s\S]*?<\/\1>/gi;

// Strip only HTML comments and an explicit allowlist of real HTML4/HTML5 + SVG tag names
// (never math comparisons like "p<n and m>k" or generics like "List<T>").
const REAL_HTML_TAG_RE =
  /<!--[\s\S]*?-->|<\/?(?:p|div|span|a|br|hr|strong|b|em|i|u|ul|ol|li|h[1-6]|img|figure|figcaption|blockquote|pre|code|table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col|section|article|header|footer|nav|aside|main|small|big|font|center|strike|tt|kbd|samp|var|wbr|sub|sup|mark|time|iframe|script|style|noscript|svg|path|circle|rect|ellipse|polygon|polyline|line|g|defs|use|symbol|clipPath|linearGradient|radialGradient|stop|tspan|text|details|summary|picture|source|video|audio|canvas|legend|fieldset|optgroup|option|select|textarea|button|input|form|label|map|area|bdi|bdo|ruby|rt|rp|data|meter|progress|output|dialog|template|slot|address|dl|dt|dd|cite|abbr|del|ins|s|q)(?=\s|\/?>)(?:\s+[^<>]*)?\/?>/gi;

export function decodeHtml(str = '') {
  if (typeof str !== 'string') return '';
  let decoded = str.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  try {
    decoded = decodeEntities(decoded);
  } catch {
    // Keep original string if entity decoder encounters malformed input.
  }
  decoded = decoded
    .replace(NON_CONTENT_BLOCK_RE, ' ')
    .replace(/^\s*<p[^>]*>\s*by\b[\s\S]*?<\/p>\s*/i, '')
    .replace(REAL_HTML_TAG_RE, ' ');
  // Second pass handles double-encoded entities (e.g., &amp;rsquo; or &lt;p&gt;).
  try {
    decoded = decodeEntities(decoded);
  } catch {
    // Ignore secondary decode errors.
  }
  return decoded
    .replace(NON_CONTENT_BLOCK_RE, ' ')
    .replace(/^\s*<p[^>]*>\s*by\b[\s\S]*?<\/p>\s*/i, '')
    .replace(REAL_HTML_TAG_RE, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeReadTime(paragraphs, fallbackSummary = '') {
  const text =
    Array.isArray(paragraphs) && paragraphs.length > 0
      ? paragraphs.join(' ')
      : fallbackSummary;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}

const BOILERPLATE_LINE_RE =
  /(?:cookie(?:s| policy| settings| preferences)|accept all|manage consent|all rights reserved|privacy policy|terms of (?:use|service)|skip to (?:main )?content|sign up for|subscribe to|share this (?:article|story|page)|follow us on|javascript is (?:required|disabled)|enable javascript|your browser does not support|donate now|related (?:articles|stories|posts)|click here to|download pdf|view pdf|doi:\s*10\.|copyright\s*©|printed from|contact us|©\s*20\d{2})/i;

function isBoilerplateParagraph(text) {
  if (!text || text.length < MIN_PARAGRAPH_CHARS) return true;
  if (BOILERPLATE_LINE_RE.test(text)) return true;
  if (/^(?:by|author[s]?|credit|photo|image|figure|table|source)\s*:/i.test(text) && text.length < 120) {
    return true;
  }
  if (/^the post .+ appeared first on/i.test(text)) return true;
  if (/^published\s+\d/i.test(text) && text.length < 90) return true;
  return false;
}

function capAtSentenceBoundary(text, maxLen) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen);
  const sentenceEnd = Math.max(
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('! '),
    sliced.lastIndexOf('? '),
  );
  if (sentenceEnd > maxLen * 0.5) {
    return sliced.slice(0, sentenceEnd + 1).trim();
  }
  return truncateAtWord(text, maxLen);
}

export function extractParagraphs(rawHtml = '', { maxParagraphs = MAX_FULL_CONTENT_PARAGRAPHS, maxChars = MAX_FULL_CONTENT_CHARS } = {}) {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) return [];

  let work = rawHtml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  try {
    work = decodeEntities(work);
  } catch {
    // Keep original string if malformed entities appear.
  }
  // Remove non-content containers before splitting into paragraphs.
  work = work
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button|figure|figcaption)\b[\s\S]*?<\/\1>/gi, '\n\n')
    .replace(/^\s*<p[^>]*>\s*by\b[\s\S]*?<\/p>\s*/i, '')
    .replace(/<\/?(?:p|div|li|h[1-6]|blockquote|section|article|tr)\b[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n\n')
    .replace(REAL_HTML_TAG_RE, ' ');

  // Second pass handles double-encoded HTML fragments.
  try {
    work = decodeEntities(work);
  } catch {
    // Ignore secondary decode errors.
  }
  work = work
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button)\b[\s\S]*?<\/\1>/gi, '\n\n')
    .replace(REAL_HTML_TAG_RE, ' ');

  const rawChunks = work
    .split(/\n{2,}|\r\n\r\n/)
    .map((chunk) =>
      cleanDescription(
        chunk
          .replace(/\u00a0/g, ' ')
          .replace(/\s+([,.;:!?])/g, '$1')
          .replace(/\s+/g, ' ')
          .trim(),
      ),
    )
    .filter(Boolean);

  const paragraphs = [];
  const seen = new Set();
  let totalChars = 0;

  for (const chunk of rawChunks) {
    if (paragraphs.length >= maxParagraphs) break;
    if (isBoilerplateParagraph(chunk)) continue;
    // Skip short author-list or section-label lines like "Introduction".
    if (/^(?:introduction|background|methods|results|discussion|conclusions?|findings|author summary|funding|competing interests)$/i.test(chunk)) {
      continue;
    }
    const key = chunk.toLowerCase();
    if (seen.has(key)) continue;

    if (paragraphs.length > 0 && totalChars + chunk.length > maxChars) {
      break;
    }

    const finalPara =
      paragraphs.length === 0 && chunk.length > maxChars
        ? capAtSentenceBoundary(chunk, maxChars)
        : chunk;

    seen.add(key);
    paragraphs.push(finalPara);
    totalChars += finalPara.length;
  }

  return paragraphs;
}

export function splitLongParagraphs(paragraphs, targetLen = 420, triggerLen = 550) {
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) return [];
  if (paragraphs.length !== 1 || paragraphs[0].length <= triggerLen) {
    return paragraphs;
  }

  const text = paragraphs[0];
  const protectedText = text
    .replace(/\b(U\.S|U\.K|E\.U|e\.g|i\.e|vs|etc)\./gi, '$1<DOT>')
    .replace(
      /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\./g,
      '$1<DOT>',
    );
  const sentences = protectedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter(Boolean);

  if (sentences.length < 2) return paragraphs;

  const grouped = [];
  let current = '';
  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (current && candidate.length > targetLen && grouped.length < 2) {
      grouped.push(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current) grouped.push(current);

  return grouped.length > 1 ? grouped : paragraphs;
}

export function extractArticlePageParagraphs(html = '') {
  if (typeof html !== 'string' || !html.trim()) return [];

  const cleanedDoc = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, '')
    .replace(/<aside\b[\s\S]*?<\/aside>/gi, '')
    .replace(/<form\b[\s\S]*?<\/form>/gi, '');

  const articleMatches = [...cleanedDoc.matchAll(/<article\b[\s\S]*?<\/article>/gi)].map(
    (m) => m[0],
  );
  const mainMatch = cleanedDoc.match(/<main\b[\s\S]*?<\/main>/i)?.[0];
  const scopedCandidates = [
    ...articleMatches,
    ...(mainMatch ? [mainMatch] : []),
  ];

  let bestParagraphs = [];
  let bestLen = 0;

  for (const region of scopedCandidates) {
    const pMatches = [...region.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
    if (pMatches.length === 0) continue;
    const pHtml = pMatches.map((m) => `<p>${m[1]}</p>`).join('\n\n');
    const paras = splitLongParagraphs(extractParagraphs(pHtml));
    const totalLen = paras.join(' ').length;
    if (totalLen > bestLen) {
      bestLen = totalLen;
      bestParagraphs = paras;
    }
  }

  // Only fall back to full cleanedDoc when no <article> or <main> yielded paragraphs.
  if (bestLen === 0) {
    const pMatches = [...cleanedDoc.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
    if (pMatches.length > 0) {
      const pHtml = pMatches.map((m) => `<p>${m[1]}</p>`).join('\n\n');
      bestParagraphs = splitLongParagraphs(extractParagraphs(pHtml));
    }
  }

  return bestParagraphs;
}

export async function enrichItemFullContent(
  item,
  blocklist,
  { allowPageScrape = false, fetchFn = fetch } = {},
) {
  const currentParas = splitLongParagraphs(item.fullContent ?? []);
  const currentLen = currentParas.join(' ').length;
  if (currentLen >= ENRICH_MIN_CHARS) {
    return currentParas !== item.fullContent
      ? { ...item, fullContent: currentParas, readTime: computeReadTime(currentParas, item.summary) }
      : item;
  }

  // Page extraction is strictly opt-in per source.
  if (allowPageScrape !== true) {
    return currentParas.length > 0 ? { ...item, fullContent: currentParas } : item;
  }

  const safeUrl = normalizeUrl(item.sourceUrl);
  if (!safeUrl || isBlocked(safeUrl, blocklist)) {
    return currentParas.length > 0 ? { ...item, fullContent: currentParas } : item;
  }

  try {
    const res = await fetchFn(safeUrl, {
      headers: {
        'User-Agent': 'AxionBriefBot/1.0',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(ENRICH_TIMEOUT_MS),
    });
    if (!res.ok) return currentParas.length > 0 ? { ...item, fullContent: currentParas } : item;
    const contentType = res.headers.get('content-type') || '';
    if (!/text\/html/i.test(contentType)) {
      return currentParas.length > 0 ? { ...item, fullContent: currentParas } : item;
    }

    const html = await res.text();
    const extracted = extractArticlePageParagraphs(html);
    const extractedLen = extracted.join(' ').length;

    if (extracted.length > 0 && extractedLen > currentLen) {
      return {
        ...item,
        fullContent: extracted,
        readTime: computeReadTime(extracted, item.summary),
      };
    }
  } catch {
    // Graceful fallback: keep RSS paragraphs when page fetch fails or times out.
  }

  return currentParas.length > 0 ? { ...item, fullContent: currentParas } : item;
}

function getRawNodeString(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (typeof node === 'object' && '#text' in node) return String(node['#text'] ?? '');
  return '';
}

function getNodeText(node) {
  const raw = getRawNodeString(node);
  return raw ? decodeHtml(raw) : '';
}

function getAtomLink(linkNode) {
  if (!linkNode) return '';
  const list = Array.isArray(linkNode) ? linkNode : [linkNode];
  const alt = list.find(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      entry['@_rel'] === 'alternate' &&
      entry['@_href'],
  );
  if (alt) return decodeHtml(String(alt['@_href']));
  const firstHref = list.find(
    (entry) => entry && typeof entry === 'object' && entry['@_href'],
  );
  if (firstHref) return decodeHtml(String(firstHref['@_href']));
  const firstString = list.find((entry) => typeof entry === 'string');
  return firstString ? decodeHtml(firstString) : '';
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripPublisherSuffix(title, sourceName) {
  return title
    .replace(new RegExp(`\\s[-–—]\\s${escapeRegExp(sourceName)}$`, 'i'), '')
    .trim();
}

export function cleanDescription(text) {
  let out = String(text ?? '')
    .replace(/^arXiv:\S+\s+Announce Type:\s*\S+\s+Abstract:\s*/i, '')
    .replace(/\s*The post [\s\S]*? appeared first on [^\n.]*\.?\s*$/i, '')
    .replace(/\s*(?:The\s+)?\[(?:\.{2,3}|…)\]\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip stacked leading feed boilerplate prefixes (reading time, promos, crumbs, "Read more...").
  const leadingPatterns = [
    /^\d+\s+min(?:ute)?s?\s+read\b[\s·\-–—|:]*/i,
    /^Explore\s+Hubble\s+Science\b[\s·\-–—|:]*/i,
    /^(?:Home|News|Science|Space|World|India)\s*[>»/›]\s*(?:[^.!?]{1,40}[>»/›]\s*)*/i,
    /^Read\s+more(?:\s+about\s+[^.!?]+)?[.!:]?\s*/i,
    /^(?:Background|Abstract|Introduction|Summary|Author summary)\s+/i,
  ];
  for (let pass = 0; pass < 3; pass++) {
    const before = out;
    for (const re of leadingPatterns) {
      out = out.replace(re, '').trim();
    }
    if (out === before) break;
  }
  return out;
}

const NAV_MENU_BOILERPLATE_RE =
  /(?:hubble home\s+overview|about hubble\s+the history|skip to (?:main )?content|explore\s+[a-z][a-z\s]{0,24}\s+science\b|mission operations\s+science highlights)/i;

function isNavMenuText(text) {
  if (!text) return true;
  const trimmed = text.trim();
  if (NAV_MENU_BOILERPLATE_RE.test(trimmed)) return true;
  const words = trimmed.split(/\s+/);
  if (words.length >= 6 && !/[.!?।]/.test(trimmed)) {
    const titleCaseCount = words.filter((w) => /^[A-Z]/.test(w)).length;
    if (titleCaseCount / words.length >= 0.7) return true;
  }
  return false;
}

export function isWeakSummary(text) {
  if (!text) return true;
  const trimmed = text.trim();
  if (trimmed.length < 20) return true;
  if (isNavMenuText(trimmed)) return true;
  if (
    /^(?:get caught up|read more|click here|watch now|listen now|full story)\.?$/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  if (/^source:\s*bloomberg,\s*\d+:\d+/i.test(trimmed)) return true;
  return false;
}

export function truncateAtWord(text, maxLen = 220) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen - 3);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(
    /[,;:.\-–—\s]+$/,
    '',
  );
  return `${trimmed}...`;
}

function isBoilerplateItem(title, description, link = '') {
  if (!title) return true;
  if (/\(Podcast\)/i.test(title)) return true;
  if (/^(?:Correction|Retraction|Expression of Concern):/i.test(title)) return true;
  if (/bloomberg\.com\/news\/audio\//i.test(link)) return true;
  if (/^Source:\s*Bloomberg,\s*\d+:\d+/i.test(description)) return true;
  if (/^APOD:/i.test(title) && /Archive Submissions Search/i.test(description)) return true;
  if (/Today[’']s APOD Archive Submissions/i.test(description)) return true;
  if (/^Written by .*Earth planning date:/i.test(description)) return true;
  return false;
}

export function parsePublishedAtIso(rawDate) {
  if (typeof rawDate !== 'string' || !rawDate.trim()) return undefined;
  const parsed = new Date(rawDate.trim());
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export function formatDateLabel(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildTakeaways() {
  // Do not synthesize redundant takeaways by splitting the summary into sentences.
  // Only genuinely distinct points populated from structured data should appear here.
  return [];
}

export function normalizeTitleKey(title = '') {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function scoreStoryWeight(item) {
  const title = item?.title || '';
  const summary = item?.summary || '';
  let score = 0;

  for (const pattern of STRONG_IMPACT_PATTERNS) {
    if (pattern.test(title)) {
      score += 2;
    } else if (pattern.test(summary)) {
      score += 1;
    }
  }

  for (const pattern of MILD_IMPACT_PATTERNS) {
    if (pattern.test(title)) {
      score += 1;
    } else if (pattern.test(summary)) {
      score += 0.5;
    }
  }

  return score;
}

export function computePinnedUntil(publishedAtIso) {
  if (!publishedAtIso) return undefined;
  const pubMs = Date.parse(publishedAtIso);
  if (Number.isNaN(pubMs)) return undefined;
  return new Date(pubMs + PIN_DURATION_MS).toISOString();
}

function extractAuthor(entry) {
  const rawNodes = [
    ...asArray(entry?.['dc:creator']),
    ...asArray(entry?.author),
  ];
  const names = [];
  const seen = new Set();

  for (const node of rawNodes) {
    const candidate =
      node && typeof node === 'object' && 'name' in node
        ? getNodeText(node.name)
        : getNodeText(node);
    const cleaned = candidate.replace(/^by\s+/i, '').trim();
    if (!cleaned) continue;
    // Skip bare email-only author fields.
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(cleaned);
    }
  }

  if (names.length === 0) return '';
  const joined = names.join(', ');
  return joined.length > 120 ? truncateAtWord(joined, 120) : joined;
}

function asArray(val) {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

export function parseFeedItems(
  xml,
  sourceConfig,
  limit = 10,
  { now = new Date(), maxAgeMs = DEFAULT_MAX_AGE_MS, blocklist = { urls: [], domains: [] } } = {},
) {
  let parsedDoc;
  try {
    parsedDoc = xmlParser.parse(xml);
  } catch {
    return [];
  }

  const rssItems = asArray(parsedDoc?.rss?.channel?.item);
  const atomEntries = asArray(parsedDoc?.feed?.entry);
  const isAtom = rssItems.length === 0 && atomEntries.length > 0;
  const rawEntries = isAtom ? atomEntries : rssItems;
  const nowMs = now.getTime();
  const candidates = [];

  for (const entry of rawEntries) {
    const rawTitle = getNodeText(entry?.title);
    const rawLink = isAtom ? getAtomLink(entry?.link) : getNodeText(entry?.link);
    const canonicalUrl = normalizeUrl(rawLink);
    if (!canonicalUrl || isBlocked(canonicalUrl, blocklist)) continue;

    const rawSummaryHtml = isAtom
      ? getRawNodeString(entry?.summary)
      : getRawNodeString(entry?.description);
    const rawContentHtml = isAtom
      ? getRawNodeString(entry?.content)
      : getRawNodeString(entry?.['content:encoded']);
    const rawDescHtml = rawContentHtml || rawSummaryHtml;
    const summaryCandidate = rawSummaryHtml ? cleanDescription(decodeHtml(rawSummaryHtml)) : '';
    const contentCandidate = rawContentHtml ? cleanDescription(decodeHtml(rawContentHtml)) : '';
    const rawDesc =
      summaryCandidate && !isWeakSummary(summaryCandidate)
        ? summaryCandidate
        : contentCandidate || summaryCandidate;
    const rawDate = isAtom
      ? getNodeText(entry?.published) || getNodeText(entry?.updated)
      : getNodeText(entry?.pubDate);

    const title = stripPublisherSuffix(rawTitle, sourceConfig.sourceName);
    if (!title) continue;
    // Keep India News strictly English by skipping Devanagari/Indic-script headlines.
    if (sourceConfig.category === 'india' && /[\u0900-\u0DFF]/.test(title)) continue;
    if (isBoilerplateItem(title, rawDesc, canonicalUrl)) continue;

    const publishedAtIso = parsePublishedAtIso(rawDate);
    if (publishedAtIso) {
      const publishedMs = Date.parse(publishedAtIso);
      // Reject future-dated items (> 1 hour ahead) and stale items past maxAgeMs.
      if (publishedMs > nowMs + HOUR_MS) continue;
      if (nowMs - publishedMs > maxAgeMs) continue;
    }

    const cleanedDesc = cleanDescription(rawDesc);
    const fallbackUsed = isWeakSummary(cleanedDesc);
    const summary = fallbackUsed
      ? `Open the brief to read this story from ${sourceConfig.sourceName}.`
      : truncateAtWord(cleanedDesc, 220);

    const normTitle = normalizeTitleKey(title);
    const extractedParagraphs = splitLongParagraphs(extractParagraphs(rawDescHtml)).filter(
      (p) => normalizeTitleKey(p) !== normTitle && !isNavMenuText(p),
    );
    const fullContent =
      extractedParagraphs.length > 0
        ? extractedParagraphs
        : fallbackUsed || normalizeTitleKey(cleanedDesc) === normTitle
          ? []
          : [cleanedDesc];

    const author = extractAuthor(entry);
    const licenseName =
      typeof sourceConfig.licenseName === 'string' && sourceConfig.licenseName.trim()
        ? sourceConfig.licenseName.trim()
        : '';
    const licenseUrl =
      typeof sourceConfig.licenseUrl === 'string'
        ? normalizeUrl(sourceConfig.licenseUrl)
        : null;

    const rawItem = {
      id: hashStoryId(sourceConfig.category, canonicalUrl),
      category: sourceConfig.category,
      title,
      summary,
      ...(author ? { author } : {}),
      ...(licenseName ? { licenseName } : {}),
      ...(licenseUrl ? { licenseUrl } : {}),
      ...(fullContent.length > 0 ? { fullContent } : {}),
      keyTakeaways: buildTakeaways(),
      sourceName: sourceConfig.sourceName,
      sourceUrl: canonicalUrl,
      publishedAt: formatDateLabel(publishedAtIso),
      ...(publishedAtIso ? { publishedAtIso } : {}),
      readTime: computeReadTime(fullContent, summary),
      impactLabel: sourceConfig.impactLabel,
    };

    candidates.push(stripUnlicensedContent(rawItem));
  }

  // Sort newest-first; undated items appear after dated items.
  candidates.sort((a, b) => {
    const aTime = a.publishedAtIso ? Date.parse(a.publishedAtIso) : -1;
    const bTime = b.publishedAtIso ? Date.parse(b.publishedAtIso) : -1;
    return bTime - aTime;
  });

  // Prefer free stories over paywalled STAT+: items whenever free stories exist.
  const preferred = [];
  const paywalledFallback = [];
  for (const item of candidates) {
    if (/^STAT\+:/i.test(item.title)) {
      if (paywalledFallback.length < limit) paywalledFallback.push(item);
    } else {
      preferred.push(item);
    }
  }

  return [...preferred, ...paywalledFallback].slice(0, limit);
}

const BEAT_SPECIFICITY = {
  india: 3,
  ai: 2,
  cyber: 2,
  health: 2,
  space: 2,
  world: 1,
};

function metadataRichness(item) {
  return (
    (hasConfirmedLicense(item) ? 100 : 0) +
    (item.author ? 40 : 0) +
    (Array.isArray(item.fullContent) ? item.fullContent.join(' ').length * 0.1 : 0) +
    (typeof item.summary === 'string' ? item.summary.length : 0)
  );
}

function dedupeWithinPool(entries) {
  const result = [];
  const byUrl = new Map();
  const byTitle = new Map();

  for (const entry of entries) {
    const urlKey = entry.item.sourceUrl;
    const titleKey = normalizeTitleKey(entry.item.title);
    const existingIdx = byUrl.has(urlKey)
      ? byUrl.get(urlKey)
      : titleKey && byTitle.has(titleKey)
        ? byTitle.get(titleKey)
        : undefined;

    if (existingIdx !== undefined) {
      // Keep the richer version if a duplicate appears inside the same beat.
      if (metadataRichness(entry.item) > metadataRichness(result[existingIdx].item)) {
        result[existingIdx] = entry;
        byUrl.set(result[existingIdx].item.sourceUrl, existingIdx);
        const newTitleKey = normalizeTitleKey(result[existingIdx].item.title);
        if (newTitleKey) byTitle.set(newTitleKey, existingIdx);
      }
      continue;
    }

    const idx = result.length;
    result.push(entry);
    byUrl.set(urlKey, idx);
    if (titleKey) byTitle.set(titleKey, idx);
  }

  return result;
}

export function mergeEdition({
  feeds = FEEDS,
  existingItems = [],
  fetchedByCategory = new Map(),
  blocklist = { urls: [], domains: [] },
  now = new Date(),
}) {
  const nowMs = now.getTime();
  const mergedItems = [];
  const weightScores = new Map();
  const poolsByCategory = new Map();
  let totalFreshCount = 0;

  for (const feed of feeds) {
    const category = feed.category;
    const defaultImpact = feed.impactLabel;
    const freshList = (fetchedByCategory.get(category) ?? []).filter(
      (item) => normalizeUrl(item.sourceUrl) && !isBlocked(item.sourceUrl, blocklist),
    );
    totalFreshCount += freshList.length;

    const allowedSources =
      Array.isArray(feed.sources) && feed.sources.length > 0
        ? new Set([
            ...feed.sources.map((s) => s.sourceName),
            ...(feed.fallbackSource ? [feed.fallbackSource.sourceName] : []),
          ])
        : null;

    const previousCategoryItems = existingItems.filter((item) => {
      if (!item || item.category !== category || !item.title) return false;
      const canonical = normalizeUrl(item.sourceUrl);
      if (!canonical || isBlocked(canonical, blocklist)) return false;
      if (new URL(canonical).hostname === 'news.google.com') return false;
      if (allowedSources && !allowedSources.has(item.sourceName)) return false;
      return true;
    });

    // Outage protection: if all sources for this category failed, retain previous valid items.
    if (freshList.length === 0) {
      const preservedPool = previousCategoryItems.map((prev) => {
        const canonical = normalizeUrl(prev.sourceUrl);
        const preserved = {
          ...prev,
          id: hashStoryId(category, canonical),
          sourceUrl: canonical,
          impactLabel: defaultImpact,
          featured: false,
        };
        delete preserved.featured;
        if (
          preserved.pinnedUntil &&
          (Number.isNaN(Date.parse(preserved.pinnedUntil)) ||
            Date.parse(preserved.pinnedUntil) <= nowMs)
        ) {
          preserved.weightage = 'standard';
          delete preserved.pinnedUntil;
        }
        return { item: preserved, score: scoreStoryWeight(preserved) };
      });
      poolsByCategory.set(category, dedupeWithinPool(preservedPool));
      continue;
    }

    const activePinned = previousCategoryItems
      .filter(
        (item) =>
          item.weightage === 'high' &&
          item.pinnedUntil &&
          !Number.isNaN(Date.parse(item.pinnedUntil)) &&
          Date.parse(item.pinnedUntil) > nowMs &&
          scoreStoryWeight(item) >= HIGH_WEIGHT_THRESHOLD,
      )
      .map((item) => {
        const canonical = normalizeUrl(item.sourceUrl);
        return {
          item: {
            ...item,
            id: hashStoryId(category, canonical),
            sourceUrl: canonical,
            impactLabel: defaultImpact,
          },
          score: scoreStoryWeight(item),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_PINNED_PER_CATEGORY);

    const activePinnedByUrl = new Map(activePinned.map((e) => [e.item.sourceUrl, e.item]));
    const activePinnedByTitle = new Map(
      activePinned.map((e) => [normalizeTitleKey(e.item.title), e.item]),
    );

    const scoredFresh = freshList.map((raw) => {
      const canonical = normalizeUrl(raw.sourceUrl);
      const existingPin =
        activePinnedByUrl.get(canonical) ??
        activePinnedByTitle.get(normalizeTitleKey(raw.title));
      const score = scoreStoryWeight(raw);
      const isHigh = score >= HIGH_WEIGHT_THRESHOLD || Boolean(existingPin);
      const pinnedUntil = isHigh
        ? existingPin?.pinnedUntil ?? computePinnedUntil(raw.publishedAtIso)
        : undefined;
      const isPinActive = Boolean(
        pinnedUntil &&
          !Number.isNaN(Date.parse(pinnedUntil)) &&
          Date.parse(pinnedUntil) > nowMs,
      );

      const item = {
        ...raw,
        id: hashStoryId(category, canonical),
        sourceUrl: canonical,
        impactLabel: defaultImpact,
        weightage: isHigh && isPinActive ? 'high' : 'standard',
        ...(isHigh && isPinActive ? { pinnedUntil } : {}),
      };
      return { item, score };
    });

    poolsByCategory.set(category, dedupeWithinPool([...activePinned, ...scoredFresh]));
  }

  if (totalFreshCount === 0) {
    return { items: [], totalFreshCount: 0, leadItem: null };
  }

  // Assign each cross-beat duplicate strictly to the most specific beat (e.g. `india` > `world`),
  // breaking ties by metadata richness (confirmed licence, author, longer summary).
  const preferredBeatByUrl = new Map();
  const preferredBeatByTitle = new Map();
  const rankEntry = (category, item) =>
    (BEAT_SPECIFICITY[category] ?? 1) * 100000 + metadataRichness(item);

  for (const [category, pool] of poolsByCategory.entries()) {
    for (const { item } of pool) {
      const rank = rankEntry(category, item);
      const prevUrl = preferredBeatByUrl.get(item.sourceUrl);
      if (!prevUrl || rank > prevUrl.rank) {
        preferredBeatByUrl.set(item.sourceUrl, { category, rank });
      }
      const tKey = normalizeTitleKey(item.title);
      if (tKey) {
        const prevTitle = preferredBeatByTitle.get(tKey);
        if (!prevTitle || rank > prevTitle.rank) {
          preferredBeatByTitle.set(tKey, { category, rank });
        }
      }
    }
  }

  const globalSeenUrls = new Set();
  const globalSeenTitles = new Set();

  for (const feed of feeds) {
    const category = feed.category;
    const pool = poolsByCategory.get(category) ?? [];
    const selected = [];

    for (const entry of pool) {
      if (selected.length >= 3) break;
      const urlKey = entry.item.sourceUrl;
      const tKey = normalizeTitleKey(entry.item.title);
      if (preferredBeatByUrl.get(urlKey)?.category !== category) continue;
      if (tKey && preferredBeatByTitle.get(tKey)?.category !== category) continue;
      if (globalSeenUrls.has(urlKey)) continue;
      if (tKey && globalSeenTitles.has(tKey)) continue;

      globalSeenUrls.add(urlKey);
      if (tKey) globalSeenTitles.add(tKey);
      selected.push(entry);
    }

    for (const { item, score } of selected) {
      const cleaned = { ...item };
      delete cleaned.featured;
      if (cleaned.weightage !== 'high') {
        delete cleaned.pinnedUntil;
      }
      mergedItems.push(cleaned);
      weightScores.set(cleaned.id, score);
    }
  }

  // Pick single highest-weightage item across all categories as featured Lead Story.
  let leadItem = mergedItems[0];
  let bestRank = -1;
  for (const item of mergedItems) {
    const score = weightScores.get(item.id) ?? 0;
    const pinnedBonus = item.weightage === 'high' ? 0.5 : 0;
    const rank = score + pinnedBonus;
    if (rank > bestRank) {
      bestRank = rank;
      leadItem = item;
    }
  }
  leadItem.featured = true;
  leadItem.impactLabel = 'Lead Story';

  const sanitizedItems = mergedItems.map((item) => stripUnlicensedContent(item));
  const sanitizedLead = sanitizedItems.find((i) => i.featured) ?? sanitizedItems[0];
  return { items: sanitizedItems, totalFreshCount, leadItem: sanitizedLead };
}

function readExistingEditionItems() {
  // Prefer split JSON files under public/data/.
  if (fs.existsSync(SLIM_EDITION_FILE)) {
    try {
      const slim = JSON.parse(fs.readFileSync(SLIM_EDITION_FILE, 'utf8'));
      const fullMap = fs.existsSync(FULL_EDITION_FILE)
        ? JSON.parse(fs.readFileSync(FULL_EDITION_FILE, 'utf8'))?.fullContents ?? {}
        : {};
      const hiMap = fs.existsSync(HI_EDITION_FILE)
        ? JSON.parse(fs.readFileSync(HI_EDITION_FILE, 'utf8'))?.translations ?? {}
        : {};
      const items = Array.isArray(slim?.items) ? slim.items : [];
      return items.map((item) => ({
        ...item,
        ...(Array.isArray(fullMap[item.id]) ? { fullContent: fullMap[item.id] } : {}),
        ...(hiMap[item.id] ? { hi: hiMap[item.id] } : {}),
      }));
    } catch {
      // Fall back to legacy inline DAILY_EDITION marker if JSON files are incomplete.
    }
  }

  if (!fs.existsSync(OUTPUT_FILE)) return [];
  const existingFile = fs.readFileSync(OUTPUT_FILE, 'utf8');
  const marker = 'export const DAILY_EDITION: DailyEdition =';
  const markerIndex = existingFile.indexOf(marker);
  if (markerIndex === -1) return [];
  const rawObject = existingFile
    .slice(markerIndex + marker.length)
    .trim()
    .replace(/;\s*$/, '');
  try {
    const parsed = JSON.parse(rawObject);
    return Array.isArray(parsed?.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export function hasConfirmedLicense(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.sourceName === 'DD News' || item.sourceName === 'DD News Business') {
    return false;
  }
  return typeof item.licenseName === 'string' && item.licenseName.trim().length > 0;
}

export function stripUnlicensedContent(item) {
  if (!item || hasConfirmedLicense(item)) return item;
  const copy = { ...item };
  if (typeof copy.summary === 'string' && copy.summary.length > 280) {
    copy.summary = truncateAtWord(copy.summary, 280);
  }
  delete copy.fullContent;
  if (copy.hi && typeof copy.hi === 'object') {
    const hiCopy = { ...copy.hi };
    delete hiCopy.fullContent;
    copy.hi = hiCopy;
  }
  copy.readTime = computeReadTime([], copy.summary ?? '');
  return copy;
}

export function computeEditionId(items) {
  const payload = (Array.isArray(items) ? items : []).map((it) => ({
    id: it.id,
    title: it.title,
    summary: it.summary,
    sourceUrl: it.sourceUrl,
    author: it.author ?? '',
    licenseName: it.licenseName ?? '',
    licenseUrl: it.licenseUrl ?? '',
    featured: Boolean(it.featured),
    weightage: it.weightage ?? 'standard',
    pinnedUntil: it.pinnedUntil ?? '',
    impactLabel: it.impactLabel ?? '',
    fullContent: Array.isArray(it.fullContent) ? it.fullContent : [],
    hi: it.hi ?? null,
  }));
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 12);
}

export function escapeJsonForHtmlScript(jsonText) {
  return String(jsonText)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildSplitEditionFiles({ dateLabel, editionNumber, updatedAt, items }) {
  const normalizedItems = (Array.isArray(items) ? items : []).map((item) =>
    stripUnlicensedContent(item),
  );
  const editionId = computeEditionId(normalizedItems);
  const slimItems = normalizedItems.map((item) => {
    const copy = { ...item };
    delete copy.fullContent;
    delete copy.hi;
    return copy;
  });

  const fullContents = {};
  const translations = {};
  for (const item of normalizedItems) {
    if (Array.isArray(item.fullContent) && item.fullContent.length > 0) {
      fullContents[item.id] = item.fullContent;
    }
    if (item.hi && item.hi.title) {
      translations[item.id] = item.hi;
    }
  }

  return {
    editionId,
    slim: {
      editionId,
      dateLabel,
      editionNumber,
      updatedAt,
      items: slimItems,
    },
    full: { editionId, fullContents },
    hi: { editionId, translations },
  };
}

async function fetchSingleSource(sourceConfig, limit, options) {
  try {
    const res = await fetch(sourceConfig.url, {
      headers: { 'User-Agent': 'AxionBrief-RSS-Bot/1.0' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const parsed = parseFeedItems(xml, sourceConfig, limit, options);
    if (parsed.length > 0) {
      console.log(
        `✓ [${sourceConfig.category}] Loaded ${parsed.length} item(s) from ${sourceConfig.sourceName} (${sourceConfig.url})`,
      );
      return parsed;
    }
    console.warn(`! [${sourceConfig.category}] No fresh valid items from ${sourceConfig.sourceName}`);
  } catch (err) {
    console.warn(
      `! [${sourceConfig.category}] Failed ${sourceConfig.sourceName} (${sourceConfig.url}): ${err.message}`,
    );
  }
  return [];
}

async function fetchFeed(feedConfig, options) {
  const feedOpts = { ...options, maxAgeMs: feedConfig.maxAgeMs ?? DEFAULT_MAX_AGE_MS };

  if (Array.isArray(feedConfig.sources)) {
    const collected = [];
    const seenUrls = new Set();
    const seenTitles = new Set();

    const perSourceResults = await Promise.all(
      feedConfig.sources.map((src) =>
        fetchSingleSource(
          {
            category: feedConfig.category,
            impactLabel: feedConfig.impactLabel,
            sourceName: src.sourceName,
            url: src.url,
            licenseName: src.licenseName ?? '',
            licenseUrl: src.licenseUrl ?? '',
            allowPageScrape: src.allowPageScrape === true,
          },
          5,
          feedOpts,
        ),
      ),
    );

    // Pass 1: pick the newest unique item from each source for diversity.
    for (const group of perSourceResults) {
      const candidate = group.find(
        (item) =>
          !seenUrls.has(item.sourceUrl) &&
          !seenTitles.has(normalizeTitleKey(item.title)),
      );
      if (candidate && collected.length < 3) {
        seenUrls.add(candidate.sourceUrl);
        seenTitles.add(normalizeTitleKey(candidate.title));
        collected.push(candidate);
      }
    }

    // Pass 2: backfill from remaining sibling items.
    if (collected.length < 3) {
      for (const group of perSourceResults) {
        for (const item of group) {
          const tKey = normalizeTitleKey(item.title);
          if (!seenUrls.has(item.sourceUrl) && !seenTitles.has(tKey) && collected.length < 3) {
            seenUrls.add(item.sourceUrl);
            seenTitles.add(tKey);
            collected.push(item);
          }
        }
      }
    }

    // Pass 3: explicit fallbackSource if still fewer than 3 stories.
    if (collected.length < 3 && feedConfig.fallbackSource) {
      const fallbackItems = await fetchSingleSource(
        {
          category: feedConfig.category,
          impactLabel: feedConfig.impactLabel,
          sourceName: feedConfig.fallbackSource.sourceName,
          url: feedConfig.fallbackSource.url,
          licenseName: feedConfig.fallbackSource.licenseName ?? '',
          licenseUrl: feedConfig.fallbackSource.licenseUrl ?? '',
          allowPageScrape: feedConfig.fallbackSource.allowPageScrape === true,
        },
        5,
        feedOpts,
      );
      for (const item of fallbackItems) {
        const tKey = normalizeTitleKey(item.title);
        if (!seenUrls.has(item.sourceUrl) && !seenTitles.has(tKey) && collected.length < 3) {
          seenUrls.add(item.sourceUrl);
          seenTitles.add(tKey);
          collected.push(item);
        }
      }
      console.log(
        `↳ [${feedConfig.category}] Checked fallback source ${feedConfig.fallbackSource.sourceName}`,
      );
    }

    return collected;
  }

  return fetchSingleSource(feedConfig, 3, feedOpts);
}

function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

const IMPACT_LABEL_HI = {
  'Lead Story': 'मुख्य समाचार',
  'AI Research': 'एआई शोध',
  'Gov Advisory': 'सरकारी अलर्ट',
  'Public Health': 'जन स्वास्थ्य',
  'Space Ops': 'अंतरिक्ष अभियान',
  Global: 'वैश्विक',
  'India Dispatch': 'भारत समाचार',
};

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const LATIN_ALPHA_RE = /[A-Za-z]/;

export function computeSourceHash(item) {
  const payload = JSON.stringify({
    title: item?.title ?? '',
    summary: item?.summary ?? '',
    keyTakeaways: Array.isArray(item?.keyTakeaways) ? item.keyTakeaways : [],
    fullContent: Array.isArray(item?.fullContent) ? item.fullContent : [],
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 12);
}

function isTranslatedSegmentValid(sourceText, translatedText) {
  if (typeof translatedText !== 'string' || !translatedText.trim()) return false;
  if (LATIN_ALPHA_RE.test(sourceText ?? '') && !DEVANAGARI_RE.test(translatedText)) {
    return false;
  }
  return true;
}

export function hasValidHindiCache(item, cachedHi) {
  if (!cachedHi || typeof cachedHi !== 'object') return false;
  if (!cachedHi.sourceHash || cachedHi.sourceHash !== computeSourceHash(item)) {
    return false;
  }
  if (!isTranslatedSegmentValid(item.title, cachedHi.title)) {
    return false;
  }
  if (!isTranslatedSegmentValid(item.summary, cachedHi.summary)) {
    return false;
  }

  const srcTakeaways = Array.isArray(item.keyTakeaways) ? item.keyTakeaways : [];
  const hiTakeaways = Array.isArray(cachedHi.keyTakeaways) ? cachedHi.keyTakeaways : [];
  if (srcTakeaways.length > 0) {
    if (hiTakeaways.length !== srcTakeaways.length) return false;
    for (let i = 0; i < srcTakeaways.length; i++) {
      if (!isTranslatedSegmentValid(srcTakeaways[i], hiTakeaways[i])) return false;
    }
  }

  const srcParas = Array.isArray(item.fullContent) ? item.fullContent : [];
  const hiParas = Array.isArray(cachedHi.fullContent) ? cachedHi.fullContent : [];
  if (srcParas.length > 0) {
    if (hiParas.length !== srcParas.length) return false;
    for (let i = 0; i < srcParas.length; i++) {
      if (!isTranslatedSegmentValid(srcParas[i], hiParas[i])) return false;
    }
  }
  return true;
}

/**
 * Splits arbitrarily long text into bounded chunks <= maxLen without recursion.
 * Prefers sentence boundaries, then word boundaries, then exact character slices.
 */
export function splitTextHard(text, maxLen = 1200) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  let remaining = clean;

  while (remaining.length > maxLen) {
    const windowSlice = remaining.slice(0, maxLen);
    const sentenceBreak = Math.max(
      windowSlice.lastIndexOf('. '),
      windowSlice.lastIndexOf('! '),
      windowSlice.lastIndexOf('? '),
    );
    let cut = -1;
    if (sentenceBreak >= Math.floor(maxLen * 0.45)) {
      cut = sentenceBreak + 1;
    } else {
      const spaceBreak = windowSlice.lastIndexOf(' ');
      if (spaceBreak > 0) {
        cut = spaceBreak;
      } else {
        // Single token longer than maxLen: hard-slice at character boundary.
        cut = maxLen;
      }
    }

    const chunk = remaining.slice(0, cut).trim();
    if (chunk) chunks.push(chunk);
    remaining = remaining.slice(cut).trimStart();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

async function translateChunkWithGoogle(text) {
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q=' +
    encodeURIComponent(text);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AxionBrief-RSS-Bot/1.0' },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`Google translate HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.[0])) return null;
  const joined = data[0]
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
  return joined || null;
}

async function translateChunkWithMyMemory(text) {
  if (text.length > 480) return null;
  const url =
    'https://api.mymemory.translated.net/get?q=' +
    encodeURIComponent(text) +
    '&langpair=en|hi';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AxionBrief-RSS-Bot/1.0' },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  return typeof translated === 'string' && translated.trim() ? translated.trim() : null;
}

async function translateSingleChunkToHindi(chunk) {
  try {
    const google = await translateChunkWithGoogle(chunk);
    if (google && isTranslatedSegmentValid(chunk, google)) return google;
  } catch {
    // Fall back to MyMemory below.
  }

  try {
    const fallback = await translateChunkWithMyMemory(chunk);
    if (fallback && isTranslatedSegmentValid(chunk, fallback)) return fallback;
  } catch {
    // Return null so caller omits failed translation and retries next run.
  }

  return null;
}

export async function translateTextToHindi(text, chunkTranslator = translateSingleChunkToHindi) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) return '';

  const chunks = splitTextHard(clean, 1200);
  const translatedParts = [];
  for (const chunk of chunks) {
    const translated = await chunkTranslator(chunk);
    if (!translated || !isTranslatedSegmentValid(chunk, translated)) {
      return null;
    }
    translatedParts.push(translated);
  }
  return translatedParts.join(' ');
}

export async function translateParagraphsToHindi(
  paragraphs,
  translateFn = translateTextToHindi,
) {
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) return [];
  const sep = '\n\n[[AXSEP]]\n\n';
  const batched = paragraphs.join(sep);

  if (batched.length <= 1200) {
    const res = await translateFn(batched);
    if (res) {
      const split = res
        .split(/\s*\[\[\s*AXSEP\s*\]\]\s*/i)
        .map((s) => s.trim())
        .filter(Boolean);
      if (
        split.length === paragraphs.length &&
        split.every((seg, i) => isTranslatedSegmentValid(paragraphs[i], seg))
      ) {
        return split;
      }
    }
  }

  // Translate individually; any single failure invalidates the whole field so next run retries.
  const out = [];
  for (const para of paragraphs) {
    const translated = await translateFn(para);
    if (!translated || !isTranslatedSegmentValid(para, translated)) {
      return null;
    }
    out.push(translated);
  }
  return out;
}

async function translateItemToHindi(item, existingById) {
  const cachedHi = existingById.get(item.id)?.hi ?? item.hi;
  const hiImpactLabel = IMPACT_LABEL_HI[item.impactLabel] ?? item.impactLabel;
  const sourceHash = computeSourceHash(item);

  if (hasValidHindiCache(item, cachedHi)) {
    return {
      ...item,
      hi: {
        ...cachedHi,
        impactLabel: hiImpactLabel,
        sourceHash,
      },
    };
  }

  try {
    const title = await translateTextToHindi(item.title);
    const summary = await translateTextToHindi(item.summary);
    if (!isTranslatedSegmentValid(item.title, title) || !isTranslatedSegmentValid(item.summary, summary)) {
      console.warn(`! [hi] Skipped translation for: ${item.title.slice(0, 60)}`);
      return item;
    }

    const hasTakeaways = Array.isArray(item.keyTakeaways) && item.keyTakeaways.length > 0;
    const keyTakeaways = hasTakeaways
      ? await translateParagraphsToHindi(item.keyTakeaways)
      : [];
    if (hasTakeaways && keyTakeaways === null) {
      console.warn(`! [hi] Incomplete keyTakeaways translation; will retry: ${item.title.slice(0, 50)}`);
    }

    const hasFullContent = Array.isArray(item.fullContent) && item.fullContent.length > 0;
    const fullContent = hasFullContent
      ? await translateParagraphsToHindi(item.fullContent)
      : undefined;
    if (hasFullContent && fullContent === null) {
      console.warn(`! [hi] Incomplete fullContent translation; will retry: ${item.title.slice(0, 50)}`);
    }

    return {
      ...item,
      hi: {
        title,
        summary,
        keyTakeaways: keyTakeaways ?? [],
        ...(fullContent ? { fullContent } : {}),
        impactLabel: hiImpactLabel,
        sourceHash,
      },
    };
  } catch (err) {
    console.warn(`! [hi] Translation failed for "${item.title.slice(0, 50)}": ${err.message}`);
    return item;
  }
}

async function main() {
  const now = new Date();
  const blocklist = loadBlocklist();
  const existingItems = readExistingEditionItems();

  console.log('Fetching latest RSS/Atom feeds for AxionBrief...');
  const results = await Promise.all(
    FEEDS.map((feed) => fetchFeed(feed, { now, blocklist })),
  );
  const fetchedByCategory = new Map(
    FEEDS.map((feed, idx) => [feed.category, results[idx] ?? []]),
  );

  const { items: mergedItems, totalFreshCount } = mergeEdition({
    feeds: FEEDS,
    existingItems,
    fetchedByCategory,
    blocklist,
    now,
  });

  if (totalFreshCount === 0 || mergedItems.length === 0) {
    console.error(
      'Zero fresh stories fetched across all categories. Leaving src/data/dailyBriefing.ts untouched.',
    );
    process.exit(1);
  }

  // Enrich short RSS excerpts (< 450 chars) ONLY for sources opted in via allowPageScrape: true.
  const sourceAllowScrape = new Map();
  for (const feed of FEEDS) {
    for (const src of feed.sources ?? []) {
      sourceAllowScrape.set(src.sourceName, src.allowPageScrape === true);
    }
    if (feed.fallbackSource) {
      sourceAllowScrape.set(
        feed.fallbackSource.sourceName,
        feed.fallbackSource.allowPageScrape === true,
      );
    }
  }
  const enrichedItems = await Promise.all(
    mergedItems.map((item) =>
      enrichItemFullContent(item, blocklist, {
        allowPageScrape:
          hasConfirmedLicense(item) && sourceAllowScrape.get(item.sourceName) === true,
      }),
    ),
  );

  // Build-time Hindi translation with carry-forward cache keyed by stable story ID.
  const existingById = new Map(existingItems.map((item) => [item.id, item]));
  let cachedCount = 0;
  let translatedCount = 0;
  const localizedItems = [];
  for (let i = 0; i < enrichedItems.length; i += 3) {
    const batch = enrichedItems.slice(i, i + 3);
    const resultsBatch = await Promise.all(
      batch.map(async (item) => {
        const hadCache = hasValidHindiCache(item, existingById.get(item.id)?.hi ?? item.hi);
        const updated = await translateItemToHindi(item, existingById);
        if (updated.hi) {
          if (hadCache) cachedCount += 1;
          else translatedCount += 1;
        }
        return updated;
      }),
    );
    localizedItems.push(...resultsBatch);
  }
  console.log(
    `✓ [hi] Hindi cache: ${cachedCount} carried forward, ${translatedCount} newly translated.`,
  );
  const finalLead = localizedItems.find((i) => i.featured) ?? localizedItems[0];

  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const timeIst = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
  const editionNumber = `Edition #${getDayOfYear(now)}`;

  const split = buildSplitEditionFiles({
    dateLabel,
    editionNumber,
    updatedAt: `Updated ${timeIst} IST`,
    items: localizedItems,
  });

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SLIM_EDITION_FILE, `${JSON.stringify(split.slim, null, 2)}\n`, 'utf8');
  fs.writeFileSync(FULL_EDITION_FILE, `${JSON.stringify(split.full, null, 2)}\n`, 'utf8');
  fs.writeFileSync(HI_EDITION_FILE, `${JSON.stringify(split.hi, null, 2)}\n`, 'utf8');

  const highCount = localizedItems.filter((item) => item.weightage === 'high').length;
  console.log(
    `\n✓ Updated public/data/edition-{slim,full,hi}.json (editionId: ${split.editionId}) with ${localizedItems.length} stories (${highCount} high-weightage pinned 24h from publishedAt).`,
  );
  if (finalLead) {
    console.log(`★ Lead Story [${finalLead.category}]: ${finalLead.title}`);
  }
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  main().catch((err) => {
    console.error('RSS update failed:', err);
    process.exit(1);
  });
}
