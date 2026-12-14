import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import {
  dismissModalLayer,
  pushModalLayer,
  updateModalLayerClose,
} from '../../lib/modalStack.ts';
import { Type } from '../../styles/Type.ts';

interface MobileDetailModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Mobile-only (< lg) detail sheet modal participating in the global LIFO modal stack.
 * Closing via Escape, browser Back, backdrop tap, or the close button pops only this layer.
 */
export function MobileDetailModal({
  open,
  title,
  onClose,
  children,
}: MobileDetailModalProps) {
  const isDesktop = useIsDesktop();
  const isVisible = open && !isDesktop;
  const reactId = useId();
  const layerId = `mobile-detail-${reactId}`;
  const [zIndex, setZIndex] = useState(600);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    updateModalLayerClose(layerId, () => onCloseRef.current());
  }, [onClose, layerId]);

  const handleClose = useCallback(() => {
    dismissModalLayer(layerId);
    onCloseRef.current();
  }, [layerId]);

  useEffect(() => {
    if (!isVisible) return;

    const layerZ = pushModalLayer(layerId, () => onCloseRef.current());
    setZIndex(layerZ);

    return () => {
      dismissModalLayer(layerId, { skipHistoryBack: true });
    };
  }, [isVisible, layerId]);

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ zIndex }}
      className="fixed inset-0 flex items-end justify-center bg-black/80 p-2 backdrop-blur-xs sm:items-center sm:p-4 lg:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <h2 className={`${Type.sectionHeading} truncate`}>{title}</h2>
          <button
            type="button"
            aria-label={`Close ${title}`}
            onClick={handleClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {children}
        </div>
      </div>
    </div>
  );
}
