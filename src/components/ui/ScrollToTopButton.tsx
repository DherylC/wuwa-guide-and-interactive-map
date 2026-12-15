import { useEffect, useState } from 'react';
import { ArrowUp } from '@phosphor-icons/react';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > 420);
    };
    const onScroll = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!visible) return null;

  const scrollToTop = () => {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll back to top"
      title="Back to top"
      className="fixed right-4 bottom-5 z-30 flex h-11 w-11 items-center justify-center rounded-md border border-zinc-700 bg-[#111114]/95 text-zinc-200 transition-colors hover:border-amber-400/70 hover:text-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      <ArrowUp size={18} weight="bold" />
    </button>
  );
}
