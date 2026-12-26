import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildSplitEditionFiles,
  buildTakeaways,
  cleanDescription,
  computeEditionId,
  computePinnedUntil,
  computeReadTime,
  computeSourceHash,
  decodeHtml,
  enrichItemFullContent,
  escapeJsonForHtmlScript,
  extractArticlePageParagraphs,
  extractParagraphs,
  hasValidHindiCache,
  hashStoryId,
  isBlocked,
  isWeakSummary,
  loadBlocklist,
  mergeEdition,
  normalizeUrl,
  parseFeedItems,
  scoreStoryWeight,
  splitLongParagraphs,
  splitTextHard,
  translateParagraphsToHindi,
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
  assert.equal(items[0].summary, 'Open the brief to read this story from Test News.');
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

test('decodeHtml preserves math comparisons (< and >) while stripping real and encoded HTML tags', () => {
  assert.equal(
    decodeHtml('error &lt; 0.05 and accuracy &gt; 90%'),
    'error < 0.05 and accuracy > 90%',
  );
  assert.equal(
    decodeHtml('&lt;p&gt;Hello &lt;strong&gt;world&lt;/strong&gt;!&lt;/p&gt; error &lt; 0.05 and accuracy &gt; 90%'),
    'Hello world! error < 0.05 and accuracy > 90%',
  );
  assert.equal(
    decodeHtml('<div>x < 10 and y > 5</div>'),
    'x < 10 and y > 5',
  );
});

test('cleanDescription strips only complete "The post ... appeared first on ..." footers', () => {
  assert.equal(cleanDescription('The post office reopened.'), 'The post office reopened.');
  assert.equal(
    cleanDescription('Main story text. The post Big News appeared first on Example Site.'),
    'Main story text.',
  );
});

test('splitTextHard strictly bounds chunks at word and char boundaries without infinite recursion', () => {
  const longSingleSentence = 'alpha '.repeat(300).trim();
  const chunks = splitTextHard(longSingleSentence, 1200);
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.ok(chunk.length > 0 && chunk.length <= 1200);
  }

  const giantToken = 'x'.repeat(2500);
  const tokenChunks = splitTextHard(giantToken, 1200);
  assert.equal(tokenChunks.length, 3);
  assert.equal(tokenChunks.join(''), giantToken);
  for (const chunk of tokenChunks) {
    assert.ok(chunk.length <= 1200);
  }
});

test('Hindi cache rejects English-fallback paragraphs and stale sourceHash', async () => {
  const item = {
    title: 'Sample Science Headline',
    summary: 'Short English summary.',
    keyTakeaways: [],
    fullContent: ['First English paragraph here.', 'Second English paragraph here.'],
  };
  const validHash = computeSourceHash(item);

  assert.equal(
    hasValidHindiCache(item, {
      title: 'नमूना विज्ञान शीर्षक',
      summary: 'संक्षिप्त हिंदी सारांश।',
      keyTakeaways: [],
      fullContent: ['पहला हिंदी अनुच्छेद।', 'दूसरा हिंदी अनुच्छेद।'],
      sourceHash: validHash,
    }),
    true,
  );

  // Fails when a paragraph fell back to English (no Devanagari).
  assert.equal(
    hasValidHindiCache(item, {
      title: 'नमूना विज्ञान शीर्षक',
      summary: 'संक्षिप्त हिंदी सारांश।',
      keyTakeaways: [],
      fullContent: ['पहला हिंदी अनुच्छेद।', 'Second English paragraph here.'],
      sourceHash: validHash,
    }),
    false,
  );

  // Fails when English source text changed (hash mismatch).
  assert.equal(
    hasValidHindiCache(
      { ...item, title: 'Corrected Science Headline' },
      {
        title: 'नमूना विज्ञान शीर्षक',
        summary: 'संक्षिप्त हिंदी सारांश।',
        keyTakeaways: [],
        fullContent: ['पहला हिंदी अनुच्छेद।', 'दूसरा हिंदी अनुच्छेद।'],
        sourceHash: validHash,
      },
    ),
    false,
  );

  // Fails when missing sourceHash (forces re-validation on upgraded items).
  assert.equal(
    hasValidHindiCache(item, {
      title: 'नमूना विज्ञान शीर्षक',
      summary: 'संक्षिप्त हिंदी सारांश।',
      keyTakeaways: [],
      fullContent: ['पहला हिंदी अनुच्छेद।', 'दूसरा हिंदी अनुच्छेद।'],
    }),
    false,
  );

  // translateParagraphsToHindi returns null if any paragraph fails to translate.
  const failingTranslate = async (text) => (text.includes('FAIL') ? null : 'हिंदी पाठ।');
  const partialResult = await translateParagraphsToHindi(
    ['First paragraph.', 'Second FAIL paragraph.'],
    failingTranslate,
  );
  assert.equal(partialResult, null);
});

test('parseFeedItems captures author from RSS dc:creator and Atom author tags and only sets explicit https licences', () => {
  const now = new Date('2026-12-26T12:00:00.000Z');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>Test</title>
      <item>
        <title>RSS story with author</title>
        <link>https://example.com/rss-author</link>
        <dc:creator>Amy Mahn</dc:creator>
        <description>A concise valid summary for testing author capture.</description>
        <pubDate>Sat, 26 Dec 2026 10:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;

  const rssItems = parseFeedItems(
    rss,
    {
      category: 'cyber',
      sourceName: 'Test Sec',
      impactLabel: 'Gov Advisory',
      licenseName: '',
      licenseUrl: '',
    },
    5,
    { now, maxAgeMs: 72 * 60 * 60 * 1000 },
  );
  assert.equal(rssItems[0].author, 'Amy Mahn');
  assert.equal(rssItems[0].licenseName, undefined);
  assert.equal(rssItems[0].licenseUrl, undefined);

  const atom = `<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom"><title>Test Atom</title>
      <entry>
        <title>Atom story with authors</title>
        <link rel="alternate" href="https://example.com/atom-author" />
        <author><name>Jane Doe</name></author>
        <author><name>John Smith</name></author>
        <summary>Valid atom summary with multiple authors listed.</summary>
        <published>2026-12-26T10:00:00Z</published>
      </entry>
    </feed>`;

  const atomItems = parseFeedItems(
    atom,
    {
      category: 'health',
      sourceName: 'Test Health',
      impactLabel: 'Public Health',
      licenseName: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    },
    5,
    { now, maxAgeMs: 72 * 60 * 60 * 1000 },
  );
  assert.equal(atomItems[0].author, 'Jane Doe, John Smith');
  assert.equal(atomItems[0].licenseName, 'CC BY 4.0');
  assert.equal(atomItems[0].licenseUrl, 'https://creativecommons.org/licenses/by/4.0');
});

test('enrichItemFullContent is strictly opt-in via allowPageScrape === true', async () => {
  let fetched = false;
  const fakeFetch = async () => {
    fetched = true;
    throw new Error('Should not fetch when allowPageScrape is not true');
  };
  const shortItem = {
    id: 'world-abc1234567',
    category: 'world',
    title: 'Short RSS item',
    summary: 'Very brief summary text.',
    fullContent: ['Very brief summary text.'],
    keyTakeaways: [],
    sourceName: 'Test World',
    sourceUrl: 'https://example.com/short',
    publishedAt: 'Dec 26, 2026',
    readTime: '1 min read',
    impactLabel: 'Global',
  };

  const result = await enrichItemFullContent(shortItem, { urls: [], domains: [] }, {
    allowPageScrape: false,
    fetchFn: fakeFetch,
  });
  assert.equal(fetched, false);
  assert.deepEqual(result.fullContent, ['Very brief summary text.']);
});

test('buildSplitEditionFiles separates slim, full, and hi payloads with deterministic editionId and safe HTML escaping', () => {
  const items = [
    {
      id: 'ai-1111111111',
      category: 'ai',
      title: 'Test <script>alert(1)</script> Headline',
      summary: 'Short summary.',
      fullContent: ['Paragraph one.', 'Paragraph two.'],
      keyTakeaways: [],
      sourceName: 'arXiv AI',
      sourceUrl: 'https://arxiv.org/abs/2612.00001',
      licenseName: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      publishedAt: 'Dec 26, 2026',
      readTime: '1 min read',
      impactLabel: 'AI Research',
      hi: {
        title: 'परीक्षण शीर्षक',
        summary: 'संक्षिप्त सारांश।',
        keyTakeaways: [],
        fullContent: ['अनुच्छेद एक।', 'अनुच्छेद दो।'],
      },
    },
  ];

  const a = buildSplitEditionFiles({
    dateLabel: 'Saturday, December 26, 2026',
    editionNumber: 'Edition #360',
    updatedAt: 'Updated 6:00 PM IST',
    items,
  });
  const b = buildSplitEditionFiles({
    dateLabel: 'Sunday, December 27, 2026',
    editionNumber: 'Edition #361',
    updatedAt: 'Updated 7:00 PM IST',
    items,
  });

  assert.equal(a.editionId, b.editionId);
  assert.equal(a.editionId, computeEditionId(items));
  assert.equal('fullContent' in a.slim.items[0], false);
  assert.equal('hi' in a.slim.items[0], false);
  assert.deepEqual(a.full.fullContents['ai-1111111111'], ['Paragraph one.', 'Paragraph two.']);
  assert.equal(a.hi.translations['ai-1111111111'].title, 'परीक्षण शीर्षक');
  assert.equal(a.full.editionId, a.editionId);
  assert.equal(a.hi.editionId, a.editionId);

  const escaped = escapeJsonForHtmlScript(JSON.stringify(a.slim));
  assert.equal(escaped.includes('<'), false);
  assert.ok(escaped.includes('\\u003cscript>'));
});

test('decodeHtml uses explicit HTML tag allowlist so math and generics survive', () => {
  assert.equal(decodeHtml('p&lt;n and m&gt;k'), 'p<n and m>k');
  assert.equal(decodeHtml('List&lt;T&gt;'), 'List<T>');
  assert.equal(decodeHtml('&lt;p&gt;text&lt;/p&gt;'), 'text');
  assert.equal(decodeHtml('before <!-- hidden note --> after'), 'before after');
});

test('computeEditionId rotates when featured, weightage, pinnedUntil, or impactLabel changes', () => {
  const base = [
    {
      id: 'cyber-1234567890',
      category: 'cyber',
      title: 'Advisory update',
      summary: 'Short excerpt.',
      sourceUrl: 'https://www.cisa.gov/advisory/1',
      licenseName: 'US Public Domain',
      impactLabel: 'Threat Alert',
      weightage: 'standard',
      featured: false,
    },
  ];
  const baseId = computeEditionId(base);
  assert.notEqual(
    computeEditionId([{ ...base[0], featured: true }]),
    baseId,
  );
  assert.notEqual(
    computeEditionId([{ ...base[0], weightage: 'high' }]),
    baseId,
  );
  assert.notEqual(
    computeEditionId([{ ...base[0], pinnedUntil: '2026-12-27T12:00:00.000Z' }]),
    baseId,
  );
  assert.notEqual(
    computeEditionId([{ ...base[0], impactLabel: 'Lead Story' }]),
    baseId,
  );
});

test('DD News and unlicensed sources strip fullContent and hi.fullContent and cap summary at 280 chars', () => {
  const longSummary = 'National policy update details. '.repeat(14).trim();
  assert.ok(longSummary.length > 280);

  const ddItem = {
    id: 'india-dd00000001',
    category: 'india',
    title: 'DD News policy update',
    summary: longSummary,
    fullContent: ['Full paragraph one from DD News.', 'Full paragraph two from DD News.'],
    keyTakeaways: [],
    sourceName: 'DD News',
    sourceUrl: 'https://ddnews.gov.in/en/sample-story-1',
    publishedAt: 'Dec 26, 2026',
    publishedAtIso: '2026-12-26T10:00:00.000Z',
    readTime: '3 min read',
    impactLabel: 'India News',
    licenseName: '',
    hi: {
      title: 'डीडी न्यूज़ नीति अद्यतन',
      summary: 'संक्षिप्त सारांश।',
      keyTakeaways: [],
      fullContent: ['पूर्ण हिंदी अनुच्छेद एक।', 'पूर्ण हिंदी अनुच्छेद दो।'],
    },
  };

  const licensedItem = {
    id: 'health-cc00000001',
    category: 'health',
    title: 'Open licensed medical study',
    summary: 'Concise study summary.',
    fullContent: ['Licensed paragraph one.', 'Licensed paragraph two.'],
    keyTakeaways: [],
    sourceName: 'PLOS Medicine',
    sourceUrl: 'https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1000001',
    publishedAt: 'Dec 26, 2026',
    publishedAtIso: '2026-12-26T10:00:00.000Z',
    readTime: '2 min read',
    impactLabel: 'Health & Research',
    licenseName: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    hi: {
      title: 'ओपन लाइसेंस चिकित्सा अध्ययन',
      summary: 'संक्षिप्त अध्ययन सारांश।',
      keyTakeaways: [],
      fullContent: ['लाइसेंसयुक्त हिंदी अनुच्छेद।'],
    },
  };

  const merged = mergeEdition({
    existingItems: [ddItem],
    fetchedByCategory: new Map([['health', [licensedItem]]]),
    now: new Date('2026-12-26T12:00:00.000Z'),
  });

  const mergedDd = merged.items.find((i) => i.sourceUrl === ddItem.sourceUrl);
  assert.ok(mergedDd);
  assert.equal(mergedDd.fullContent, undefined);
  assert.equal(mergedDd.hi?.fullContent, undefined);
  assert.ok(mergedDd.summary.length <= 280);

  const split = buildSplitEditionFiles({
    dateLabel: 'Saturday, December 26, 2026',
    editionNumber: 'Edition #360',
    updatedAt: 'Updated 6:00 PM IST',
    items: [ddItem, licensedItem],
  });

  assert.equal(split.full.fullContents[ddItem.id], undefined);
  assert.equal(split.hi.translations[ddItem.id]?.fullContent, undefined);
  assert.ok(split.slim.items.find((i) => i.id === ddItem.id).summary.length <= 280);
  assert.deepEqual(split.full.fullContents[licensedItem.id], licensedItem.fullContent);
  assert.deepEqual(split.hi.translations[licensedItem.id]?.fullContent, licensedItem.hi.fullContent);
});

test('decodeHtml and extractParagraphs strip full SVG/script/style blocks and SVG element tags', () => {
  assert.equal(
    decodeHtml('Before <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4"/></svg> <circle cx="8" r="4"/> After'),
    'Before After',
  );
  assert.equal(
    decodeHtml('Lead <script>window.x=1;</script><style>.a{color:red}</style> Body'),
    'Lead Body',
  );
  // Math and generics must still survive.
  assert.equal(decodeHtml('p&lt;n and m&gt;k List&lt;T&gt;'), 'p<n and m>k List<T>');
  const paras = extractParagraphs(
    '<svg><circle cx="8" r="4"/></svg><p>First real sentence about the telescope discovery in deep space.</p>',
  );
  assert.equal(paras.length, 1);
  assert.ok(!paras[0].includes('circle') && !paras[0].includes('<'));
});

test('cleanDescription strips leading reading-time and feed promo boilerplate', () => {
  assert.equal(
    cleanDescription('5 min read Explore Hubble Science Astronomers observed a distant galaxy cluster.'),
    'Astronomers observed a distant galaxy cluster.',
  );
  assert.equal(
    cleanDescription('Read more about the launch window. Actual mission update begins here.'),
    'Actual mission update begins here.',
  );
});

test('parseFeedItems skips NASA navigation-menu boilerplate and prefers clean description', () => {
  const now = new Date('2026-12-26T12:00:00.000Z');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
      <channel><title>NASA</title>
        <item>
          <title>Hubble Captures Spiral Galaxy</title>
          <link>https://science.nasa.gov/missions/hubble/spiral-test</link>
          <description>Hubble Space Telescope NASA's Hubble Telescope… Hubble Home Overview About Hubble The History of Hubble</description>
          <content:encoded><![CDATA[<p>Hubble Home Overview About Hubble The History of Hubble Mission Operations Science Highlights</p>]]></content:encoded>
          <pubDate>Sat, 26 Dec 2026 10:00:00 GMT</pubDate>
        </item>
      </channel>
    </rss>`;
  const items = parseFeedItems(
    rss,
    { category: 'space', sourceName: 'NASA', impactLabel: 'Space', licenseName: 'US Public Domain' },
    5,
    { now, maxAgeMs: 72 * 60 * 60 * 1000 },
  );
  assert.equal(items.length, 1);
  assert.ok(!items[0].summary.includes('Hubble Home Overview'));
  assert.equal(items[0].summary, 'Open the brief to read this story from NASA.');
});

test('decodeHtml strips <big> and HTML4/HTML5 tags while preserving math and generics', () => {
  assert.equal(
    decodeHtml("<big class='tagline'>'An instrument becomes meaningful only when used.'</big>"),
    "'An instrument becomes meaningful only when used.'",
  );
  assert.equal(
    decodeHtml('<font color="red">Alert</font> <center>Notice</center> <details><summary>More</summary>Info</details>'),
    'Alert Notice More Info',
  );
  assert.equal(decodeHtml('p&lt;n and m&gt;k List&lt;T&gt;'), 'p<n and m>k List<T>');
});

test('mergeEdition deduplicates within and across beats, prefers specific beat, and backfills', () => {
  const now = new Date('2026-12-26T12:00:00.000Z');
  const sharedUrl = 'https://globalvoices.org/2026/12/26/shared-india-story';
  const sharedTitle = 'Shared Policy Reform Report Across Regions';

  const worldItems = [
    {
      id: 'world-dup-1',
      category: 'world',
      title: sharedTitle,
      summary: 'Short world excerpt.',
      sourceName: 'Global Voices',
      sourceUrl: sharedUrl,
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T10:00:00.000Z',
      readTime: '1 min read',
      impactLabel: 'World',
      licenseName: 'CC BY 3.0',
    },
    {
      id: 'world-uniq-2',
      category: 'world',
      title: 'Unique Maritime Treaty Talks Begin',
      summary: 'Delegates met to review shipping lanes.',
      sourceName: 'UN News',
      sourceUrl: 'https://news.un.org/en/story/2026/12/100001',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T09:00:00.000Z',
      readTime: '1 min read',
      impactLabel: 'World',
    },
    {
      id: 'world-uniq-3',
      category: 'world',
      title: 'Regional Energy Grid Pact Signed',
      summary: 'Cross-border transmission lines expanded.',
      sourceName: 'UN Climate',
      sourceUrl: 'https://unfccc.int/news/grid-pact-2026',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T08:00:00.000Z',
      readTime: '1 min read',
      impactLabel: 'World',
    },
    {
      id: 'world-backfill-4',
      category: 'world',
      title: 'Humanitarian Supply Corridor Reopens',
      summary: 'Aid trucks resumed scheduled crossings.',
      sourceName: 'UN News',
      sourceUrl: 'https://news.un.org/en/story/2026/12/100004',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T07:00:00.000Z',
      readTime: '1 min read',
      impactLabel: 'World',
    },
  ];

  const indiaItems = [
    {
      id: 'india-dup-1',
      category: 'india',
      title: 'Shared policy reform report across regions!',
      summary: 'Richer India dispatch with extra reporting details and regional context.',
      author: 'Asha Rao',
      sourceName: 'Global Voices India',
      sourceUrl: sharedUrl,
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T10:00:00.000Z',
      readTime: '2 min read',
      impactLabel: 'India',
      licenseName: 'CC BY 3.0',
    },
    {
      id: 'india-same-beat-dup',
      category: 'india',
      title: 'shared policy reform report across regions',
      summary: 'Duplicate within India beat.',
      sourceName: 'DD News',
      sourceUrl: 'https://ddnews.gov.in/en/dup-story',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T09:30:00.000Z',
      readTime: '1 min read',
      impactLabel: 'India',
    },
    {
      id: 'india-uniq-2',
      category: 'india',
      title: 'National Rail Electrification Milestone Reached',
      summary: 'New freight corridor sections entered service.',
      sourceName: 'DD News Business',
      sourceUrl: 'https://ddnews.gov.in/en/rail-2026',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T08:30:00.000Z',
      readTime: '1 min read',
      impactLabel: 'India',
    },
    {
      id: 'india-uniq-3',
      category: 'india',
      title: 'RBI Publishes Quarterly Banking Stability Note',
      summary: 'Capital buffers stayed well above regulatory minimums.',
      sourceName: 'RBI Press Releases',
      sourceUrl: 'https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=99999',
      publishedAt: 'Dec 26, 2026',
      publishedAtIso: '2026-12-26T07:30:00.000Z',
      readTime: '1 min read',
      impactLabel: 'India',
    },
  ];

  const merged = mergeEdition({
    fetchedByCategory: new Map([
      ['world', worldItems],
      ['india', indiaItems],
    ]),
    now,
  });

  const worldOut = merged.items.filter((i) => i.category === 'world');
  const indiaOut = merged.items.filter((i) => i.category === 'india');

  // Shared story must stay ONLY in the more specific `india` beat.
  assert.equal(indiaOut.some((i) => i.sourceUrl === sharedUrl), true);
  assert.equal(worldOut.some((i) => i.sourceUrl === sharedUrl), false);
  // Both beats must backfill cleanly to 3 unique stories each.
  assert.equal(worldOut.length, 3);
  assert.equal(indiaOut.length, 3);
  assert.equal(worldOut.some((i) => i.sourceUrl === 'https://news.un.org/en/story/2026/12/100004'), true);
});
