import { useCallback, useSyncExternalStore } from 'react';

const BETA_STORAGE_KEY = 'woowa:show-beta';
const listeners = new Set<() => void>();

let storageBound = false;

function readBetaFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BETA_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageBound && typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === BETA_STORAGE_KEY) {
        listeners.forEach((cb) => cb());
      }
    });
    storageBound = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

function writeBetaFlag(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BETA_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  listeners.forEach((cb) => cb());
}

export function useBetaMode(): {
  showBeta: boolean;
  setShowBeta: (enabled: boolean) => void;
  toggleBeta: () => void;
} {
  const showBeta = useSyncExternalStore(subscribe, readBetaFlag, () => false);

  const setShowBeta = useCallback((enabled: boolean) => {
    writeBetaFlag(enabled);
  }, []);

  const toggleBeta = useCallback(() => {
    writeBetaFlag(!readBetaFlag());
  }, []);

  return { showBeta, setShowBeta, toggleBeta };
}

export function filterBetaVisible<T extends { isBeta?: boolean }>(
  items: readonly T[],
  showBeta: boolean
): T[] {
  if (showBeta) return items.slice();
  return items.filter((item) => !item.isBeta);
}
