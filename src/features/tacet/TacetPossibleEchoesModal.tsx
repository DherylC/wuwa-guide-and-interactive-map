import { useMemo, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  EchoCostBadge,
  SonataBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { useEchoModal } from '../../components/ui/EchoModalContext.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../components/ui/SegmentedControl.tsx';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';

type PossibleCostFilter = 'all' | '3' | '1';

const COST_FILTER_OPTIONS: SegmentedOption<PossibleCostFilter>[] = [
  { value: 'all', label: 'All' },
  { value: '3', label: 'Cost 3' },
  { value: '1', label: 'Cost 1' },
];

interface TacetPossibleEchoesModalProps {
  open: boolean;
  sourceLabel: string;
  sonataIds: readonly string[];
  echoes: readonly Echo[];
  sonataMap: Map<string, SonataSet>;
  onInspectSonata: (sonata: SonataSet) => void;
  onClose: () => void;
}

export function TacetPossibleEchoesModal({
  open,
  sourceLabel,
  sonataIds,
  echoes,
  sonataMap,
  onInspectSonata,
  onClose,
}: TacetPossibleEchoesModalProps) {
  const { zIndex, handleClose } = useModalLayer(
    open,
    'tacet-possible-echoes',
    onClose
  );
  const { openEchoModal } = useEchoModal();
  const [costFilter, setCostFilter] = useState<PossibleCostFilter>('all');

  const sonataSet = useMemo(() => new Set(sonataIds), [sonataIds]);

  const filteredEchoes = useMemo(() => {
    if (costFilter === 'all') return echoes;
    const cost = Number(costFilter);
    return echoes.filter((echo) => echo.cost === cost);
  }, [echoes, costFilter]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${sourceLabel} possible Echoes`}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2 className={cn(Type.sectionHeading, 'truncate')}>
              {sourceLabel}
            </h2>
            <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-300 tabular-nums">
              {echoes.length} Possible Echoes
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close possible Echoes"
            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#111114] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {sonataIds.map((id) => {
              const sonata = sonataMap.get(id);
              return (
                <SonataBadge
                  key={id}
                  sonata={sonata}
                  fallbackName={id}
                  onClick={sonata ? () => onInspectSonata(sonata) : undefined}
                />
              );
            })}
          </div>

          <SegmentedControl
            ariaLabel="Filter possible echoes by cost"
            value={costFilter}
            onChange={setCostFilter}
            options={COST_FILTER_OPTIONS}
          />
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {filteredEchoes.length === 0 ? (
            <p className="text-sm text-zinc-400">
              No Echoes match this cost filter.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {filteredEchoes.map((echo) => {
                const matchingSetIds = echo.sonataIds.filter((id) =>
                  sonataSet.has(id)
                );
                return (
                  <EntityBoxCard
                    key={echo.id}
                    name={echo.name}
                    imageUrl={echo.iconUrl}
                    rarity={5}
                    onClick={() => openEchoModal(echo)}
                    topLeft={<EchoCostBadge cost={echo.cost} size="sm" />}
                    topRight={
                      matchingSetIds.length > 0 ? (
                        <div className="flex items-center gap-0.5">
                          {matchingSetIds.map((id) => {
                            const sonata = sonataMap.get(id);
                            if (!sonata?.iconUrl) return null;
                            return (
                              <AssetImage
                                key={id}
                                src={sonata.iconUrl}
                                alt={sonata.name}
                                fallbackText={sonata.name}
                                className="h-4 w-4 object-contain sm:h-4.5 sm:w-4.5"
                              />
                            );
                          })}
                        </div>
                      ) : null
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
