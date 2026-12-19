import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowSquareOut, X } from '@phosphor-icons/react';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import { EchoCostBadge } from './AttributeBadge.tsx';
import { useEchoModal } from './EchoModalContext.tsx';
import { EntityBoxCard } from './EntityBoxCard.tsx';
import { FormattedGameText } from './FormattedGameText.tsx';

interface SonataSetModalProps {
  sonata: SonataSet | null;
  echoes: Echo[];
  onClose: () => void;
}

export function SonataSetModal({ sonata, echoes, onClose }: SonataSetModalProps) {
  const { openEchoModal } = useEchoModal();
  const { zIndex, handleClose, dismissForNavigation } = useModalLayer(
    sonata !== null,
    'sonata-set-detail',
    onClose
  );
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [costFilter, setCostFilter] = useState<1 | 3 | 4 | 'All'>('All');

  useEffect(() => {
    setCostFilter('All');
    if (sonata && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [sonata]);

  const setEchoes = useMemo(() => {
    if (!sonata) return [];
    return echoes
      .filter((e) => e.sonataIds.includes(sonata.id))
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));
  }, [echoes, sonata]);

  const filteredEchoes = useMemo(() => {
    if (costFilter === 'All') return setEchoes;
    return setEchoes.filter((e) => e.cost === costFilter);
  }, [setEchoes, costFilter]);

  if (!sonata) return null;

  const isThreePiece =
    Boolean(sonata.threePieceEffect) ||
    sonata.twoPieceEffect.toLowerCase().includes('3-piece') ||
    sonata.twoPieceEffect.toLowerCase().includes('no 2-piece') ||
    /^3-piece\s*:/i.test(sonata.fivePieceEffect.trim());

  const threePieceText = (sonata.threePieceEffect ?? sonata.fivePieceEffect)
    .replace(/^3-piece\s*:\s*/i, '')
    .trim();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={sonata.name}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 p-5">
          <div className="flex items-center gap-3.5">
            {sonata.iconUrl ? (
              <AssetImage
                src={sonata.iconUrl}
                alt={sonata.name}
                fallbackText={sonata.name}
                width={48}
                height={48}
                fit="contain"
                className="h-12 w-12 shrink-0 rounded-md border border-zinc-800 bg-[#09090b] p-1.5"
              />
            ) : null}
            <div className="space-y-1">
              <h2 className={Type.sectionHeading}>{sonata.name}</h2>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {setEchoes.length} Echoes in set
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close details"
            onClick={handleClose}
            className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        <div
          ref={contentRef}
          className="space-y-5 overflow-y-auto overscroll-contain p-5 text-xs"
        >
          {isThreePiece ? (
            <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
              <span className="font-mono text-amber-300">3-Piece Bonus</span>
              <p className="mt-1 leading-relaxed text-zinc-200">
                <FormattedGameText text={threePieceText} />
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                <span className="font-mono text-zinc-400">2-Piece Bonus</span>
                <p className="mt-1 leading-relaxed text-zinc-200">
                  <FormattedGameText text={sonata.twoPieceEffect} />
                </p>
              </div>
              <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
                <span className="font-mono text-amber-300">5-Piece Bonus</span>
                <p className="mt-1 leading-relaxed text-zinc-200">
                  <FormattedGameText text={sonata.fivePieceEffect} />
                </p>
              </div>
            </div>
          )}

          <div className="space-y-3 border-t border-zinc-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={Type.label}>Echoes in Set ({filteredEchoes.length})</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCostFilter('All')}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    costFilter === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All ({setEchoes.length})
                </button>
                {([4, 3, 1] as const).map((cost) => (
                  <button
                    key={cost}
                    type="button"
                    aria-pressed={costFilter === cost}
                    onClick={() =>
                      setCostFilter((prev) => (prev === cost ? 'All' : cost))
                    }
                    className={cn(
                      'inline-flex items-center justify-center rounded-md border p-1 transition-colors',
                      costFilter === cost
                        ? 'border-amber-500/60 bg-amber-500/15'
                        : 'border-zinc-800 bg-[#09090b] hover:border-zinc-700'
                    )}
                  >
                    <EchoCostBadge cost={cost} />
                  </button>
                ))}
              </div>
            </div>

            {filteredEchoes.length === 0 ? (
              <p className={Type.bodyMuted}>No Echoes match this cost filter.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                {filteredEchoes.map((echo) => (
                  <EntityBoxCard
                    key={echo.id}
                    name={echo.name}
                    imageUrl={echo.iconUrl}
                    rarity={5}
                    topLeft={
                      echo.isBeta ? (
                        <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1 py-0.5 font-mono text-[8px] font-semibold text-cyan-300">
                          BETA
                        </span>
                      ) : undefined
                    }
                    topRight={<EchoCostBadge cost={echo.cost} />}
                    onClick={() => openEchoModal(echo)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
          <Link
            to={`/compendium?tab=sonatas&sonata=${sonata.id}`}
            onClick={dismissForNavigation}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
          >
            <span>View in Sonata Compendium</span>
            <ArrowSquareOut size={13} />
          </Link>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
