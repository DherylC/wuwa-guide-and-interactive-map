import { type ReactNode, useEffect, useState } from 'react';
import { cn } from '../../lib/cn.ts';

interface CollapsibleContainerProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  /** Keep content visible at >= sm regardless of `open` (for mobile filter strips) */
  alwaysOpenFromSm?: boolean;
  /** Allow dropdown popovers (like CustomSelect) to overflow once open */
  allowOverflowWhenOpen?: boolean;
  /** Unmount children after close animation completes (good for mobile accordions) */
  lazyUnmount?: boolean;
}

/**
 * Smooth, quick CSS-grid row reveal container (`0fr -> 1fr`) for expandable panels.
 * Animates only the outer container so mapped inner items render without stutter.
 */
export function CollapsibleContainer({
  open,
  children,
  className,
  innerClassName,
  alwaysOpenFromSm = false,
  allowOverflowWhenOpen = false,
  lazyUnmount = false,
}: CollapsibleContainerProps) {
  const [mounted, setMounted] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const [overflowVisible, setOverflowVisible] = useState(open && allowOverflowWhenOpen);

  useEffect(() => {
    if (!lazyUnmount) {
      setExpanded(open);
      return;
    }

    if (open) {
      setMounted(true);
      const frame = window.requestAnimationFrame(() => {
        setExpanded(true);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    setExpanded(false);
    const timer = window.setTimeout(() => {
      setMounted(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [open, lazyUnmount]);

  useEffect(() => {
    if (!allowOverflowWhenOpen) {
      setOverflowVisible(false);
      return;
    }
    if (!open) {
      setOverflowVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setOverflowVisible(true);
    }, 210);
    return () => window.clearTimeout(timer);
  }, [open, allowOverflowWhenOpen]);

  if (lazyUnmount && !mounted) {
    return null;
  }

  const isOpen = lazyUnmount ? expanded : open;

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        alwaysOpenFromSm && 'sm:grid-rows-[1fr] sm:opacity-100',
        className
      )}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget || e.propertyName !== 'grid-template-rows') return;
        if (lazyUnmount && !open) {
          setMounted(false);
        }
        if (allowOverflowWhenOpen && open) {
          setOverflowVisible(true);
        }
      }}
    >
      <div
        className={cn(
          'min-h-0',
          overflowVisible ? 'overflow-visible' : 'overflow-hidden',
          alwaysOpenFromSm && 'sm:overflow-visible',
          !isOpen && 'pointer-events-none',
          alwaysOpenFromSm && 'sm:pointer-events-auto',
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
