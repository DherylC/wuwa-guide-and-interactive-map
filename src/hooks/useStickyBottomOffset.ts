import { type RefObject, useEffect, useState } from 'react';

/**
 * Computes a dynamic `top` value for `position: sticky` sidebars that may exceed
 * the viewport height. When shorter than the available viewport, returns `topClearance`.
 * When taller than the viewport, returns a negative offset (`viewportHeight - elHeight - bottomClearance`)
 * so the sidebar scrolls naturally until its bottom reaches `bottomClearance` above the viewport bottom,
 * then pins cleanly while the sibling column keeps scrolling.
 */
export function useStickyBottomOffset(
  ref: RefObject<HTMLElement | null>,
  topClearance = 80,
  bottomClearance = 16
): number {
  const [stickyTop, setStickyTop] = useState<number>(topClearance);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const recalc = () => {
      const elHeight = el.getBoundingClientRect().height;
      const viewportHeight = window.innerHeight;
      const available = viewportHeight - topClearance - bottomClearance;
      if (elHeight <= available || elHeight === 0) {
        setStickyTop(topClearance);
      } else {
        setStickyTop(Math.round(viewportHeight - elHeight - bottomClearance));
      }
    };

    recalc();

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(recalc);
      observer.observe(el);
    }
    window.addEventListener('resize', recalc);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, [ref, topClearance, bottomClearance]);

  return stickyTop;
}
