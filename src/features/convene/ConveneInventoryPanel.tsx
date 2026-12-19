import { useId, useMemo, useState } from 'react';
import { MagnifyingGlass, Trash, X } from '@phosphor-icons/react';
import { CustomSelect, type SelectOption } from '../../components/ui/CustomSelect.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConveneInventoryItem } from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import type { ConveneEntitySeed } from './ConveneEntityModal.tsx';
import { EntityTypeCornerBadge } from './EntityTypeCornerBadge.tsx';
import { getEntityMeta } from './conveneHelpers.ts';

interface ConveneInventoryPanelProps {
  inventory: ConveneInventoryItem[];
  onResetInventory: () => Promise<void>;
  onInspectEntity: (seed: ConveneEntitySeed) => void;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
}

const PAGE_SIZE = 100;

const KIND_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All Items' },
  { value: 'resonator', label: 'Resonators' },
  { value: 'weapon', label: 'Weapons' },
];

const RARITY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All Rarities' },
  { value: '5', label: '5★ Only' },
  { value: '4', label: '4★ Only' },
  { value: '3', label: '3★ Only' },
];

function parseKindFilter(val: string): 'all' | 'resonator' | 'weapon' {
  if (val === 'resonator' || val === 'weapon') return val;
  return 'all';
}

function parseRarityFilter(val: string): 'all' | '5' | '4' | '3' {
  if (val === '5' || val === '4' || val === '3') return val;
  return 'all';
}

function formatInventoryRank(item: ConveneInventoryItem): string {
  if (item.itemKind === 'resonator') {
    const seq = item.count - 1;
    return seq <= 6 ? `S${seq}` : `S6 (+${seq - 6})`;
  }
  return item.count <= 5 ? `R${item.count}` : `R5 (×${item.count})`;
}

export function ConveneInventoryPanel({
  inventory,
  onResetInventory,
  onInspectEntity,
  resonatorById,
  weaponById,
  icons,
}: ConveneInventoryPanelProps) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'resonator' | 'weapon'>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | '5' | '4' | '3'>('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...inventory]
      .sort((a, b) => {
        if (b.rarity !== a.rarity) return b.rarity - a.rarity;
        if (a.itemKind !== b.itemKind) {
          return a.itemKind === 'resonator' ? -1 : 1;
        }
        return b.count - a.count;
      })
      .filter((item) => {
        if (kindFilter !== 'all' && item.itemKind !== kindFilter) return false;
        if (rarityFilter !== 'all' && String(item.rarity) !== rarityFilter) {
          return false;
        }
        if (!q) return true;
        const meta = getEntityMeta(
          item.itemKind,
          item.itemId,
          resonatorById,
          weaponById,
          icons
        );
        return (
          meta.name.toLowerCase().includes(q) ||
          meta.typeLabel.toLowerCase().includes(q)
        );
      });
  }, [inventory, search, kindFilter, rarityFilter, resonatorById, weaponById, icons]);

  const hasFilters =
    search !== '' || kindFilter !== 'all' || rarityFilter !== 'all';

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor={searchId} className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id={searchId}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Name, Attribute, or Weapon Type..."
                className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-hidden"
              />
            </div>
          </div>

          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setKindFilter('all');
                setRarityFilter('all');
                setPage(1);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-zinc-800/80 pt-3">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 md:max-w-lg">
            <CustomSelect
              label="Type"
              value={kindFilter}
              options={KIND_OPTIONS}
              onChange={(val) => {
                setKindFilter(parseKindFilter(val));
                setPage(1);
              }}
            />

            <CustomSelect
              label="Rarity"
              value={rarityFilter}
              options={RARITY_OPTIONS}
              onChange={(val) => {
                setRarityFilter(parseRarityFilter(val));
                setPage(1);
              }}
            />
          </div>

          {inventory.length > 0 ? (
            <button
              type="button"
              onClick={() => void onResetInventory()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-700 bg-[#09090b] px-3 text-xs font-medium text-zinc-300 hover:border-rose-500/60 hover:text-rose-200"
            >
              <Trash size={13} />
              <span>Reset Inventory</span>
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] px-4 py-8 text-center text-sm text-zinc-400">
          Simulated inventory is empty. Items pulled during this session accumulate here with Sequences (S0–S6) and Refinements (R1–R5).
        </div>
      ) : (
        <div className="space-y-3">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="items"
          />

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
            {pageItems.map((item) => {
              const meta = getEntityMeta(
                item.itemKind,
                item.itemId,
                resonatorById,
                weaponById,
                icons
              );
              const tier = TIER_STYLES[rarityToTier(item.rarity)];
              return (
                <EntityBoxCard
                  key={item.itemKey}
                  name={meta.name}
                  imageUrl={meta.iconUrl}
                  rarity={item.rarity}
                  onClick={() =>
                    onInspectEntity({ kind: item.itemKind, id: item.itemId })
                  }
                  topLeft={
                    <span
                      className={cn(
                        'rounded border bg-[#09090b]/90 px-1 py-0.5 font-mono text-[9px] font-semibold sm:px-1.5 sm:text-[10px]',
                        tier.filterActive
                      )}
                    >
                      {formatInventoryRank(item)}
                    </span>
                  }
                  topRight={<EntityTypeCornerBadge meta={meta} />}
                />
              );
            })}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="items"
          />
        </div>
      )}
    </div>
  );
}
