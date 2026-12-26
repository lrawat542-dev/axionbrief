import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_ROOT = path.resolve(PROJECT_ROOT, 'src');

// Lightweight Node 24 loader hook to execute real src/ TS modules with `@/` alias.
registerHooks({
  resolve(specifier, context, nextResolve) {
    let candidate = null;
    if (specifier.startsWith('@/')) {
      candidate = path.resolve(SRC_ROOT, specifier.slice(2));
    } else if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL &&
      context.parentURL.includes('/src/')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      candidate = path.resolve(parentDir, specifier);
    }

    if (candidate) {
      for (const full of [candidate, `${candidate}.ts`, `${candidate}.tsx`]) {
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          return { url: pathToFileURL(full).href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('.ts') || url.endsWith('.tsx')) {
      const filePath = fileURLToPath(url);
      const raw = fs.readFileSync(filePath, 'utf8');
      const transpiled = ts.transpileModule(raw, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2023,
          verbatimModuleSyntax: false,
        },
        fileName: filePath,
      });
      return { format: 'module', source: transpiled.outputText, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const {
  extractEntities,
  getStoryText,
  splitSentences,
  tokenize,
} = await import('../src/intelligence/textAnalysis.ts');
const { askAxionLocal } = await import('../src/intelligence/askAxion.ts');
const { analyzeCrossDomainLinks } = await import(
  '../src/intelligence/crossDomainAnalyzer.ts'
);
const { scoreAllStories } = await import('../src/intelligence/impactScorer.ts');
const {
  buildEditionSnapshot,
  computeTrends,
} = await import('../src/intelligence/trendStorage.ts');
const { splitIntoChunks } = await import('../src/hooks/useSpeechBrief.ts');

const NOW_ISO = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

function makeItem(overrides = {}) {
  return {
    id: overrides.id ?? 'id-1',
    category: overrides.category ?? 'world',
    title: overrides.title ?? 'Sample headline',
    summary: overrides.summary ?? 'Sample summary text.',
    fullContent: overrides.fullContent ?? [],
    keyTakeaways: overrides.keyTakeaways ?? [],
    sourceName: overrides.sourceName ?? 'Source',
    sourceUrl: overrides.sourceUrl ?? 'https://example.org/story',
    publishedAt: overrides.publishedAt ?? '2h ago',
    publishedAtIso: overrides.publishedAtIso ?? NOW_ISO,
    readTime: overrides.readTime ?? '2 min',
    impactLabel: overrides.impactLabel ?? 'Brief',
    weightage: overrides.weightage ?? 'standard',
    hi: overrides.hi,
  };
}

test('4.1 tokenize preserves Devanagari Unicode tokens and filters Hindi stopwords', () => {
  const toks = tokenize('आज की सबसे बड़ी अंतरिक्ष खबरें और भारत');
  assert.ok(toks.includes('अंतरिक्ष'), `expected अंतरिक्ष in ${JSON.stringify(toks)}`);
  assert.ok(toks.includes('भारत'), `expected भारत in ${JSON.stringify(toks)}`);
  assert.ok(!toks.includes('की'), `expected stopword की removed from ${JSON.stringify(toks)}`);
  assert.ok(!toks.includes('और'), `expected stopword और removed from ${JSON.stringify(toks)}`);
});

test('4.1 getStoryText indexes Hindi translations and askAxion answers Hindi queries with citations', () => {
  const spaceItem = makeItem({
    id: 'space-1',
    category: 'space',
    title: 'NASA spacecraft maps lunar craters',
    summary: 'Orbital radar reveals ice deposits near the south pole.',
    hi: {
      title: 'नासा के अंतरिक्ष यान ने चंद्र गड्ढों का मानचित्रण किया',
      summary: 'कक्षीय रडार ने दक्षिणी ध्रुव के पास बर्फ के भंडार दिखाए।',
      keyTakeaways: ['अंतरिक्ष मिशन ने नए आंकड़े भेजे।'],
    },
  });
  const worldItem = makeItem({
    id: 'world-1',
    category: 'world',
    title: 'UN climate summit sets new emissions goals',
    summary: 'Delegations reviewed financing proposals.',
    weightage: 'high',
    hi: {
      title: 'संयुक्त राष्ट्र जलवायु शिखर सम्मेलन में नए उत्सर्जन लक्ष्य तय',
      summary: 'प्रतिनिधिमंडलों ने वित्तपोषण प्रस्तावों की समीक्षा की।',
      keyTakeaways: ['जलवायु वित्त पर सहमति बढ़ी।'],
    },
  });
  const items = [spaceItem, worldItem];
  assert.ok(getStoryText(spaceItem).includes('अंतरिक्ष'));

  const connections = analyzeCrossDomainLinks(items);
  const signals = scoreAllStories(items, connections);

  const spaceAnswer = askAxionLocal({
    query: 'अंतरिक्ष',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'hi',
  });
  assert.equal(spaceAnswer.sufficient, true);
  assert.equal(spaceAnswer.intent, 'beat');
  assert.ok(spaceAnswer.citations.some((c) => c.item.id === 'space-1'));

  const topAnswer = askAxionLocal({
    query: 'आज की सबसे बड़ी खबरें',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'hi',
  });
  assert.equal(topAnswer.sufficient, true);
  assert.equal(topAnswer.intent, 'top');
  assert.ok(topAnswer.citations.length >= 1);
});

test('4.2 askAxion matches WHO case-sensitively, ignores tell/me stopwords, and rejects unrelated cricket query', () => {
  const healthItem = makeItem({
    id: 'health-1',
    category: 'health',
    title: 'WHO publishes new vaccine guidance',
    summary: 'Updated guidance for public health clinics.',
  });
  const worldItem = makeItem({
    id: 'world-1',
    category: 'world',
    title: 'Diplomats tell reporters talks will continue',
    summary: 'Tell me nothing else until tomorrow, officials noted.',
  });
  const items = [healthItem, worldItem];
  const connections = analyzeCrossDomainLinks(items);
  const signals = scoreAllStories(items, connections);

  // Lowercase "who" must NOT route to Health beat.
  const whoQuery = askAxionLocal({
    query: 'who leads the talks',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'en',
  });
  assert.notEqual(whoQuery.intent, 'beat');

  // Uppercase "WHO" SHOULD route to Health beat.
  const whoAcronym = askAxionLocal({
    query: 'WHO vaccine update',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'en',
  });
  assert.equal(whoAcronym.intent, 'beat');
  assert.equal(whoAcronym.sufficient, true);

  // Unrelated query with stopwords ("tell", "me", "about") must return insufficient.
  const cricketQuery = askAxionLocal({
    query: 'tell me about cricket',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'en',
  });
  assert.equal(cricketQuery.sufficient, false);
  assert.equal(cricketQuery.citations.length, 0);

  // Low query-term overlap (only 1 of 3 meaningful non-beat terms) must return insufficient.
  const lowOverlap = askAxionLocal({
    query: 'quantum banana diplomats',
    items,
    savedItems: [],
    signals,
    connections,
    lang: 'en',
  });
  assert.equal(lowOverlap.sufficient, false);
});

test('4.3 extractEntities uses curated EN-HI alias list without capitalized-phrase guessing and allows 0 cross-beat links', () => {
  const enIndia = makeItem({
    id: 'india-1',
    category: 'india',
    title: 'Random Capitalized Phrase announces new policy',
    summary: 'Officials in India reviewed climate finance.',
  });
  const hiIndia = makeItem({
    id: 'world-2',
    category: 'world',
    title: 'Global energy forum opens',
    summary: 'Delegations discussed clean grids.',
    hi: {
      title: 'वैश्विक ऊर्जा मंच शुरू',
      summary: 'भारत और जलवायु वित्त पर चर्चा हुई।',
      keyTakeaways: [],
    },
  });
  const ents = extractEntities(enIndia);
  assert.ok(!ents.includes('Random Capitalized Phrase'));
  assert.ok(ents.includes('India'));
  assert.ok(ents.includes('Climate'));

  const hiEnts = extractEntities(hiIndia);
  assert.ok(hiEnts.includes('India'));
  assert.ok(hiEnts.includes('Climate'));

  const links = analyzeCrossDomainLinks([enIndia, hiIndia]);
  assert.ok(links.length >= 1);
  assert.ok(links[0].sharedEntities.includes('India'));

  // Unrelated items across beats must produce 0 cross-beat links honestly.
  const unrelatedA = makeItem({
    id: 'a',
    category: 'ai',
    title: 'Sparse attention kernels improve throughput',
    summary: 'Benchmarks test memory bandwidth.',
  });
  const unrelatedB = makeItem({
    id: 'b',
    category: 'health',
    title: 'Walking improves sleep consistency',
    summary: 'Participants logged evening routines.',
  });
  assert.equal(analyzeCrossDomainLinks([unrelatedA, unrelatedB]).length, 0);
});

test('4.4 trends count each story once per edition and compare two time windows', () => {
  const duplicateItem = makeItem({
    id: 'dup-1',
    category: 'world',
    title: 'India hosts climate summit',
    summary: 'Climate talks focus on India.',
  });
  const snap = buildEditionSnapshot(
    [duplicateItem, duplicateItem],
    'Saturday, December 26, 2026',
    'Edition #1',
    1000,
  );
  // Duplicate story ID counted only once.
  const indiaKey = Object.keys(snap.entityCounts).find((k) => k.toLowerCase() === 'india');
  assert.ok(indiaKey);
  assert.equal(snap.entityCounts[indiaKey].count, 1);

  // Two-window comparison: entity rising in recent window vs absent in previous window.
  const oldSnap = {
    key: 'old-1',
    dateLabel: 'Day 1',
    editionNumber: '1',
    recordedAt: 1000,
    storyCount: 2,
    beatCounts: { world: 2 },
    entityCounts: {
      Climate: { count: 1, beats: ['world'] },
    },
  };
  const midSnap = {
    key: 'mid-2',
    dateLabel: 'Day 2',
    editionNumber: '2',
    recordedAt: 2000,
    storyCount: 2,
    beatCounts: { world: 2 },
    entityCounts: {
      Climate: { count: 1, beats: ['world'] },
    },
  };
  const recentSnap1 = {
    key: 'new-3',
    dateLabel: 'Day 3',
    editionNumber: '3',
    recordedAt: 3000,
    storyCount: 2,
    beatCounts: { world: 1, india: 1 },
    entityCounts: {
      Climate: { count: 2, beats: ['world', 'india'] },
      India: { count: 2, beats: ['india'] },
    },
  };
  const recentSnap2 = {
    key: 'new-4',
    dateLabel: 'Day 4',
    editionNumber: '4',
    recordedAt: 4000,
    storyCount: 2,
    beatCounts: { world: 1, india: 1 },
    entityCounts: {
      Climate: { count: 2, beats: ['world', 'india'] },
      India: { count: 1, beats: ['india'] },
    },
  };
  const trends = computeTrends([recentSnap2, recentSnap1, midSnap, oldSnap]);
  const climate = trends.find((t) => t.entity === 'Climate');
  assert.ok(climate);
  assert.equal(climate.trend, 'Rising');
});

test('4.5 impactScorer excludes briefing depth so long text does not inflate score', () => {
  const shortStory = makeItem({
    id: 'short',
    category: 'world',
    title: 'Council meets Friday',
    summary: 'Short note.',
    fullContent: [],
    keyTakeaways: [],
  });
  const longStory = makeItem({
    id: 'long',
    category: 'world',
    title: 'Council meets Friday',
    summary: 'Short note.',
    fullContent: [
      'A'.repeat(600),
      'B'.repeat(600),
      'C'.repeat(600),
      'D'.repeat(600),
    ],
    keyTakeaways: ['Takeaway 1', 'Takeaway 2', 'Takeaway 3'],
  });
  const [a, b] = scoreAllStories([shortStory, longStory], []);
  assert.equal(a.score, b.score);
  assert.ok(!a.factors.some((f) => /brief|summary|headline/i.test(f.label)));
});

test('4.6 splitSentences and speech splitIntoChunks split Hindi sentences on danda (।)', () => {
  const hindi = 'पहला वाक्य पूरा हुआ।दूसरा वाक्य यहाँ है। तीसरा वाक्य समाप्त हुआ।';
  const chunks = splitIntoChunks(hindi, 200);
  assert.equal(chunks.length, 3);
  assert.ok(chunks[0].endsWith('।'));

  const sents = splitSentences('पहला लंबा वाक्य आज अंतरिक्ष मिशन से जुड़ा हुआ है।दूसरा लंबा वाक्य जलवायु वित्तपोषण से जुड़ा है।');
  assert.equal(sents.length, 2);
});
