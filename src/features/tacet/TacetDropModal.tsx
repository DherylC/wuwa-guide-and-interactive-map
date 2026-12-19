import { Check, Lightning, Repeat, Trash, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { EchoCostBadge } from '../../components/ui/AttributeBadge.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { SonataSet } from '../../types/game.ts';
import type { RolledEchoRecord } from '../../types/tacet.ts';
import type { EchoDropDecision } from './TacetEchoInspectorModal.tsx';

interface TacetDropModalProps {
  open: boolean;
  sourceLabel: string;
  claimsLabel: string;
  drops: readonly RolledEchoRecord[];
  decisions: Record<string, EchoDropDecision>;
  sonataMap: Map<string, SonataSet>;
  onInspect: (echo: RolledEchoRecord) => void;
  onInspectSonata: (sonata: SonataSet) => void;
  onKeepAll: () => void;
  onDiscardRemaining: () => void;
  onRunAgain: () => void;
  onClose: () => void;
}

export function TacetDropModal({
  open,
  sourceLabel,
  claimsLabel,
  drops,
  decisions,
  sonataMap,
  onInspect,
  onInspectSonata,
  onKeepAll,
  onDiscardRemaining,
  onRunAgain,
  onClose,
}: TacetDropModalProps) {
  const { zIndex, handleClose } = useModalLayer(
    open,
    'tacet-drop-modal',
    onClose
  );

  if (!open) return null;

  let keptCount = 0;
  let discardedCount = 0;
  let undecidedCount = 0;

  for (const drop of drops) {
    const status = decisions[drop.id] ?? 'undecided';
    if (status === 'kept') keptCount += 1;
    else if (status === 'discarded') discardedCount += 1;
    else undecidedCount += 1;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${sourceLabel} reward drops`}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="woowa-modal-enter flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Lightning size={17} className="shrink-0 text-amber-400" weight="fill" />
            <h2 className={cn(Type.sectionHeading, 'truncate')}>
              {sourceLabel}
            </h2>
            <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-300 tabular-nums">
              {claimsLabel} · {drops.length} Echoes
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close reward modal"
            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <p className="text-xs text-zinc-400">
            Select any Echo card to inspect its Lv. 25 main stats and 5 tuned substats.
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {drops.map((drop) => {
              const decision = decisions[drop.id] ?? 'undecided';
              const sonata = sonataMap.get(drop.sonataId);

              return (
                <EntityBoxCard
                  key={drop.id}
                  name={drop.echoName}
                  imageUrl={drop.echoIconUrl}
                  rarity={5}
                  onClick={() => onInspect(drop)}
                  className={cn(
                    decision === 'discarded' ? 'opacity-45' : undefined
                  )}
                  topLeft={<EchoCostBadge cost={drop.cost} size="sm" />}
                  topRight={
                    decision === 'kept' ? (
                      <span className="rounded border border-emerald-500/50 bg-emerald-950/90 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Kept
                      </span>
                    ) : decision === 'discarded' ? (
                      <span className="rounded border border-zinc-700 bg-zinc-950/90 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                        Discarded
                      </span>
                    ) : null
                  }
                  bottomRight={
                    sonata?.iconUrl ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectSonata(sonata);
                        }}
                        aria-label={`Inspect ${sonata.name}`}
                        title={sonata.name}
                        className="pointer-events-auto transition-transform hover:scale-110"
                      >
                        <AssetImage
                          src={sonata.iconUrl}
                          alt={sonata.name}
                          fallbackText={sonata.name}
                          className="h-5 w-5 object-contain"
                        />
                      </button>
                    ) : null
                  }
                  sublabel={
                    <span className="block truncate text-[11px] font-medium text-zinc-300 tabular-nums">
                      {drop.mainStat.stat} {drop.mainStat.value}
                    </span>
                  }
                />
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="text-xs text-zinc-400 tabular-nums">
            <span className="text-emerald-300">{keptCount} kept</span>
            {' · '}
            <span>{discardedCount} discarded</span>
            {' · '}
            <span className="text-amber-300">{undecidedCount} undecided</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDiscardRemaining}
              disabled={undecidedCount === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash size={14} />
              <span>Discard Remaining</span>
            </button>
            <button
              type="button"
              onClick={onKeepAll}
              disabled={undecidedCount === 0 && discardedCount === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={14} weight="bold" />
              <span>Keep All</span>
            </button>
            <button
              type="button"
              onClick={onRunAgain}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-medium text-zinc-950 transition-colors hover:bg-amber-300"
            >
              <Repeat size={14} weight="bold" />
              <span>Run Again</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
