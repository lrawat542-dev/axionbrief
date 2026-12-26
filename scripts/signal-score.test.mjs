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

const REF_ISO = '2026-12-26T12:00:00.000Z';
const REF_MS = Date.parse(REF_ISO);

function makeStory(overrides = {}) {
  return {
    id: overrides.id ?? 'story-1',
    category: overrides.category ?? 'world',
    title: overrides.title ?? 'Council holds scheduled session',
    summary: overrides.summary ?? 'Delegations exchanged procedural notes.',
    fullContent: overrides.fullContent ?? [],
    keyTakeaways: overrides.keyTakeaways ?? [],
    sourceName: overrides.sourceName ?? 'Global Voices',
    sourceUrl: overrides.sourceUrl ?? 'https://globalvoices.org/story-1',
    licenseName: overrides.licenseName ?? '',
    publishedAt: overrides.publishedAt ?? 'Dec 26, 2026',
    publishedAtIso: overrides.publishedAtIso ?? REF_ISO,
    readTime: overrides.readTime ?? '1 min read',
    impactLabel: overrides.impactLabel ?? 'Brief',
  };
}

test('high-signal AI breakthrough scores Future-defining with clear reasons', () => {
  const story = makeStory({
    category: 'ai',
    title: 'Breakthrough quantum research model announced',
    summary: 'New regulation debate follows peer-reviewed study.',
    sourceName: 'arXiv AI',
    publishedAtIso: REF_ISO,
  });
  const res = computeSignalScore(story, REF_MS);
  // 6.5 (AI) + 1.5 (breakthrough) + 1.0 (regulation) + 0.5 (research) + 0.5 (arXiv) + 0.5 (today) = 10.5 -> clamped 10.0
  assert.equal(res.score, 10.0);
  assert.equal(res.labelKey, 'futureDefining');
  assert.equal(res.label, 'Future-defining');
  assert.ok(res.reasons.some((r) => r.key === 'beatBase'));
  assert.ok(res.reasons.some((r) => r.key === 'breakthrough'));
  assert.ok(res.reasons.some((r) => r.key === 'officialSource'));
  assert.ok(res.reasons.some((r) => r.key === 'publishedToday'));
});

test('routine story stays in Routine band without arbitrary boosts', () => {
  const story = makeStory({
    category: 'world',
    title: 'City committee meets on Friday',
    summary: 'Members reviewed standard agenda items.',
    sourceName: 'Local Dispatch',
    publishedAtIso: '2026-12-25T12:00:00.000Z', // yesterday -> 0
  });
  const res = computeSignalScore(story, REF_MS);
  assert.equal(res.score, 5.0);
  assert.equal(res.labelKey, 'routine');
  assert.equal(res.label, 'Routine');
});

test('freshness penalizes 3+ days (-0.5) and 7+ days (-1.0) accurately', () => {
  const base = {
    category: 'india',
    title: 'Committee shares quarterly memo',
    summary: 'Brief procedural notice.',
    sourceName: 'Local Dispatch',
  };
  const yesterday = computeSignalScore(
    makeStory({ ...base, publishedAtIso: '2026-12-25T12:00:00.000Z' }),
    REF_MS,
  );
  const threeDays = computeSignalScore(
    makeStory({ ...base, publishedAtIso: '2026-12-23T12:00:00.000Z' }),
    REF_MS,
  );
  const sevenDays = computeSignalScore(
    makeStory({ ...base, publishedAtIso: '2026-12-19T12:00:00.000Z' }),
    REF_MS,
  );
  assert.equal(yesterday.score, 5.0);
  assert.equal(threeDays.score, 4.5);
  assert.equal(sevenDays.score, 4.0);
  assert.ok(threeDays.reasons.some((r) => r.key === 'older3Days'));
  assert.ok(sevenDays.reasons.some((r) => r.key === 'older7Days'));
});

test('score clamps cleanly at 1.0 minimum and 10.0 maximum', () => {
  const maxStory = makeStory({
    category: 'ai',
    title: 'AGI breakthrough with new regulation and funding',
    summary: 'First-ever quantum study published.',
    sourceName: 'NASA',
    publishedAtIso: REF_ISO,
  });
  assert.equal(computeSignalScore(maxStory, REF_MS).score, 10.0);

  const minStory = makeStory({
    category: 'world',
    title: 'Opinion: celebrity rumor speculation',
    summary: 'Routine update about sports entertainment.',
    sourceName: 'Blog',
    publishedAtIso: '2026-12-01T12:00:00.000Z',
  });
  // 5.0 - 1.0 (opinion/lowSignal) - 1.0 (7+ days) = 3.0 -> lowSignal
  const low = computeSignalScore(minStory, REF_MS);
  assert.equal(low.score, 3.0);
  assert.equal(low.labelKey, 'lowSignal');
  assert.ok(low.score >= 1.0);
});

test('impactScorer delegates to computeSignalScore and matches exactly without depth inflation', () => {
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

  const direct = computeSignalScore(shortStory, REF_MS);
  const scored = scoreAllStories([shortStory, longStory], [], REF_MS);
  assert.equal(scored[0].score, direct.score);
  assert.equal(scored[1].score, direct.score);
  assert.equal(scored[0].labelKey, direct.labelKey);
});
