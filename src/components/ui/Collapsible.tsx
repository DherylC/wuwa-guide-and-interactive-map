import { type ReactNode, useState } from 'react';
import { cn } from '../../lib/cn.ts';

interface CollapsibleProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  alwaysOpenFromSm?: boolean;
  allowOverflowWhenOpen?: boolean;
}

export function Collapsible({
  open,
  children,
  className,
  innerClassName,
  alwaysOpenFromSm = false,
  allowOverflowWhenOpen = false,
}: CollapsibleProps) {
  const [overflowVisible, setOverflowVisible] = useState(false);
  const allowOverflow = allowOverflowWhenOpen && open;

  return (
    <div
      onTransitionEnd={(e) => {
        if (
          e.target !== e.currentTarget ||
          !allowOverflowWhenOpen ||
          e.propertyName !== 'grid-template-rows'
        ) {
          return;
        }
        setOverflowVisible(open);
      }}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        alwaysOpenFromSm && 'sm:grid-rows-[1fr] sm:opacity-100',
        className
      )}
    >
      <div
        className={cn(
          'min-h-0',
          allowOverflow && overflowVisible ? 'overflow-visible' : 'overflow-hidden',
          allowOverflow && 'motion-reduce:overflow-visible',
          alwaysOpenFromSm && 'sm:overflow-visible',
          !open && 'pointer-events-none',
          alwaysOpenFromSm && 'sm:pointer-events-auto',
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
