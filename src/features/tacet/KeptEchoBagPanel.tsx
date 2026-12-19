import { useMemo, useState } from 'react';
import { FunnelSimple, Trash } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { EchoCostBadge } from '../../components/ui/AttributeBadge.tsx';
import {
  CustomSelect,
  type SelectOption,
} from '../../components/ui/CustomSelect.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../components/ui/SegmentedControl.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { SonataSet } from '../../types/game.ts';
import type { RolledEchoRecord } from '../../types/tacet.ts';

const PAGE_SIZE = 100;

type CostFilter = 'all' | '4' | '3' | '1';

const COST_FILTER_OPTIONS: SegmentedOption<CostFilter>[] = [
  { value: 'all', label: 'All' },
  { value: '4', label: 'Cost 4' },
  { value: '3', label: 'Cost 3' },
  { value: '1', label: 'Cost 1' },
];

interface KeptEchoBagPanelProps {
  keptEchoes: readonly RolledEchoRecord[];
  sonataSets: readonly SonataSet[];
  sonataMap: Map<string, SonataSet>;
  onInspectEcho: (echo: RolledEchoRecord) => void;
  onInspectSonata: (sonata: SonataSet) => void;
  onClearBag: () => void;
}

export function KeptEchoBagPanel({
  keptEchoes,
  sonataSets,
  sonataMap,
  onInspectEcho,
  onInspectSonata,
  onClearBag,
}: KeptEchoBagPanelProps) {
  const [search, setSearch] = useState('');
  const [sonataFilter, setSonataFilter] = useState('all');
  const [costFilter, setCostFilter] = useState<CostFilter>('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);

  const sonataOptions: SelectOption[] = useMemo(() => {
    const sorted = [...sonataSets].sort((a, b) => a.name.localeCompare(b.name));
    return [
      { value: 'all', label: 'All Sonata Sets' },
      ...sorted.map((s) => ({ value: s.id, label: s.name })),
    ];
  }, [sonataSets]);

  const filteredEchoes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return keptEchoes.filter((echo) => {
      if (sonataFilter !== 'all' && echo.sonataId !== sonataFilter) {
        return false;
      }
      if (costFilter !== 'all' && String(echo.cost) !== costFilter) {
        return false;
      }
      if (!query) return true;

      const sonataName = sonataMap.get(echo.sonataId)?.name ?? echo.sonataId;
      const haystack = [
        echo.echoName,
        sonataName,
        echo.sourceLabel,
        echo.mainStat.stat,
        echo.mainStat.value,
        ...echo.substats.map((sub) => sub.stat),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [keptEchoes, sonataFilter, costFilter, search, sonataMap]);

  const totalPages = Math.max(1, Math.ceil(filteredEchoes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEchoes.slice(start, start + PAGE_SIZE);
  }, [filteredEchoes, safePage]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSonataChange = (value: string) => {
    setSonataFilter(value);
    setPage(1);
  };

  const handleCostChange = (value: CostFilter) => {
    setCostFilter(value);
    setPage(1);
  };

  return (
    <section className="space-y-4 border-t border-zinc-800 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className={Type.sectionHeading}>Kept Echoes</h2>
          <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-300 tabular-nums">
            {keptEchoes.length.toLocaleString('en-US')}
          </span>
        </div>

        {keptEchoes.length > 0 ? (
          confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearBag();
                  setConfirmClear(false);
                  setPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash size={14} />
                <span>Confirm Clear All</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-rose-500/50 hover:text-rose-300"
            >
              <Trash size={14} />
              <span>Clear Bag</span>
            </button>
          )
        ) : null}
      </div>

      {keptEchoes.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="tacet-bag-search" className={Type.label}>
                Search
              </label>
              <input
                id="tacet-bag-search"
                type="search"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Echo name, Sonata set, main stat, or substat..."
                className="w-full rounded-md border border-zinc-800 bg-[#111114] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 sm:hidden"
            >
              <FunnelSimple size={15} />
              <span>Filters</span>
            </button>
          </div>

          <div
            className={cn(
              'flex-col gap-3 sm:flex sm:flex-row sm:items-end sm:justify-between',
              mobileFiltersOpen ? 'flex' : 'hidden sm:flex'
            )}
          >
            <div className="w-full sm:w-72">
              <CustomSelect
                label="Sonata Set"
                value={sonataFilter}
                options={sonataOptions}
                onChange={handleSonataChange}
              />
            </div>

            <div className="space-y-1.5">
              <div className={Type.label}>Cost</div>
              <SegmentedControl
                ariaLabel="Filter kept echoes by cost"
                value={costFilter}
                onChange={handleCostChange}
                options={COST_FILTER_OPTIONS}
              />
            </div>
          </div>
        </div>
      ) : null}

      {keptEchoes.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
          No kept Echoes yet. Run a Boss, Tacet Field, Nightmare Nest, or TD
          Nest simulation above and keep any rolled Echo to save it here.
        </div>
      ) : filteredEchoes.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
          No kept Echoes match your current search and filters.
        </div>
      ) : (
        <div className="space-y-4">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredEchoes.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="echoes"
          />

          <div className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
            {pageItems.map((echo) => {
              const sonata = sonataMap.get(echo.sonataId);
              return (
                <EntityBoxCard
                  key={echo.id}
                  name={echo.echoName}
                  imageUrl={echo.echoIconUrl}
                  rarity={5}
                  onClick={() => onInspectEcho(echo)}
                  topLeft={<EchoCostBadge cost={echo.cost} size="sm" />}
                  topRight={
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
                      {echo.mainStat.stat} {echo.mainStat.value}
                    </span>
                  }
                />
              );
            })}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredEchoes.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="echoes"
          />
        </div>
      )}
    </section>
  );
}
