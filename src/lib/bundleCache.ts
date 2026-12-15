const dataCache = new Map<string, unknown>();
const promiseCache = new Map<string, Promise<unknown>>();

export function getCachedBundle<T>(path: string): T | undefined {
  // Cache values are keyed by fetch path; callers provide the expected bundle type.
  return dataCache.get(path) as T | undefined;
}

export function loadBundle<T>(path: string): Promise<T> {
  const cached = dataCache.get(path);
  if (cached !== undefined) {
    return Promise.resolve(cached as T);
  }
  const existing = promiseCache.get(path);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fetch(path)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
      return res.json() as Promise<T>;
    })
    .then((json) => {
      dataCache.set(path, json);
      promiseCache.delete(path);
      return json;
    })
    .catch((err) => {
      promiseCache.delete(path);
      throw err;
    });
  promiseCache.set(path, promise);
  return promise;
}

export function prefetchBundle(path: string): void {
  if (dataCache.has(path) || promiseCache.has(path)) return;
  void loadBundle(path).catch(() => {});
}

export function prefetchBundleOnIdle(paths: string[]): () => void {
  let cancelled = false;
  let idleHandle: number | null = null;
  let timeoutHandle: number | null = null;
  let index = 0;

  const schedule = () => {
    if (cancelled || index >= paths.length) return;
    if (typeof window === 'undefined') return;
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(run, { timeout: 1500 });
    } else {
      timeoutHandle = window.setTimeout(run, 0);
    }
  };

  const run = () => {
    if (cancelled || index >= paths.length) return;
    prefetchBundle(paths[index]);
    index += 1;
    schedule();
  };

  schedule();

  return () => {
    cancelled = true;
    if (idleHandle !== null && typeof window !== 'undefined') {
      window.cancelIdleCallback(idleHandle);
    }
    if (timeoutHandle !== null) {
      window.clearTimeout(timeoutHandle);
    }
  };
}
