import { useMemo, useState } from 'react';
import { Clock, Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  EchoCostBadge,
  RarityBadge,
  SonataBadge,
  StatBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText, formatEchoSkill } from '../../components/ui/FormattedGameText.tsx';
import { MobileDetailModal } from '../../components/ui/MobileDetailModal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { StatRowsGrid } from '../../components/ui/StatRowsGrid.tsx';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { cn } from '../../lib/cn.ts';
import {
  ECHO_MAIN_STATS_BY_COST,
  ECHO_RARITY_LABELS,
  ECHO_SUBSTAT_RANGES,
  clampEchoRarity,
} from '../../lib/echoStats.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';

interface EchoesArchiveProps {
  echoes: Echo[];
  sonataSets: SonataSet[];
  onInspectSonata?: (sonataId: string) => void;
}

const PAGE_SIZE = 100;

export function EchoesArchive({
  echoes,
  sonataSets,
  onInspectSonata,
}: EchoesArchiveProps) {
  const isDesktop = useIsDesktop();
  const [search, setSearch] = useState('');
  const [costFilter, setCostFilter] = useState<1 | 3 | 4 | 'All'>('All');
  const [sonataFilter, setSonataFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [echoRarity, setEchoRarity] = useState<number>(5);
  const [page, setPage] = useState<number>(1);

  const sonataMap = new Map(sonataSets.map((s) => [s.id, s]));

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return echoes
      .filter((e) => {
        if (q && !e.name.toLowerCase().includes(q) && !e.skillDescription.toLowerCase().includes(q)) {
          return false;
        }
        if (costFilter !== 'All' && e.cost !== costFilter) return false;
        if (sonataFilter !== 'All' && !e.sonataIds.includes(sonataFilter)) return false;
        return true;
      })
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));
  }, [echoes, search, costFilter, sonataFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeEcho = filtered.find((e) => e.id === selectedId) ?? pageItems[0] ?? filtered[0] ?? null;
  const activeRarity = clampEchoRarity(echoRarity);
  const activeFilterCount = (costFilter !== 'All' ? 1 : 0) + (sonataFilter !== 'All' ? 1 : 0);

  const renderEchoDetailContent = () => {
    if (!activeEcho) return null;
    return (
      <>
        <div className="flex items-start gap-3.5 border-b border-zinc-800 pb-4">
          <AssetImage
            src={activeEcho.iconUrl}
            alt={activeEcho.name}
            fallbackText={activeEcho.name}
            width={68}
            height={68}
            className="h-17 w-17 shrink-0 rounded-md border border-zinc-800 bg-zinc-950"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={Type.sectionHeading}>{activeEcho.name}</h2>
              <EchoCostBadge cost={activeEcho.cost} size="md" />
              {activeEcho.isBeta ? (
                <span className="rounded border border-cyan-500/50 bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  BETA
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <RarityBadge rarity={activeRarity} size={13} />
              {activeEcho.cooldownSeconds ? (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400">
                  <Clock size={13} />
                  CD {activeEcho.cooldownSeconds}s
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-2 border-b border-zinc-800 pb-4">
          <CustomSlider
            label="Echo Rarity"
            value={activeRarity}
            min={2}
            max={5}
            stops={[2, 3, 4, 5]}
            formatValue={(v) => `${v}★`}
            onChange={setEchoRarity}
          />
          <span className={Type.monoSmall}>{ECHO_RARITY_LABELS[activeRarity]}</span>
        </div>

        <div className="space-y-1.5 border-b border-zinc-800 pb-4">
          <h3 className={Type.label}>Echo Skill ({activeRarity}★ Scaling)</h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            <FormattedGameText text={formatEchoSkill(activeEcho, activeRarity)} />
          </p>
        </div>

        <div className="space-y-2 border-b border-zinc-800 pb-4">
          <span className={Type.label}>Possible Sonata Effects</span>
          <div className="flex flex-wrap gap-1.5">
            {activeEcho.sonataIds.map((sid) => {
              const s = sonataMap.get(sid);
              return (
                <SonataBadge
                  key={sid}
                  sonata={s}
                  fallbackName={sid}
                  onClick={() => {
                    if (mobileModalOpen) setMobileModalOpen(false);
                    if (onInspectSonata) {
                      onInspectSonata(sid);
                    } else {
                      setSonataFilter(sonataFilter === sid ? 'All' : sid);
                    }
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-b border-zinc-800 pb-4">
          <span className={Type.label}>
            Max Main Stats ({activeEcho.cost}-Cost @ {activeRarity}★)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ECHO_MAIN_STATS_BY_COST[activeEcho.cost].map((row) => (
              <StatBadge
                key={row.stat}
                statName={row.stat}
                value={row.maxByRarity[activeRarity]}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className={Type.label}>Substat Roll Ranges</span>
          <StatRowsGrid
            rows={ECHO_SUBSTAT_RANGES.map((sub) => ({
              statName: sub.stat,
              value: `${sub.min}–${sub.max}`,
            }))}
          />
        </div>
      </>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-3 sm:p-4">
        <div className="flex items-end gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor="echoes-search" className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id="echoes-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Echo name or skill…"
                className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium sm:hidden',
              mobileFiltersOpen || activeFilterCount > 0
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-[#09090b] text-zinc-300'
            )}
          >
            <Funnel size={14} />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          {search !== '' || activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCostFilter('All');
                setSonataFilter('All');
                setPage(1);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        <Collapsible
          open={mobileFiltersOpen}
          alwaysOpenFromSm
          allowOverflowWhenOpen
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-zinc-800/80 pt-2 sm:gap-4 sm:pt-3">
            <div className="space-y-1.5">
              <span className={Type.label}>Cost</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCostFilter('All');
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    costFilter === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All
                </button>
                {([4, 3, 1] as const).map((cost) => {
                  const active = costFilter === cost;
                  return (
                    <button
                      key={cost}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setCostFilter((prev) => (prev === cost ? 'All' : cost));
                        setPage(1);
                      }}
                      className={cn(
                        'inline-flex items-center justify-center gap-1 rounded-md border p-1 transition-colors',
                        active
                          ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-800 bg-[#09090b] hover:border-zinc-700'
                      )}
                    >
                      <EchoCostBadge cost={cost} size="md" />
                      {active ? <X size={11} className="mr-0.5 shrink-0 opacity-80" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

          <div className="w-full sm:w-64">
            <CustomSelect
              label="Sonata Set"
              value={sonataFilter}
              onChange={(val) => {
                setSonataFilter(val);
                setPage(1);
              }}
              options={[
                { value: 'All', label: 'All Sonata Sets' },
                ...sonataSets.map((s) => ({
                  value: s.id,
                  label: s.name,
                  iconUrl: s.iconUrl,
                })),
              ]}
            />
          </div>
          </div>
        </Collapsible>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="Echoes"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 md:grid-cols-5">
            {pageItems.map((echo) => (
              <EntityBoxCard
                key={echo.id}
                name={echo.name}
                imageUrl={echo.iconUrl}
                rarity={5}
                selected={activeEcho?.id === echo.id}
                onClick={() => {
                  setSelectedId(echo.id);
                  if (!isDesktop) setMobileModalOpen(true);
                }}
                topLeft={
                  echo.isBeta ? (
                    <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                      BETA
                    </span>
                  ) : null
                }
                topRight={<EchoCostBadge cost={echo.cost} />}
              />
            ))}
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5">
          {activeEcho ? (
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto overscroll-contain rounded-lg border border-zinc-800 bg-[#111114] p-5">
              {renderEchoDetailContent()}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-center">
              <p className={Type.bodyMuted}>No Echoes match your filters.</p>
            </div>
          )}
        </div>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="Echoes"
      />

      <MobileDetailModal
        open={mobileModalOpen && activeEcho !== null}
        title={activeEcho?.name ?? 'Echo Details'}
        onClose={() => setMobileModalOpen(false)}
      >
        {renderEchoDetailContent()}
      </MobileDetailModal>
    </div>
  );
}
