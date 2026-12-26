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

const { computeSignalScore } = await import('../src/lib/signalScore.ts');
const { scoreAllStories } = await import('../src/intelligence/impactScorer.ts');
const { partitionUpcomingEvents } = await import('../src/data/upcomingEvents.ts');

const REF_ISO = '2026-12-26T12:00:00.000Z';
const REF_MS = Date.parse(REF_ISO);

function round1(val) {
  return Math.round(val * 10) / 10;
}

function sumReasons(result) {
  return round1(result.reasons.reduce((sum, r) => sum + r.delta, 0));
}

function makeStory(overrides = {}) {
  return {
    id: overrides.id ?? 'story-1',
    category: overrides.category ?? 'world',
    title: overrides.title ?? 'Council holds scheduled session',
    summary: overrides.summary ?? 'Delegations exchanged procedural notes.',
    fullContent: overrides.fullContent ?? [],
    keyTakeaways: overrides.keyTakeaways ?? [],
    sourceName: overrides.sourceName ?? 'Local Dispatch',
    sourceUrl: overrides.sourceUrl ?? 'https://example.org/story-1',
    licenseName: overrides.licenseName ?? '',
    publishedAt: overrides.publishedAt ?? 'Dec 26, 2026',
    publishedAtIso: overrides.publishedAtIso ?? REF_ISO,
    readTime: overrides.readTime ?? '1 min read',
    impactLabel: overrides.impactLabel ?? 'Brief',
  };
}

test('genuine breakthrough story scores >= 8.5 (Future-defining) and reasons sum exactly', () => {
  const story = makeStory({
    category: 'ai',
    title: 'Breakthrough frontier model launch for medical diagnostics',
    summary: 'New study published with funding partnership.',
    sourceName: 'arXiv AI',
    publishedAtIso: REF_ISO,
  });
  const res = computeSignalScore(story, REF_MS);
  // 5.5 (AI) + 3.0 (keywords capped from 2.0+1.2+0.6=3.8) + 0.7 (arXiv) + 0.5 (cross-beat AI+Health) + 0.6 (today) = 10.3 -> clamped 10.0
  assert.ok(res.score >= 8.5, `expected >= 8.5, got ${res.score}`);
  assert.equal(res.score, 10.0);
  assert.equal(res.labelKey, 'futureDefining');
  assert.ok(res.reasons.some((r) => r.key === 'keywordCap'));
  assert.ok(res.reasons.some((r) => r.key === 'scaleClamp'));
  assert.equal(sumReasons(res), res.score);
});

test('routine old story scores <= 5.0 and reasons sum exactly', () => {
  const story = makeStory({
    category: 'world',
    title: 'City committee meets on Friday',
    summary: 'Members reviewed standard agenda items.',
    sourceName: 'Local Dispatch',
    publishedAtIso: '2026-12-23T12:00:00.000Z', // 3+ days -> -0.4
  });
  const res = computeSignalScore(story, REF_MS);
  // 4.5 - 0.4 = 4.1 (Routine)
  assert.ok(res.score <= 5.0, `expected <= 5.0, got ${res.score}`);
  assert.equal(res.score, 4.1);
  assert.equal(res.labelKey, 'routine');
  assert.equal(sumReasons(res), res.score);
});

test('score clamps cleanly at 1.0 min and 10.0 max while keeping exact reason sums', () => {
  const minStory = makeStory({
    category: 'world',
    title: 'Opinion rumor speculation celebrity routine update',
    summary: 'Nothing confirmed.',
    sourceName: 'Unknown Blog',
    publishedAtIso: '2026-12-01T12:00:00.000Z',
  });
  // 4.5 - 1.2 - 0.8 = 2.5 (Low signal)
  const low = computeSignalScore(minStory, REF_MS);
  assert.equal(low.score, 2.5);
  assert.equal(low.labelKey, 'lowSignal');
  assert.equal(sumReasons(low), low.score);

  const maxStory = makeStory({
    category: 'ai',
    title: 'AGI quantum breakthrough launch approval law study trial',
    summary: 'Clinical medical research funded by NASA.',
    sourceName: 'arXiv AI',
    publishedAtIso: REF_ISO,
  });
  const high = computeSignalScore(maxStory, REF_MS);
  assert.equal(high.score, 10.0);
  assert.equal(high.labelKey, 'futureDefining');
  assert.equal(sumReasons(high), high.score);
});

test('computeSignalScore is deterministic and matches impactScorer without depth inflation', () => {
  const shortStory = makeStory({
    id: 's1',
    category: 'cyber',
    title: 'Zero-day vulnerability actively exploited',
    summary: 'Apply mitigation guidance.',
    sourceName: 'CISA Advisories',
    fullContent: [],
    publishedAtIso: REF_ISO,
  });
  const longStory = makeStory({
    id: 's2',
    category: 'cyber',
    title: 'Zero-day vulnerability actively exploited',
    summary: 'Apply mitigation guidance.',
    sourceName: 'CISA Advisories',
    fullContent: ['Paragraph text. '.repeat(200), 'Second paragraph. '.repeat(200)],
    keyTakeaways: ['One', 'Two', 'Three'],
    publishedAtIso: REF_ISO,
  });

  const a = computeSignalScore(shortStory, REF_MS);
  const b = computeSignalScore(shortStory, REF_MS);
  assert.deepEqual(a, b);
  assert.equal(sumReasons(a), a.score);

  const scored = scoreAllStories([shortStory, longStory], [], REF_MS);
  assert.equal(scored[0].score, a.score);
  assert.equal(scored[1].score, a.score);
  assert.equal(scored[0].labelKey, a.labelKey);
});

test('partitionUpcomingEvents puts only tomorrow IST events in Scheduled Tomorrow and later ones in Coming Up', () => {
  // 2026-12-26 12:00 IST (Saturday) -> Tomorrow in IST is 2026-12-27
  const nowMs = Date.parse('2026-12-26T12:00:00+05:30');
  const events = [
    {
      id: 'past',
      title: 'Past',
      beat: 'ai',
      startsAt: '2026-12-26T09:00:00+05:30',
      whyItMatters: 'Past',
      sourceName: 'Test',
      sourceUrl: 'https://example.org',
      status: 'scheduled',
    },
    {
      id: 'tmrw',
      title: 'Tomorrow IST',
      beat: 'space',
      startsAt: '2026-12-27T10:30:00+05:30',
      whyItMatters: 'Tomorrow',
      sourceName: 'Test',
      sourceUrl: 'https://example.org',
      status: 'scheduled',
    },
    {
      id: 'monday',
      title: 'Monday IST',
      beat: 'india',
      startsAt: '2026-12-28T11:00:00+05:30',
      whyItMatters: 'Coming up',
      sourceName: 'Test',
      sourceUrl: 'https://example.org',
      status: 'expected',
    },
  ];
  const { tomorrowEvents, comingUpEvents } = partitionUpcomingEvents(nowMs, events);
  assert.deepEqual(
    tomorrowEvents.map((e) => e.id),
    ['tmrw'],
  );
  assert.deepEqual(
    comingUpEvents.map((e) => e.id),
    ['monday'],
  );
});
