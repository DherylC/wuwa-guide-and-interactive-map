import { useEffect, useMemo, useState } from 'react';
import { Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { RarityBadge } from '../../components/ui/AttributeBadge.tsx';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { useResonatorsCatalog } from '../../hooks/useCatalogData.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { useIconCatalog } from '../../hooks/useIconCatalog.ts';
import {
  ALL_ATTRIBUTES,
  ALL_WEAPON_TYPES,
  ATTRIBUTE_META,
  TIER_STYLES,
  rarityToTier,
} from '../../lib/attributes.ts';
import { prefetchBundle, prefetchBundleOnIdle } from '../../lib/bundleCache.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Attribute, WeaponType } from '../../types/game.ts';

export function ResonatorsPage() {
  useDocumentMeta(
    'Resonators — WooWa',
    'Filter all Wuthering Waves Resonators by Attribute, Weapon Type, and Quality.'
  );

  const resonators = useResonatorsCatalog();
  const { showBeta } = useBetaMode();
  const icons = useIconCatalog();

  const [search, setSearch] = useState('');
  const [attributeFilter, setAttributeFilter] = useState<Attribute | 'All'>('All');
  const [weaponFilter, setWeaponFilter] = useState<WeaponType | 'All'>('All');
  const [rarityFilter, setRarityFilter] = useState<4 | 5 | 'All'>('All');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Warm dossier bundles in idle time so detail routes render without a fetch wait.
  useEffect(() => {
    const paths = (resonators ?? []).map((r) => `/data/v1/characters/${r.id}.json`);
    return prefetchBundleOnIdle(paths);
  }, [resonators]);

  // memo: expensive over full catalog
  const visibleResonators = useMemo(
    () => filterBetaVisible(resonators ?? [], showBeta),
    [resonators, showBeta]
  );

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleResonators
      .filter((r) => {
        if (q && !r.name.toLowerCase().includes(q) && !r.attribute.toLowerCase().includes(q)) {
          return false;
        }
        if (attributeFilter !== 'All' && r.attribute !== attributeFilter) return false;
        if (weaponFilter !== 'All' && r.weaponType !== weaponFilter) return false;
        if (rarityFilter !== 'All' && r.rarity !== rarityFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (b.rarity !== a.rarity) return b.rarity - a.rarity;
        return a.name.localeCompare(b.name);
      });
  }, [visibleResonators, search, attributeFilter, weaponFilter, rarityFilter]);

  const activeFilterCount =
    (attributeFilter !== 'All' ? 1 : 0) +
    (weaponFilter !== 'All' ? 1 : 0) +
    (rarityFilter !== 'All' ? 1 : 0);

  const hasFilters = search !== '' || activeFilterCount > 0;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-5 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3 sm:gap-3 sm:pb-4">
        <h1 className={Type.pageTitle}>Resonators</h1>
      </div>

      <div className="space-y-2.5 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-4 sm:p-4">
        <div className="flex items-end gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor="resonators-search" className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id="resonators-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Resonator by name…"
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

          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAttributeFilter('All');
                setWeaponFilter('All');
                setRarityFilter('All');
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        <Collapsible open={mobileFiltersOpen} alwaysOpenFromSm>
          <div className="grid grid-cols-1 gap-2 border-t border-zinc-800/80 pt-2 sm:gap-4 sm:pt-3 lg:grid-cols-12">
          <div className="space-y-1.5 lg:col-span-5">
            <span className={Type.label}>Attribute</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAttributeFilter('All')}
                className={cn(
                  'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  attributeFilter === 'All'
                    ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                )}
              >
                All
              </button>
              {ALL_ATTRIBUTES.map((attr) => {
                const active = attributeFilter === attr;
                const icon = icons?.attributes[attr];
                const meta = ATTRIBUTE_META[attr];
                return (
                  <button
                    key={attr}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAttributeFilter((prev) => (prev === attr ? 'All' : attr))}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? meta.filterActiveClass
                        : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                    )}
                  >
                    {icon ? (
                      <img src={icon} alt="" width={14} height={14} draggable={false} onContextMenu={(e) => e.preventDefault()} className="pointer-events-none h-3.5 w-3.5 object-contain" />
                    ) : null}
                    <span>{attr}</span>
                    {active ? <X size={11} className="shrink-0 opacity-80" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 lg:col-span-5">
            <span className={Type.label}>Weapon</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWeaponFilter('All')}
                className={cn(
                  'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  weaponFilter === 'All'
                    ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                )}
              >
                All
              </button>
              {ALL_WEAPON_TYPES.map((wpn) => {
                const active = weaponFilter === wpn;
                const icon = icons?.weaponTypes[wpn];
                return (
                  <button
                    key={wpn}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWeaponFilter((prev) => (prev === wpn ? 'All' : wpn))}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-zinc-300/70 bg-zinc-500/20 text-zinc-100'
                        : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                    )}
                  >
                    {icon ? (
                      <img src={icon} alt="" width={14} height={14} draggable={false} onContextMenu={(e) => e.preventDefault()} className="pointer-events-none h-3.5 w-3.5 object-contain brightness-125" />
                    ) : null}
                    <span>{wpn}</span>
                    {active ? <X size={11} className="shrink-0 opacity-80" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <span className={Type.label}>Quality</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRarityFilter('All')}
                className={cn(
                  'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  rarityFilter === 'All'
                    ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                )}
              >
                All
              </button>
              {([5, 4] as const).map((r) => {
                const tier = TIER_STYLES[rarityToTier(r)];
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={rarityFilter === r}
                    onClick={() => setRarityFilter((prev) => (prev === r ? 'All' : r))}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border px-2 py-1.5 transition-colors',
                      rarityFilter === r
                        ? tier.filterActive
                        : cn('border-zinc-800 bg-[#09090b]', tier.filterHover)
                    )}
                  >
                    <RarityBadge rarity={r} size={11} />
                    {rarityFilter === r ? <X size={11} className="shrink-0 opacity-80" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
          </div>
        </Collapsible>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-8 text-center">
          <p className={Type.bodyMuted}>No Resonators match the active filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
          {filtered.map((resonator) => {
            const elemIcon = resonator.elementIconUrl || icons?.attributes[resonator.attribute];
            const weaponIcon = resonator.weaponIconUrl || icons?.weaponTypes[resonator.weaponType];
            return (
              <EntityBoxCard
                key={resonator.id}
                name={resonator.name}
                imageUrl={resonator.iconUrl}
                rarity={resonator.rarity}
                to={`/resonators/${resonator.slug}`}
                onPrefetch={() =>
                  prefetchBundle(`/data/v1/characters/${resonator.id}.json`)
                }
                topLeft={
                  resonator.isBeta ? (
                    <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1 py-0.5 font-mono text-[8px] font-semibold text-cyan-300 sm:px-1.5 sm:text-[9px]">
                      BETA
                    </span>
                  ) : null
                }
                topRight={
                  <div className="flex items-center gap-0.5 rounded-full border border-zinc-800/90 bg-[#09090b]/85 px-1 py-0.5 sm:gap-1 sm:px-1.5">
                    {elemIcon ? (
                      <img
                        src={elemIcon}
                        alt={resonator.attribute}
                        width={22}
                        height={22}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="h-3.5 w-3.5 object-contain sm:h-5.5 sm:w-5.5"
                      />
                    ) : null}
                    {weaponIcon ? (
                      <img
                        src={weaponIcon}
                        alt={resonator.weaponType}
                        width={20}
                        height={20}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="h-3.5 w-3.5 object-contain brightness-125 sm:h-5 sm:w-5"
                      />
                    ) : null}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
