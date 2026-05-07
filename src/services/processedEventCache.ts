type CacheEntry = {
  value: true;
  expiresAt: number;
};

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SIZE = 2000;
const store = new Map<string, CacheEntry>();

/**
 * Removes expired entries and trims cache size.
 */
export function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }

  while (store.size > MAX_SIZE) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) {
      break;
    }
    store.delete(oldestKey);
  }
}

/**
 * Returns true if event id has already been processed and not expired.
 */
export function hasProcessedEvent(eventId: string): boolean {
  pruneCache();
  const entry = store.get(eventId);
  if (!entry) {
    return false;
  }
  if (entry.expiresAt <= Date.now()) {
    store.delete(eventId);
    return false;
  }
  return entry.value;
}

/**
 * Marks event id as processed for deduplication.
 */
export function markProcessedEvent(eventId: string) {
  pruneCache();
  store.set(eventId, {
    value: true,
    expiresAt: Date.now() + TTL_MS,
  });
}
