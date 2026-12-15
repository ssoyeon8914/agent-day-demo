import { randomBytes } from 'node:crypto';

import type { BatchTable } from './readonly-db';

type SavedQueries = Map<string, { query: BatchTable; expires: number }>;
const globalForChat: typeof globalThis & { qualitySavedQueries?: SavedQueries } = globalThis;
const queries = globalForChat.qualitySavedQueries ??= new Map();
const capacity = 256;
const lifetime = 15 * 60 * 1000;

export function saveQuery(query: BatchTable) {
  const now = Date.now();
  for (const [id, entry] of queries) if (entry.expires <= now) queries.delete(id);
  const oldest = queries.keys().next();
  if (queries.size >= capacity && !oldest.done) queries.delete(oldest.value);
  const id = randomBytes(16).toString('hex');
  queries.set(id, { query, expires: now + lifetime });
  return id;
}

export function getQuery(id: string) {
  const entry = queries.get(id);
  if (!entry || entry.expires <= Date.now()) {
    queries.delete(id);
    return null;
  }
  return entry.query;
}
