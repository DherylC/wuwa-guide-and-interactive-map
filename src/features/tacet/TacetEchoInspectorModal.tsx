import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Heart, Lock, Trash, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  EchoCostBadge,
  RarityBadge,
  SonataBadge,
} from '../../components/ui/AttributeBadge.tsx';
import {
  FormattedGameText,
  formatEchoSkill,
} from '../../components/ui/FormattedGameText.tsx';
import {
  StatRowsGrid,
  type StatRowItem,
} from '../../components/ui/StatRowsGrid.tsx';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';
import type { RolledEchoRecord } from '../../types/tacet.ts';

export type EchoDropDecision = 'undecided' | 'kept' | 'discarded';

interface TacetEchoInspectorModalProps {
  open: boolean;
  echo: RolledEchoRecord | null;
  echoDef: Echo | undefined;
  sonata: SonataSet | undefined;
  mode: 'drop' | 'bag';
  decision?: EchoDropDecision;
  canSwipe?: boolean;
  queuePosition?: { current: number; total: number } | null;
  onInspectSonata: (sonata: SonataSet) => void;
  onKeep?: (echo: RolledEchoRecord) => void;
  onDiscard?: (echo: RolledEchoRecord) => void;
  onSwipeKeep?: (echo: RolledEchoRecord) => void;
  onSwipeDiscard?: (echo: RolledEchoRecord) => void;
  onClose: () => void;
}

const SWIPE_THRESHOLD_PX = 90;
const AXIS_LOCK_PX = 10;

function isHpStatName(statName: string): boolean {
  const normalized = statName.trim().toLowerCase();
  return normalized === 'hp' || normalized === 'hp%';
}

export function TacetEchoInspectorModal({
  open,
  echo,
  echoDef,
  sonata,
  mode,
  decision = 'undecided',
  canSwipe = false,
  queuePosition = null,
  onInspectSonata,
  onKeep,
  onDiscard,
  onSwipeKeep,
  onSwipeDiscard,
  onClose,
}: TacetEchoInspectorModalProps) {
  const { zIndex, handleClose } = useModalLayer(
    open,
    'tacet-echo-inspector',
    onClose
  );
  const iconCatalog = useIconCatalog();

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    axis: 'none' | 'horizontal' | 'vertical';
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    axis: 'none',
  });

  useEffect(() => {
    dragRef.current = {
      active: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      axis: 'none',
    };
    setDragX(0);
    setIsDragging(false);
  }, [echo?.id, open]);

  if (!open || !echo) return null;

  const mainStatRows: StatRowItem[] = [
    {
      statName: echo.mainStat.stat,
      value: echo.mainStat.value,
      iconUrl: resolveStatIcon(iconCatalog, echo.mainStat.stat),
    },
    {
      statName: echo.fixedStat.stat,
      value: echo.fixedStat.value,
      iconUrl: resolveStatIcon(iconCatalog, echo.fixedStat.stat),
    },
  ];

  const isLocked = mode === 'bag' || decision === 'kept';
  const isDiscarded = mode === 'drop' && decision === 'discarded';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSwipe) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (
      e.target instanceof Element &&
      e.target.closest('button, a, input')
    ) {
      return;
    }

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      axis: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSwipe) return;
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.axis === 'none') {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        state.axis = 'vertical';
        return;
      }
      state.axis = 'horizontal';
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (state.axis === 'horizontal') {
      setDragX(dx);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const wasHorizontal = state.axis === 'horizontal';
    const deltaX = e.clientX - state.startX;

    dragRef.current = {
      active: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      axis: 'none',
    };
    setDragX(0);
    setIsDragging(false);

    if (wasHorizontal && Math.abs(deltaX) >= SWIPE_THRESHOLD_PX) {
      if (deltaX > 0) {
        onSwipeKeep?.(echo);
      } else {
        onSwipeDiscard?.(echo);
      }
    }
  };

  const swipeProgress = Math.min(1, Math.abs(dragX) / SWIPE_THRESHOLD_PX);
  const swipeRotation = Math.max(-9, Math.min(9, dragX * 0.032));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${echo.echoName} Lv. ${echo.level} stats`}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-4"
      onClick={handleClose}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        style={
          isDragging && dragX !== 0
            ? {
                transform: `translate3d(${dragX}px, 0, 0) rotate(${swipeRotation}deg)`,
              }
            : undefined
        }
        className={cn(
          'woowa-modal-enter relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]',
          !isDragging && 'transition-transform duration-150 ease-out',
          canSwipe && 'select-none'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {isDragging && dragX !== 0 ? (
          <div
            style={{ opacity: swipeProgress }}
            className={cn(
              'pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg border-2',
              dragX > 0
                ? 'border-emerald-400 bg-emerald-500/20'
                : 'border-rose-400 bg-rose-500/20'
            )}
          >
            <span
              className={cn(
                'rounded-md border px-4 py-1.5 text-sm font-bold tracking-wider',
                dragX > 0
                  ? 'border-emerald-400/70 bg-emerald-950/95 text-emerald-300'
                  : 'border-rose-400/70 bg-rose-950/95 text-rose-300'
              )}
            >
              {dragX > 0 ? 'KEEP' : 'DISCARD'}
            </span>
          </div>
        ) : null}

        <div className="flex shrink-0 items-start gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <AssetImage
            src={echo.echoIconUrl}
            alt={echo.echoName}
            fallbackText={echo.echoName}
            className="h-14 w-14 shrink-0 rounded-md border border-zinc-800 bg-zinc-950 p-1 object-contain"
          />

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                {isLocked ? (
                  <Lock
                    size={14}
                    weight="fill"
                    aria-label="Kept Echo"
                    className="shrink-0 text-emerald-400"
                  />
                ) : isDiscarded ? (
                  <Trash
                    size={14}
                    weight="fill"
                    aria-label="Discarded Echo"
                    className="shrink-0 text-rose-400"
                  />
                ) : null}
                <h2 className={cn(Type.sectionHeading, 'truncate')}>
                  {echo.echoName}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {queuePosition ? (
                  <span className="text-[11px] font-medium text-zinc-400 tabular-nums">
                    {queuePosition.current}/{queuePosition.total}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close Echo inspector"
                  className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <RarityBadge rarity={5} size={12} />
              <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-300 tabular-nums">
                Lv. {echo.level}
              </span>
              <EchoCostBadge cost={echo.cost} size="sm" />
              <SonataBadge
                sonata={sonata}
                fallbackName={echo.sonataId}
                onClick={sonata ? () => onInspectSonata(sonata) : undefined}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-4">
          <section className="space-y-1.5">
            <h3 className={Type.label}>Main Stats</h3>
            <StatRowsGrid rows={mainStatRows} />
          </section>

          <section className="space-y-1.5">
            <h3 className={Type.label}>Tuned Substats</h3>
            <div className="flex flex-col gap-1">
              {echo.substats.map((sub) => {
                const iconUrl = resolveStatIcon(iconCatalog, sub.stat);
                return (
                  <div
                    key={sub.stat}
                    className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-900/75 px-3 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-zinc-100">
                      {isHpStatName(sub.stat) ? (
                        <Heart
                          size={15}
                          weight="bold"
                          className="shrink-0 text-zinc-200"
                        />
                      ) : iconUrl ? (
                        <img
                          src={iconUrl}
                          alt=""
                          className="h-4 w-4 shrink-0 object-contain"
                        />
                      ) : null}
                      <span className="truncate">{sub.stat}</span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-zinc-50 tabular-nums">
                      {sub.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {echoDef ? (
            <section className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className={Type.label}>Echo Skill</h3>
                {typeof echoDef.cooldownSeconds === 'number' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 tabular-nums">
                    <Clock size={12} />
                    <span>CD {echoDef.cooldownSeconds}s</span>
                  </span>
                ) : null}
              </div>
              <p className="rounded-md border border-zinc-800/80 bg-[#09090b] p-2.5 text-xs leading-relaxed text-zinc-300">
                <FormattedGameText text={formatEchoSkill(echoDef, 5)} />
              </p>
            </section>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-4 py-2.5">
          {mode === 'drop' ? (
            <>
              <span className="text-[11px] text-zinc-500">
                {canSwipe
                  ? 'Swipe left to discard · right to keep'
                  : '\u00A0'}
              </span>

              <div className="flex items-center gap-2">
                {onDiscard ? (
                  <button
                    type="button"
                    onClick={() => onDiscard(echo)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/50 hover:text-rose-300"
                  >
                    <Trash size={14} />
                    <span>Discard</span>
                  </button>
                ) : null}
                {onKeep ? (
                  <button
                    type="button"
                    onClick={() => onKeep(echo)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors',
                      decision === 'kept'
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'bg-amber-400 text-zinc-950 hover:bg-amber-300'
                    )}
                  >
                    <Check size={14} weight="bold" />
                    <span>{decision === 'kept' ? 'Kept' : 'Keep Echo'}</span>
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <span className="text-[11px] text-zinc-500">
                Lv. {echo.level} Echo
              </span>
              <div className="flex items-center gap-2">
                {onDiscard ? (
                  <button
                    type="button"
                    onClick={() => onDiscard(echo)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
                  >
                    <Trash size={14} />
                    <span>Discard from Bag</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
