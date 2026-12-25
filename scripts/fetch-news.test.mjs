import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildTakeaways,
  computePinnedUntil,
  computeReadTime,
  decodeHtml,
  extractArticlePageParagraphs,
  extractParagraphs,
  hashStoryId,
  isBlocked,
  isWeakSummary,
  loadBlocklist,
  mergeEdition,
  normalizeUrl,
  parseFeedItems,
  scoreStoryWeight,
  splitLongParagraphs,
} from './fetch-news.mjs';

test('normalizeUrl strips tracking params, fragments, and trailing slashes while rejecting unsafe schemes', () => {
  const clean = normalizeUrl(
    'https://Example.COM/news/story/?utm_source=rss&utm_medium=feed&fbclid=123&gclid=456&page=2#section',
  );
  assert.equal(clean, 'https://example.com/news/story?page=2');

  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(normalizeUrl('http://insecure.example.com/article'), null);
  assert.equal(normalizeUrl('not a url'), null);
});

test('hashStoryId produces deterministic URL-based IDs across tracking variants', () => {
  const urlA = normalizeUrl('https://example.com/ai/post/?utm_source=twitter');
  const urlB = normalizeUrl('https://example.com/ai/post#top');
  const idA = hashStoryId('ai', urlA);
  const idB = hashStoryId('ai', urlB);
  assert.equal(idA, idB);
  assert.match(idA, /^ai-[0-9a-f]{10}$/);
});

test('decodeHtml decodes named and out-of-range numeric entities safely', () => {
  assert.equal(
    decodeHtml('AI&rsquo;s shift &mdash; &ldquo;historic&rdquo; &amp; bold'),
    'AI’s shift — “historic” & bold',
  );
  // Out-of-range numeric entity should not throw.
  const safe = decodeHtml('Check &#999999999; text &lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(typeof safe, 'string');
  assert.ok(!safe.includes('<script>'));
});

test('scoreStoryWeight flags Active Exploitation high and lowers ambiguous record/NASA', () => {
  assert.ok(
    scoreStoryWeight({
      title: 'Vendor Warns of Active Exploitation of Print Server Flaw',
      summary: 'Attackers are targeting exposed instances.',
    }) >= 2,
  );
  assert.ok(
    scoreStoryWeight({
      title: 'Company posts record quarterly profits',
      summary: 'Shares rose after earnings.',
    }) < 2,
  );
  assert.ok(
    scoreStoryWeight({
      title: 'NASA shares holiday photograph from orbit',
      summary: 'A festive snapshot from the crew.',
    }) < 2,
  );
  assert.equal(
    scoreStoryWeight({
      title: 'CVE-2026-12345 patched',
      summary: 'No additional keywords.',
    }),
    2,
  );
});

test('computePinnedUntil anchors strictly to publishedAtIso + 24h and never fabricates for undated items', () => {
  assert.equal(
    computePinnedUntil('2026-12-24T10:00:00.000Z'),
    '2026-12-25T10:00:00.000Z',
  );
  assert.equal(computePinnedUntil(undefined), undefined);
  assert.equal(computePinnedUntil('invalid-date'), undefined);
});

test('isBlocked enforces exact canonical URLs and domain/subdomain matches', () => {
  const blocklist = {
    urls: ['https://example.com/removed-article'],
    domains: ['blockednews.com'],
  };
  assert.equal(
    isBlocked('https://example.com/removed-article/?utm_source=x', blocklist),
    true,
  );
  assert.equal(isBlocked('https://sub.blockednews.com/story', blocklist), true);
  assert.equal(isBlocked('https://notblockednews.com/story', blocklist), false);
});

test('parseFeedItems drops stale items, weak summaries, and duplicates never leak into keyTakeaways', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><title>Test</title>
      <item>
        <title>Old article</title>
        <link>https://example.com/old</link>
        <description>Too old to include.</description>
        <pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate>
      </item>
      <item>
        <title>Fresh headline</title>
        <link>https://example.com/fresh?utm_source=rss</link>
        <description>Get caught up.</description>
        <pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;

  const items = parseFeedItems(
    rss,
    { category: 'world', sourceName: 'Test News', impactLabel: 'Global' },
    5,
    { now, maxAgeMs: 72 * 60 * 60 * 1000 },
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].sourceUrl, 'https://example.com/fresh');
  assert.equal(items[0].summary, 'Latest report from Test News. Open the original link for full coverage.');
  assert.deepEqual(items[0].keyTakeaways, []);
  assert.equal(isWeakSummary('Get caught up.'), true);
  assert.deepEqual(buildTakeaways('Single sentence summary only.', false), []);
});

test('mergeEdition preserves previous category on outage, expires 24h pins, and enforces blocklist', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const feeds = [
    { category: 'cyber', impactLabel: 'Threat Alert' },
    { category: 'world', impactLabel: 'Global' },
  ];

  const existingItems = [
    {
      id: hashStoryId('cyber', 'https://example.com/expired-pin'),
      category: 'cyber',
      title: 'Expired zero-day pin',
      summary: 'Should downgrade and not stay pinned.',
      keyTakeaways: [],
      sourceName: 'SecTest',
      sourceUrl: 'https://example.com/expired-pin',
      publishedAt: 'Dec 23, 2026',
      publishedAtIso: '2026-12-23T10:00:00.000Z',
      readTime: '2 min brief',
      impactLabel: 'Threat Alert',
      weightage: 'high',
      pinnedUntil: '2026-12-24T10:00:00.000Z',
    },
    {
      id: hashStoryId('cyber', 'https://blocked.example/takedown'),
      category: 'cyber',
      title: 'Blocked takedown story',
      summary: 'Must never persist.',
      keyTakeaways: [],
      sourceName: 'Blocked',
      sourceUrl: 'https://blocked.example/takedown',
      publishedAt: 'Dec 25, 2026',
      publishedAtIso: '2026-12-25T09:00:00.000Z',
      readTime: '2 min brief',
      impactLabel: 'Threat Alert',
      weightage: 'high',
      pinnedUntil: '2026-12-26T09:00:00.000Z',
    },
    {
      id: hashStoryId('world', 'https://example.com/prev-world'),
      category: 'world',
      title: 'Previous world story',
      summary: 'Kept during world feed outage.',
      keyTakeaways: [],
      sourceName: 'WorldTest',
      sourceUrl: 'https://example.com/prev-world',
      publishedAt: 'Dec 25, 2026',
      publishedAtIso: '2026-12-25T06:00:00.000Z',
      readTime: '2 min brief',
      impactLabel: 'Global',
      weightage: 'standard',
    },
  ];

  const fetchedByCategory = new Map([
    [
      'cyber',
      [
        {
          id: hashStoryId('cyber', 'https://example.com/new-cve'),
          category: 'cyber',
          title: 'Active exploitation of CVE-2026-99999',
          summary: 'Patch now.',
          keyTakeaways: [],
          sourceName: 'SecTest',
          sourceUrl: 'https://example.com/new-cve',
          publishedAt: 'Dec 25, 2026',
          publishedAtIso: '2026-12-25T11:00:00.000Z',
          readTime: '2 min brief',
          impactLabel: 'Threat Alert',
        },
      ],
    ],
    ['world', []], // Simulated outage for world
  ]);

  const result = mergeEdition({
    feeds,
    existingItems,
    fetchedByCategory,
    blocklist: { urls: [], domains: ['blocked.example'] },
    now,
  });

  assert.equal(result.totalFreshCount, 1);
  assert.equal(result.items.some((i) => i.sourceUrl.includes('blocked.example')), false);
  assert.equal(result.items.some((i) => i.sourceUrl === 'https://example.com/expired-pin'), false);
  assert.equal(result.items.some((i) => i.sourceUrl === 'https://example.com/prev-world'), true);
  assert.equal(result.leadItem?.sourceUrl, 'https://example.com/new-cve');
  assert.equal(result.leadItem?.pinnedUntil, '2026-12-26T11:00:00.000Z');

  // Total outage across all feeds returns totalFreshCount === 0 so caller leaves file untouched.
  const totalOutage = mergeEdition({
    feeds,
    existingItems,
    fetchedByCategory: new Map(),
    blocklist: { urls: [], domains: [] },
    now,
  });
  assert.equal(totalOutage.totalFreshCount, 0);
  assert.equal(totalOutage.items.length, 0);
});

test('mergeEdition does not assign high/24h pin to freshly fetched stories older than 24h or corrupt pin dates during outage', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const feeds = [
    { category: 'cyber', impactLabel: 'Threat Alert' },
    { category: 'world', impactLabel: 'Global' },
  ];

  const existingItems = [
    {
      id: hashStoryId('world', 'https://example.com/corrupt-pin'),
      category: 'world',
      title: 'Corrupt pin date item',
      summary: 'Kept on outage but downgraded.',
      keyTakeaways: [],
      sourceName: 'WorldTest',
      sourceUrl: 'https://example.com/corrupt-pin',
      publishedAt: 'Dec 25, 2026',
      readTime: '2 min brief',
      impactLabel: 'Global',
      weightage: 'high',
      pinnedUntil: 'not-a-timestamp',
    },
  ];

  const fetchedByCategory = new Map([
    [
      'cyber',
      [
        {
          id: hashStoryId('cyber', 'https://example.com/old-cve'),
          category: 'cyber',
          title: 'Active exploitation of CVE-2026-88888',
          summary: 'Published 30 hours ago (within 72h freshness, past 24h pin window).',
          keyTakeaways: [],
          sourceName: 'SecTest',
          sourceUrl: 'https://example.com/old-cve',
          publishedAt: 'Dec 24, 2026',
          publishedAtIso: '2026-12-24T06:00:00.000Z',
          readTime: '2 min brief',
          impactLabel: 'Threat Alert',
        },
      ],
    ],
    ['world', []],
  ]);

  const result = mergeEdition({
    feeds,
    existingItems,
    fetchedByCategory,
    blocklist: { urls: [], domains: [] },
    now,
  });

  const oldCve = result.items.find((i) => i.sourceUrl === 'https://example.com/old-cve');
  assert.equal(oldCve?.weightage, 'standard');
  assert.equal(oldCve?.pinnedUntil, undefined);

  const corruptWorld = result.items.find((i) => i.sourceUrl === 'https://example.com/corrupt-pin');
  assert.equal(corruptWorld?.weightage, 'standard');
  assert.equal(corruptWorld?.pinnedUntil, undefined);
});

test('parseFeedItems rejects future-dated stories (>1h ahead) and leaves keyTakeaways empty', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><title>Test</title>
      <item>
        <title>Future 2027 zero-day hoax</title>
        <link>https://example.com/future-2027</link>
        <description>Bogus date far in the future.</description>
        <pubDate>Fri, 25 Dec 2027 12:00:00 GMT</pubDate>
      </item>
      <item>
        <title>Valid multi-sentence article</title>
        <link>https://example.com/valid-today</link>
        <description>First verified sentence about the event today. Second sentence provides extra context for readers.</description>
        <pubDate>Fri, 25 Dec 2026 11:30:00 GMT</pubDate>
      </item>
    </channel></rss>`;

  const items = parseFeedItems(
    rss,
    { category: 'cyber', sourceName: 'Test Sec', impactLabel: 'Threat Alert' },
    5,
    { now, maxAgeMs: 72 * 60 * 60 * 1000 },
  );

  assert.equal(items.length, 1);
  assert.equal(items[0].sourceUrl, 'https://example.com/valid-today');
  assert.deepEqual(items[0].keyTakeaways, []);
});

test('loadBlocklist throws loudly on malformed JSON instead of falling back silently', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'axionbrief-test-'));
  const badPath = path.join(tmpDir, 'blocklist.json');
  try {
    fs.writeFileSync(badPath, '{ "urls": ["https://example.com/a",], "domains": [] }', 'utf8');
    assert.throws(() => loadBlocklist(badPath), /Invalid JSON in blocklist file/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('extractParagraphs and extractArticlePageParagraphs strip HTML/boilerplate cleanly and compute readTime', () => {
  const html = `
    <html><body>
      <nav><a href="/">Home menu item that should never be extracted here</a></nav>
      <article>
        <p>by Jane Doe, John Smith</p>
        <p>First substantive paragraph describing the major scientific finding in plain language for readers.</p>
        <p>Short caption.</p>
        <p>Please accept cookies and review our privacy policy before continuing to browse this website.</p>
        <p>Second detailed paragraph explains the broader impact, methodology, and open-access availability.</p>
      </article>
      <footer>All rights reserved 2026</footer>
    </body></html>`;

  const paras = extractArticlePageParagraphs(html);
  assert.equal(paras.length, 2);
  assert.ok(paras[0].startsWith('First substantive paragraph'));
  assert.ok(paras[1].startsWith('Second detailed paragraph'));
  assert.ok(!paras.some((p) => p.includes('<') || p.toLowerCase().includes('cookies')));

  const rssParagraphs = extractParagraphs(
    '<p>arXiv:2612.12345v1 Announce Type: new Abstract: Models improve reasoning when trained cleanly.</p><p>Evaluation across three public benchmarks confirms measurable accuracy gains without extra latency.</p>',
  );
  assert.equal(rssParagraphs.length, 2);
  assert.ok(rssParagraphs[0].startsWith('Models improve reasoning'));
  assert.match(computeReadTime(rssParagraphs), /^\d+ min read$/);

  const teaserPlusFullHtml = `
    <html><body>
      <article><p>Tiny teaser card snippet that should not beat the full body article.</p></article>
      <article>
        <p>Main story first paragraph provides full background details and primary reporting context for readers.</p>
        <p>Main story second paragraph adds key facts, expert commentary, and implications going forward.</p>
      </article>
    </body></html>`;
  const best = extractArticlePageParagraphs(teaserPlusFullHtml);
  assert.equal(best.length, 2);
  assert.ok(best[0].startsWith('Main story first paragraph'));

  const longSingle = [
    'Sentence one establishes the scientific context with clear baseline measurements across multiple international benchmark datasets. ' +
      'Sentence two describes the core algorithmic contribution, architectural tradeoffs, and why it matters for long-context efficiency. ' +
      'Sentence three reports comprehensive benchmark results demonstrating consistent accuracy gains over existing open baselines. ' +
      'Sentence four outlines ablation findings confirming training stability and strong generalization across diverse evaluation tasks. ' +
      'Sentence five concludes with open-source code availability, dataset licensing, and promising directions for future research.',
  ];
  assert.ok(longSingle[0].length > 550);
  const split = splitLongParagraphs(longSingle);
  assert.ok(split.length >= 2 && split.length <= 3);
});
