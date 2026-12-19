import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { RarityBadge } from '../../components/ui/AttributeBadge.tsx';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { MobileDetailModal } from '../../components/ui/MobileDetailModal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { GameItem, Rarity } from '../../types/game.ts';

interface ItemsArchiveProps {
  items: GameItem[];
}

const PAGE_SIZE = 100;

export function ItemsArchive({ items }: ItemsArchiveProps) {
  const isDesktop = useIsDesktop();
  const [searchParams] = useSearchParams();
  const initialItemParam = searchParams.get('item');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'All'>('All');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(initialItemParam);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // memo: expensive over full catalog
  const typeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.typeName, (counts.get(item.typeName) ?? 0) + 1);
    }
    return [
      { value: 'All', label: 'All Categories', hint: String(items.length) },
      ...Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ value: name, label: name, hint: String(count) })),
    ];
  }, [items]);

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => {
        if (
          q &&
          !i.name.toLowerCase().includes(q) &&
          !i.typeName.toLowerCase().includes(q) &&
          !(i.description ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        if (typeFilter !== 'All' && i.typeName !== typeFilter) return false;
        if (rarityFilter !== 'All' && i.rarity !== rarityFilter) return false;
        return true;
      })
      .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  }, [items, search, typeFilter, rarityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeItem =
    filtered.find((i) => i.id === selectedId) ?? pageItems[0] ?? filtered[0] ?? null;

  // Deep-link support for `?item=<id>` (e.g. from ItemModalContext): jump to item's page & open mobile sheet
  useEffect(() => {
    if (!initialItemParam) return;
    setSelectedId(initialItemParam);
    const idx = filtered.findIndex((i) => i.id === initialItemParam);
    if (idx >= 0) {
      setPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
    if (!isDesktop) {
      setMobileModalOpen(true);
    }
  }, [initialItemParam, filtered, isDesktop]);
  const activeFilterCount = (typeFilter !== 'All' ? 1 : 0) + (rarityFilter !== 'All' ? 1 : 0);

  const renderItemDetailContent = () => {
    if (!activeItem) return null;
    return (
      <>
        <div className="flex items-start gap-3.5 border-b border-zinc-800 pb-4">
          <AssetImage
            src={activeItem.iconUrl}
            alt={activeItem.name}
            fallbackText={activeItem.name}
            width={68}
            height={68}
            className="h-17 w-17 shrink-0 rounded-md border border-zinc-800 bg-zinc-950 p-1 object-contain"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={Type.sectionHeading}>{activeItem.name}</h2>
              {activeItem.isBeta ? (
                <span className="rounded border border-cyan-500/50 bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  BETA
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RarityBadge rarity={activeItem.rarity} size={12} />
              <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-300">
                {activeItem.typeName}
              </span>
            </div>
          </div>
        </div>

        {activeItem.description ? (
          <div className="space-y-1">
            <span className={Type.label}>Usage / Effect</span>
            <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-300">
              {activeItem.description}
            </p>
          </div>
        ) : null}

        {activeItem.bgDescription ? (
          <div className="space-y-1 border-t border-zinc-800 pt-3">
            <span className={Type.label}>Lore</span>
            <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-400">
              {activeItem.bgDescription}
            </p>
          </div>
        ) : null}

        {activeItem.access && activeItem.access.length > 0 ? (
          <div className="space-y-1.5 border-t border-zinc-800 pt-3">
            <span className={Type.label}>Obtained From</span>
            <ul className="space-y-1 text-xs text-zinc-300">
              {activeItem.access.map((source) => (
                <li key={source} className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1">
                  {source}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-3 sm:p-4">
        <div className="flex items-end gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor="items-search" className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id="items-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search all items…"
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
                setTypeFilter('All');
                setRarityFilter('All');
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
            <div className="w-full sm:w-64">
              <CustomSelect
                label="Category"
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val);
                  setPage(1);
                }}
                options={typeOptions}
              />
            </div>

            <div className="space-y-1.5">
              <span className={Type.label}>Rarity</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRarityFilter('All');
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    rarityFilter === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All
                </button>
                {([5, 4, 3, 2, 1] as const).map((r) => {
                  const tier = TIER_STYLES[rarityToTier(r)];
                  const active = rarityFilter === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setRarityFilter((prev) => (prev === r ? 'All' : r));
                        setPage(1);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md border px-2 py-1.5 transition-colors',
                        active
                          ? tier.filterActive
                          : cn('border-zinc-800 bg-[#09090b]', tier.filterHover)
                      )}
                    >
                      <RarityBadge rarity={r} size={10} />
                      {active ? <X size={11} className="shrink-0 opacity-80" /> : null}
                    </button>
                  );
                })}
              </div>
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
        itemLabel="items"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 sm:gap-2.5 md:grid-cols-6">
            {pageItems.map((item) => (
              <EntityBoxCard
                key={item.id}
                name={item.name}
                imageUrl={item.iconUrl}
                rarity={item.rarity}
                selected={activeItem?.id === item.id}
                onClick={() => {
                  setSelectedId(item.id);
                  if (!isDesktop) setMobileModalOpen(true);
                }}
                topLeft={
                  item.isBeta ? (
                    <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                      BETA
                    </span>
                  ) : null
                }
              />
            ))}
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4">
          {activeItem ? (
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto overscroll-contain rounded-lg border border-zinc-800 bg-[#111114] p-5">
              {renderItemDetailContent()}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-center">
              <p className={Type.bodyMuted}>No items match your filters.</p>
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
        itemLabel="items"
      />

      <MobileDetailModal
        open={mobileModalOpen && activeItem !== null}
        title={activeItem?.name ?? 'Item Details'}
        onClose={() => setMobileModalOpen(false)}
      >
        {renderItemDetailContent()}
      </MobileDetailModal>
    </div>
  );
}
