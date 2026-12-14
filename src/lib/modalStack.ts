interface ModalLayerEntry {
  id: string;
  onClose: () => void;
}

const BASE_Z_INDEX = 600;
const Z_STEP = 10;

const stack: ModalLayerEntry[] = [];
let ignoreNextPopCount = 0;
let listenersInstalled = false;
let prevHtmlOverflow: string | null = null;
let prevBodyOverflow: string | null = null;
let scrollLocked = false;

function syncBodyScrollLock() {
  if (typeof document === 'undefined') return;
  if (stack.length > 0 && !scrollLocked) {
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    scrollLocked = true;
  } else if (stack.length === 0 && scrollLocked) {
    document.documentElement.style.overflow = prevHtmlOverflow ?? '';
    document.body.style.overflow = prevBodyOverflow ?? '';
    prevHtmlOverflow = null;
    prevBodyOverflow = null;
    scrollLocked = false;
  }
}

function handlePopState() {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return;
  }
  const top = stack.pop();
  syncBodyScrollLock();
  if (top) {
    top.onClose();
  }
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented || stack.length === 0) {
    return;
  }
  const top = stack.pop();
  syncBodyScrollLock();
  if (!top) return;
  e.preventDefault();
  ignoreNextPopCount += 1;
  window.history.back();
  top.onClose();
}

function ensureListeners() {
  if (listenersInstalled || typeof window === 'undefined') return;
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('keydown', handleKeyDown);
  listenersInstalled = true;
}

export function pushModalLayer(id: string, onClose: () => void): number {
  ensureListeners();
  const existingIndex = stack.findIndex((entry) => entry.id === id);
  if (existingIndex !== -1) {
    stack[existingIndex].onClose = onClose;
    syncBodyScrollLock();
    return BASE_Z_INDEX + existingIndex * Z_STEP;
  }
  stack.push({ id, onClose });
  syncBodyScrollLock();
  if (typeof window !== 'undefined') {
    window.history.pushState({ woowaOverlayId: id }, '');
  }
  return BASE_Z_INDEX + (stack.length - 1) * Z_STEP;
}

export function updateModalLayerClose(id: string, onClose: () => void): void {
  const entry = stack.find((item) => item.id === id);
  if (entry) {
    entry.onClose = onClose;
  }
}

export function dismissModalLayer(
  id: string,
  opts?: { skipHistoryBack?: boolean }
): void {
  const index = stack.findIndex((entry) => entry.id === id);
  if (index === -1) return;
  stack.splice(index, 1);
  syncBodyScrollLock();
  if (!opts?.skipHistoryBack && typeof window !== 'undefined') {
    ignoreNextPopCount += 1;
    window.history.back();
  }
}

export function getModalLayerZIndex(id: string, fallback = BASE_Z_INDEX): number {
  const index = stack.findIndex((entry) => entry.id === id);
  return index === -1 ? fallback : BASE_Z_INDEX + index * Z_STEP;
}
