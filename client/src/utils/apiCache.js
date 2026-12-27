const store = new Map();
const inflight = new Map();

export function getCached(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data;
}

export function setCached(key, data, ttlMs = 60000) {
  store.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
}

export function invalidateCachePrefix(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function clearAllCache() {
  store.clear();
  inflight.clear();
}

export async function fetchWithCache(key, fetcher, { ttlMs = 60000, force = false } = {}) {
  if (!force) {
    const cached = getCached(key);
    if (cached !== null) return cached;
  }

  if (!force && inflight.has(key)) {
    return inflight.get(key);
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      setCached(key, data, ttlMs);
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise);
  return promise;
}
