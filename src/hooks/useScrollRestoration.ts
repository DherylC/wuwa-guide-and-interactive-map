import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

const STORAGE_KEY = 'woowa:scroll-positions';
const MAX_RESTORE_FRAMES = 48;

const positions = new Map<string, number>();
let positionsLoaded = false;

function loadPositions() {
  if (positionsLoaded || typeof window === 'undefined') return;
  positionsLoaded = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        positions.set(key, value);
      }
    }
  } catch {
    // Ignore storage access or malformed payloads.
  }
}

function persistPositions() {
  if (typeof window === 'undefined') return;
  try {
    const record: Record<string, number> = {};
    for (const [key, value] of positions) {
      record[key] = value;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage access failures.
  }
}

export function useScrollRestoration(): void {
  const location = useLocation();
  const navigationType = useNavigationType();
  const keyRef = useRef(location.key);
  const prevLocationRef = useRef({
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
  });
  const suppressSaveRef = useRef(false);

  useEffect(() => {
    loadPositions();
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (suppressSaveRef.current) return;
      positions.set(keyRef.current, window.scrollY);
    };
    const onPageHide = () => {
      persistPositions();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      persistPositions();
    };
  }, []);

  useEffect(() => {
    loadPositions();

    const key = location.key;
    const previous = prevLocationRef.current;
    prevLocationRef.current = {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    };
    keyRef.current = key;

    const isSamePathQueryOrHashChange =
      location.pathname === previous.pathname &&
      (location.search !== previous.search || location.hash !== previous.hash);

    let cancelled = false;
    let rafId: number | null = null;

    const restorePosition = (targetY: number) => {
      suppressSaveRef.current = true;
      let frames = 0;

      const tick = () => {
        if (cancelled) return;
        const doc = document.documentElement;
        const maxScrollable = Math.max(0, doc.scrollHeight - window.innerHeight);
        if (maxScrollable >= targetY || frames >= MAX_RESTORE_FRAMES) {
          window.scrollTo(0, Math.min(targetY, maxScrollable));
          suppressSaveRef.current = false;
          return;
        }
        window.scrollTo(0, Math.min(targetY, maxScrollable));
        frames += 1;
        rafId = window.requestAnimationFrame(tick);
      };

      tick();
    };

    if (navigationType === 'POP') {
      const stored = positions.get(key);
      if (isSamePathQueryOrHashChange) {
        if (stored !== undefined) restorePosition(stored);
      } else {
        restorePosition(stored ?? 0);
      }
    } else if (!isSamePathQueryOrHashChange) {
      window.scrollTo(0, 0);
      positions.set(key, 0);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (!suppressSaveRef.current) {
        positions.set(key, window.scrollY);
      }
      suppressSaveRef.current = false;
      persistPositions();
    };
  }, [location.key, location.pathname, location.search, location.hash, navigationType]);
}
