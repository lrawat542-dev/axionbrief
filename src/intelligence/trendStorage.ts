import type { CategoryId, NewsItem } from '@/data/dailyBriefing';
import { extractEntities } from './textAnalysis';
import type { EditionSnapshot, TrendEntry, TrendSummary } from './types';

const DB_NAME = 'axionbrief-intelligence-v1';
const DB_VERSION = 1;
const STORE_NAME = 'editions';
const MAX_EDITIONS = 30;

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (!isIndexedDBAvailable()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readAllSnapshots(db: IDBDatabase): Promise<EditionSnapshot[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const raw = request.result;
        if (!Array.isArray(raw)) {
          resolve([]);
          return;
        }
        const valid = raw.filter(
          (entry): entry is EditionSnapshot =>
            Boolean(entry) &&
            typeof entry.key === 'string' &&
            typeof entry.dateLabel === 'string' &&
            typeof entry.recordedAt === 'number' &&
            entry.entityCounts !== null &&
            typeof entry.entityCounts === 'object',
        );
        resolve(valid);
      };
      request.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function writeAndPruneSnapshot(
  db: IDBDatabase,
  snapshot: EditionSnapshot,
  existing: EditionSnapshot[],
): Promise<EditionSnapshot[]> {
  return new Promise((resolve) => {
    try {
      const mergedMap = new Map<string, EditionSnapshot>();
      for (const s of existing) mergedMap.set(s.key, s);
      mergedMap.set(snapshot.key, snapshot);

      const sorted = [...mergedMap.values()].sort(
        (a, b) => b.recordedAt - a.recordedAt,
      );
      const keep = sorted.slice(0, MAX_EDITIONS);
      const drop = sorted.slice(MAX_EDITIONS);

      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(snapshot);
      for (const old of drop) {
        store.delete(old.key);
      }

      tx.oncomplete = () => resolve(keep);
      tx.onerror = () => resolve(existing);
      tx.onabort = () => resolve(existing);
    } catch {
      resolve(existing);
    }
  });
}

export function buildEditionSnapshot(
  items: NewsItem[],
  dateLabel: string,
  editionNumber: string,
  nowMs = Date.now(),
): EditionSnapshot {
  const beatCounts: Partial<Record<CategoryId, number>> = {};
  const entityCounts: EditionSnapshot['entityCounts'] = {};

  for (const item of items) {
    beatCounts[item.category] = (beatCounts[item.category] ?? 0) + 1;
    const entities = extractEntities(item, 6);
    for (const ent of entities) {
      const existing = entityCounts[ent];
      if (existing) {
        existing.count += 1;
        if (!existing.beats.includes(item.category)) {
          existing.beats.push(item.category);
        }
      } else {
        entityCounts[ent] = { count: 1, beats: [item.category] };
      }
    }
  }

  return {
    key: `${dateLabel}::${editionNumber}`.toLowerCase(),
    dateLabel,
    editionNumber,
    recordedAt: nowMs,
    storyCount: items.length,
    beatCounts,
    entityCounts,
  };
}

function computeTrends(snapshots: EditionSnapshot[]): TrendEntry[] {
  const aggregate = new Map<
    string,
    { entity: string; editions: number; totalMentions: number; beats: Set<CategoryId> }
  >();

  const latestKeys = new Set(snapshots.slice(0, 1).map((s) => s.key));

  for (const snap of snapshots) {
    for (const [entity, info] of Object.entries(snap.entityCounts)) {
      if (!info || typeof info.count !== 'number') continue;
      const key = entity.toLowerCase();
      let entry = aggregate.get(key);
      if (!entry) {
        entry = {
          entity,
          editions: 0,
          totalMentions: 0,
          beats: new Set<CategoryId>(),
        };
        aggregate.set(key, entry);
      }
      entry.editions += 1;
      entry.totalMentions += info.count;
      if (Array.isArray(info.beats)) {
        for (const beat of info.beats) entry.beats.add(beat);
      }
    }
  }

  const latestEntityKeys = new Set<string>();
  for (const snap of snapshots) {
    if (!latestKeys.has(snap.key)) continue;
    for (const ent of Object.keys(snap.entityCounts)) {
      latestEntityKeys.add(ent.toLowerCase());
    }
  }

  return [...aggregate.values()]
    .map((entry): TrendEntry => {
      let trend: TrendEntry['trend'] = 'New';
      if (entry.editions >= 3) trend = 'Recurring';
      else if (entry.editions === 2 && latestEntityKeys.has(entry.entity.toLowerCase())) {
        trend = 'Rising';
      }
      return {
        entity: entry.entity,
        editions: entry.editions,
        totalMentions: entry.totalMentions,
        beats: [...entry.beats],
        trend,
      };
    })
    .sort(
      (a, b) =>
        b.editions - a.editions ||
        b.totalMentions - a.totalMentions ||
        a.entity.localeCompare(b.entity),
    )
    .slice(0, 12);
}

export async function recordAndLoadTrends(
  items: NewsItem[],
  dateLabel: string,
  editionNumber: string,
): Promise<TrendSummary> {
  const db = await openDatabase();
  if (!db) {
    return {
      available: false,
      editionCount: 0,
      maxEditions: MAX_EDITIONS,
      trends: [],
    };
  }

  try {
    const existing = await readAllSnapshots(db);
    const snapshot = buildEditionSnapshot(items, dateLabel, editionNumber);
    const updated = await writeAndPruneSnapshot(db, snapshot, existing);
    return {
      available: true,
      editionCount: updated.length,
      maxEditions: MAX_EDITIONS,
      trends: computeTrends(updated),
    };
  } catch {
    return {
      available: false,
      editionCount: 0,
      maxEditions: MAX_EDITIONS,
      trends: [],
    };
  } finally {
    try {
      db.close();
    } catch {
      // Ignore close errors.
    }
  }
}

export async function clearIntelligenceStorage(): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      try {
        db.close();
      } catch {
        // Ignore close errors.
      }
      resolve(false);
    }
  });
}
