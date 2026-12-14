import { useMemo, useState } from 'react';
import { CaretDown, MagnifyingGlass } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { EchoCostBadge, SonataBadge } from '../../components/ui/AttributeBadge.tsx';
import { CollapsibleContainer } from '../../components/ui/CollapsibleContainer.tsx';
import { useEchoModal } from '../../components/ui/EchoModalContext.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';

interface SonataSetsArchiveProps {
  sonataSets: SonataSet[];
  echoes: Echo[];
  initialSonataId?: string | null;
}

export function SonataSetsArchive({
  sonataSets,
  echoes,
  initialSonataId,
}: SonataSetsArchiveProps) {
  const { openEchoModal } = useEchoModal();
  const isDesktop = useIsDesktop();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSonataId ?? null);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(
    initialSonataId ?? null
  );
  const [costFilter, setCostFilter] = useState<1 | 3 | 4 | 'All'>('All');

  const echoCountBySonata = useMemo(() => {
    const counts = new Map<string, number>();
    for (const echo of echoes) {
      for (const sid of echo.sonataIds) {
        counts.set(sid, (counts.get(sid) ?? 0) + 1);
      }
    }
    return counts;
  }, [echoes]);

  const filteredSets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sonataSets.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.twoPieceEffect.toLowerCase().includes(q) ||
        s.fivePieceEffect.toLowerCase().includes(q)
      );
    });
  }, [sonataSets, search]);

  const activeSet =
    filteredSets.find((s) => s.id === selectedId) ?? filteredSets[0] ?? null;

  const getFilteredSetEchoes = (setId: string) =>
    echoes
      .filter((e) => {
        if (!e.sonataIds.includes(setId)) return false;
        if (costFilter !== 'All' && e.cost !== costFilter) return false;
        return true;
      })
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

  const activeSetEchoes = activeSet ? getFilteredSetEchoes(activeSet.id) : [];

  const renderSetBonuses = (set: SonataSet, echoTotal: number) => {
    const isThreePiece =
      Boolean(set.threePieceEffect) ||
      set.twoPieceEffect.toLowerCase().includes('3-piece') ||
      set.twoPieceEffect.toLowerCase().includes('no 2-piece') ||
      /^3-piece\s*:/i.test(set.fivePieceEffect.trim());
    const threePieceText = (set.threePieceEffect ?? set.fivePieceEffect)
      .replace(/^3-piece\s*:\s*/i, '')
      .trim();

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <SonataBadge sonata={set} className="px-3 py-1 text-sm" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCostFilter('All')}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                costFilter === 'All'
                  ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                  : 'border-zinc-800 bg-[#09090b] text-zinc-300'
              )}
            >
              All ({echoTotal})
            </button>
            {([4, 3, 1] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={costFilter === c}
                onClick={() => setCostFilter((prev) => (prev === c ? 'All' : c))}
                className={cn(
                  'inline-flex items-center justify-center rounded-md border p-1 transition-colors',
                  costFilter === c
                    ? 'border-amber-500/60 bg-amber-500/15'
                    : 'border-zinc-800 bg-[#09090b] hover:border-zinc-700'
                )}
              >
                <EchoCostBadge cost={c} />
              </button>
            ))}
          </div>
        </div>

        {isThreePiece ? (
          <div className="rounded border border-zinc-800 bg-[#09090b] p-3 text-xs">
            <span className="font-mono text-amber-300">3-Piece Bonus</span>
            <p className="mt-1 leading-relaxed text-zinc-200">
              <FormattedGameText text={threePieceText} />
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
              <span className="font-mono text-zinc-400">2-Piece Bonus</span>
              <p className="mt-1 leading-relaxed text-zinc-200">
                <FormattedGameText text={set.twoPieceEffect} />
              </p>
            </div>
            <div className="rounded border border-zinc-800 bg-[#09090b] p-3">
              <span className="font-mono text-amber-300">5-Piece Bonus</span>
              <p className="mt-1 leading-relaxed text-zinc-200">
                <FormattedGameText text={set.fivePieceEffect} />
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-4">
        <div className="min-w-[220px] flex-1 max-w-md space-y-1.5">
          <label htmlFor="sonatas-search" className={Type.label}>
            Search
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
            />
            <input
              id="sonatas-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Sonata set name or effect…"
              className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>
        </div>
        <span className={Type.monoSmall}>{filteredSets.length} Sonata Sets</span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column on desktop; full interactive accordion dropdowns on mobile */}
        <div className="space-y-2 lg:col-span-4">
          {filteredSets.map((set) => {
            const active = isDesktop
              ? activeSet?.id === set.id
              : mobileExpandedId === set.id;
            const count = echoCountBySonata.get(set.id) ?? 0;
            const mobileEchoes = !isDesktop && active ? getFilteredSetEchoes(set.id) : [];

            return (
              <div key={set.id} className="space-y-2">
                <button
                  type="button"
                  aria-expanded={!isDesktop ? active : undefined}
                  onClick={() => {
                    if (isDesktop) {
                      setSelectedId(set.id);
                    } else {
                      setSelectedId(set.id);
                      setMobileExpandedId((prev) => (prev === set.id ? null : set.id));
                    }
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors',
                    active
                      ? 'border-amber-500/50 bg-[#18181d]'
                      : 'border-zinc-800 bg-[#111114] hover:border-zinc-700'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {set.iconUrl ? (
                      <AssetImage
                        src={set.iconUrl}
                        alt={set.name}
                        fallbackText={set.name}
                        width={26}
                        height={26}
                        className="h-6.5 w-6.5 shrink-0 object-contain"
                      />
                    ) : null}
                    <span className={cn(Type.cardTitle, 'truncate')}>{set.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                      {count} Echoes
                    </span>
                    <CaretDown
                      size={14}
                      className={cn(
                        'text-zinc-400 transition-transform lg:hidden',
                        active ? 'rotate-180 text-amber-300' : ''
                      )}
                    />
                  </div>
                </button>

                {/* Mobile Accordion Dropdown Details directly underneath the set button */}
                <CollapsibleContainer
                  open={!isDesktop && active}
                  lazyUnmount
                  className="lg:hidden"
                >
                  <div className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-4">
                    {renderSetBonuses(set, mobileEchoes.length)}
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {mobileEchoes.map((echo) => (
                        <EntityBoxCard
                          key={echo.id}
                          name={echo.name}
                          imageUrl={echo.iconUrl}
                          rarity={5}
                          onClick={() => openEchoModal(echo)}
                          topRight={<EchoCostBadge cost={echo.cost} />}
                        />
                      ))}
                    </div>
                  </div>
                </CollapsibleContainer>
              </div>
            );
          })}
        </div>

        {/* Desktop Right: Stickied to top with fixed Set Bonuses + clipped scrollable Echo grid underneath */}
        <div className="hidden lg:block lg:col-span-8">
          {activeSet ? (
            <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
              <div className="shrink-0 border-b border-zinc-800 p-5">
                {renderSetBonuses(activeSet, activeSetEchoes.length)}
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-5">
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {activeSetEchoes.map((echo) => (
                    <EntityBoxCard
                      key={echo.id}
                      name={echo.name}
                      imageUrl={echo.iconUrl}
                      rarity={5}
                      onClick={() => openEchoModal(echo)}
                      topRight={<EchoCostBadge cost={echo.cost} />}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
