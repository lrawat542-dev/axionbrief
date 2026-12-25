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
const BLOCKLIST_FILE = path.resolve(__dirname, './blocklist.json');

const HOUR_MS = 60 * 60 * 1000;
const PIN_DURATION_MS = 24 * HOUR_MS;
const DEFAULT_MAX_AGE_MS = 72 * HOUR_MS;
const MAX_PINNED_PER_CATEGORY = 2;
const HIGH_WEIGHT_THRESHOLD = 2;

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
      },
      {
        sourceName: 'arXiv Machine Learning',
        url: 'https://rss.arxiv.org/rss/cs.LG',
      },
      {
        sourceName: 'arXiv Language & AI',
        url: 'https://rss.arxiv.org/rss/cs.CL',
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
      },
      {
        sourceName: 'UK NCSC',
        url: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml',
      },
      {
        sourceName: 'NIST Cybersecurity',
        url: 'https://www.nist.gov/blogs/cybersecurity-insights/rss.xml',
      },
    ],
    fallbackSource: {
      sourceName: 'CISA ICS Advisories',
      url: 'https://www.cisa.gov/cybersecurity-advisories/ics-advisories.xml',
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
      },
      {
        sourceName: 'PLOS Medicine',
        url: 'https://journals.plos.org/plosmedicine/feed/atom',
      },
      {
        sourceName: 'PLOS Global Public Health',
        url: 'https://journals.plos.org/globalpublichealth/feed/atom',
      },
    ],
    fallbackSource: {
      sourceName: 'PLOS ONE',
      url: 'https://journals.plos.org/plosone/feed/atom',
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
      },
      {
        sourceName: 'NASA JPL',
        url: 'https://www.nasa.gov/centers-and-facilities/jpl/feed/',
      },
      {
        sourceName: 'ESA',
        url: 'https://www.esa.int/rssfeed/TopNews',
      },
    ],
    fallbackSource: {
      sourceName: 'NASA Science',
      url: 'https://science.nasa.gov/feed/',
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
      },
      {
        sourceName: 'Global Voices',
        url: 'https://globalvoices.org/feed/',
      },
      {
        sourceName: 'UN Peace & Security',
        url: 'https://news.un.org/feed/subscribe/en/news/topic/peace-and-security/feed/rss.xml',
      },
    ],
    fallbackSource: {
      sourceName: 'UN Climate',
      url: 'https://news.un.org/feed/subscribe/en/news/topic/climate-change/feed/rss.xml',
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

export function decodeHtml(str = '') {
  if (typeof str !== 'string') return '';
  let decoded = str.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  try {
    decoded = decodeEntities(decoded);
  } catch {
    // Keep original string if entity decoder encounters malformed input.
  }
  decoded = decoded
    .replace(/^\s*<p[^>]*>\s*by\b[\s\S]*?<\/p>\s*/i, '')
    .replace(/<[^>]+>/g, ' ');
  // Second pass handles double-encoded entities (e.g., &amp;rsquo; or &lt;p&gt;).
  try {
    decoded = decodeEntities(decoded);
  } catch {
    // Ignore secondary decode errors.
  }
  return decoded
    .replace(/^\s*<p[^>]*>\s*by\b[\s\S]*?<\/p>\s*/i, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function getNodeText(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') {
    return decodeHtml(String(node));
  }
  if (typeof node === 'object' && '#text' in node) {
    return decodeHtml(String(node['#text'] ?? ''));
  }
  return '';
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
  return text
    .replace(/^arXiv:\S+\s+Announce Type:\s*\S+\s+Abstract:\s*/i, '')
    .replace(/^(?:Background|Abstract|Introduction|Summary|Author summary)\s+/i, '')
    .replace(/\s*The post [\s\S]*? appeared first on [^\n.]*\.?\s*$/i, '')
    .replace(/\s*The post [\s\S]*$/i, '')
    .replace(/\s*(?:The\s+)?\[(?:\.{2,3}|…)\]\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isWeakSummary(text) {
  if (!text) return true;
  const trimmed = text.trim();
  if (trimmed.length < 20) return true;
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

    const rawDesc = isAtom
      ? getNodeText(entry?.summary) || getNodeText(entry?.content)
      : getNodeText(entry?.description);
    const rawDate = isAtom
      ? getNodeText(entry?.published) || getNodeText(entry?.updated)
      : getNodeText(entry?.pubDate);

    const title = stripPublisherSuffix(rawTitle, sourceConfig.sourceName);
    if (!title) continue;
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
      ? `Latest report from ${sourceConfig.sourceName}. Open the original link for full coverage.`
      : truncateAtWord(cleanedDesc, 220);

    const item = {
      id: hashStoryId(sourceConfig.category, canonicalUrl),
      category: sourceConfig.category,
      title,
      summary,
      keyTakeaways: buildTakeaways(),
      sourceName: sourceConfig.sourceName,
      sourceUrl: canonicalUrl,
      publishedAt: formatDateLabel(publishedAtIso),
      ...(publishedAtIso ? { publishedAtIso } : {}),
      readTime: '2 min brief',
      impactLabel: sourceConfig.impactLabel,
    };

    candidates.push(item);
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
      for (const prev of previousCategoryItems.slice(0, 3)) {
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
        mergedItems.push(preserved);
        weightScores.set(preserved.id, scoreStoryWeight(preserved));
      }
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

    const selected = [];
    const seenUrls = new Set();
    const seenTitles = new Set();

    // Keep up to MAX_PINNED_PER_CATEGORY active pinned stories first.
    for (const entry of activePinned) {
      const tKey = normalizeTitleKey(entry.item.title);
      if (
        !seenUrls.has(entry.item.sourceUrl) &&
        !seenTitles.has(tKey) &&
        selected.length < 3
      ) {
        seenUrls.add(entry.item.sourceUrl);
        seenTitles.add(tKey);
        selected.push(entry);
      }
    }

    // Fill remaining slots with newest fetched stories.
    for (const entry of scoredFresh) {
      const tKey = normalizeTitleKey(entry.item.title);
      if (
        !seenUrls.has(entry.item.sourceUrl) &&
        !seenTitles.has(tKey) &&
        selected.length < 3
      ) {
        seenUrls.add(entry.item.sourceUrl);
        seenTitles.add(tKey);
        selected.push(entry);
      }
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

  if (totalFreshCount === 0) {
    return { items: [], totalFreshCount: 0, leadItem: null };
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

  return { items: mergedItems, totalFreshCount, leadItem };
}

function readExistingEditionItems(existingFile, marker) {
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

async function main() {
  const existingFile = fs.readFileSync(OUTPUT_FILE, 'utf8');
  const marker = 'export const DAILY_EDITION: DailyEdition =';
  const markerIndex = existingFile.indexOf(marker);

  if (markerIndex === -1) {
    throw new Error('Could not find DAILY_EDITION marker in src/data/dailyBriefing.ts');
  }

  const now = new Date();
  const blocklist = loadBlocklist();
  const existingItems = readExistingEditionItems(existingFile, marker);

  console.log('Fetching latest RSS/Atom feeds for AxionBrief...');
  const results = await Promise.all(
    FEEDS.map((feed) => fetchFeed(feed, { now, blocklist })),
  );
  const fetchedByCategory = new Map(
    FEEDS.map((feed, idx) => [feed.category, results[idx] ?? []]),
  );

  const { items: mergedItems, totalFreshCount, leadItem } = mergeEdition({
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

  const headerSection = existingFile.slice(0, markerIndex);
  const newEdition = {
    dateLabel,
    editionNumber,
    updatedAt: `Updated ${timeIst} IST`,
    items: mergedItems,
  };

  const updatedFile = `${headerSection}${marker} ${JSON.stringify(newEdition, null, 2)};\n`;
  fs.writeFileSync(OUTPUT_FILE, updatedFile, 'utf8');

  const highCount = mergedItems.filter((item) => item.weightage === 'high').length;
  console.log(
    `\n✓ Updated src/data/dailyBriefing.ts with ${mergedItems.length} stories (${highCount} high-weightage pinned 24h from publishedAt).`,
  );
  if (leadItem) {
    console.log(`★ Lead Story [${leadItem.category}]: ${leadItem.title}`);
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
