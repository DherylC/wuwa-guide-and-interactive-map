import { useEffect, useId, useMemo, useState } from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { CustomSelect, type SelectOption } from '../../components/ui/CustomSelect.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConveneBannerCategory, ConveneBannerRecord } from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import { getEntityMeta } from './conveneHelpers.ts';
import { useModalLayer } from './useModalLayer.ts';

interface HistoricalBannerModalProps {
  open: boolean;
  initialCategory?: CategoryFilter;
  banners: ConveneBannerRecord[];
  activeBannerId: string;
  onSelectBanner: (banner: ConveneBannerRecord) => void;
  onClose: () => void;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
}

export type BannerCategoryFilter =
  | 'all'
  | 'featured-resonator'
  | 'featured-weapon'
  | 'anniversary'
  | 'standard';

type CategoryFilter = BannerCategoryFilter;

const CATEGORY_TABS: Array<{ value: CategoryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'featured-resonator', label: 'Resonator' },
  { value: 'featured-weapon', label: 'Weapon' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'standard', label: 'Standard' },
];

function matchesCategory(
  category: ConveneBannerCategory,
  filter: CategoryFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'anniversary') {
    return category === 'anniversary-resonator' || category === 'anniversary-weapon';
  }
  if (filter === 'standard') {
    return category === 'standard-resonator' || category === 'standard-weapon';
  }
  return category === filter;
}

export function HistoricalBannerModal({
  open,
  initialCategory = 'all',
  banners,
  activeBannerId,
  onSelectBanner,
  onClose,
  resonatorById,
  weaponById,
  icons,
}: HistoricalBannerModalProps) {
  const { zIndex, handleClose } = useModalLayer(open, 'historical-banners', onClose);
  const searchInputId = useId();
  const [search, setSearch] = useState('');
  const [versionFilter, setVersionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(initialCategory);

  useEffect(() => {
    if (open) {
      setCategoryFilter(initialCategory);
    }
  }, [open, initialCategory]);

  const hasFilters =
    search !== '' || versionFilter !== 'all' || categoryFilter !== 'all';

  const orderedBanners = useMemo(
    () => [...banners].sort((a, b) => b.sortOrder - a.sortOrder),
    [banners]
  );

  const versionOptions: SelectOption[] = useMemo(() => {
    const seen = new Set<string>();
    const opts: SelectOption[] = [{ value: 'all', label: 'All Versions' }];
    for (const b of orderedBanners) {
      if (!seen.has(b.version)) {
        seen.add(b.version);
        opts.push({
          value: b.version,
          label:
            b.version === 'Permanent' || b.version === 'Beta'
              ? b.version
              : `Version ${b.version}`,
        });
      }
    }
    return opts;
  }, [orderedBanners]);

  const filteredBanners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedBanners.filter((b) => {
      if (versionFilter !== 'all' && b.version !== versionFilter) return false;
      if (!matchesCategory(b.category, categoryFilter)) return false;
      if (!q) return true;

      if (
        b.title.toLowerCase().includes(q) ||
        b.version.toLowerCase().includes(q)
      ) {
        return true;
      }

      const fiveNames = b.featuredFiveStarIds.map((id) =>
        b.featuredFiveStarKind === 'resonator'
          ? resonatorById.get(id)?.name ?? ''
          : weaponById.get(id)?.name ?? ''
      );
      const fourNames = b.featuredFourStarIds.map((id) =>
        b.featuredFourStarKind === 'resonator'
          ? resonatorById.get(id)?.name ?? ''
          : weaponById.get(id)?.name ?? ''
      );
      return [...fiveNames, ...fourNames].some((name) =>
        name.toLowerCase().includes(q)
      );
    });
  }, [orderedBanners, search, versionFilter, categoryFilter, resonatorById, weaponById]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Historical Banner Archive"
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <h2 className={Type.sectionHeading}>Historical Banners (1.0 – Latest)</h2>
          <button
            type="button"
            aria-label="Close banner archive"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={17} />
          </button>
        </div>

        <div className="space-y-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-end gap-2 sm:col-span-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <label htmlFor={searchInputId} className={Type.label}>
                  Search
                </label>
                <div className="relative">
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    id={searchInputId}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Banner title, Resonator, Weapon, or Version..."
                    className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-hidden"
                  />
                </div>
              </div>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setVersionFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                >
                  <X size={13} />
                  <span>Clear</span>
                </button>
              ) : null}
            </div>

            <CustomSelect
              label="Version"
              value={versionFilter}
              options={versionOptions}
              onChange={setVersionFilter}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl<CategoryFilter>
              ariaLabel="Banner category filter"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={CATEGORY_TABS}
            />
            <span className={Type.monoSmall}>
              {filteredBanners.length} banner{filteredBanners.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredBanners.length === 0 ? (
            <div className="rounded-md border border-zinc-800 bg-[#09090b] px-4 py-8 text-center text-sm text-zinc-400">
              No banners match your filter.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredBanners.map((banner) => {
                const isActive = banner.id === activeBannerId;
                const firstFive = banner.featuredFiveStarIds[0];
                const meta = firstFive
                  ? getEntityMeta(
                      banner.featuredFiveStarKind,
                      firstFive,
                      resonatorById,
                      weaponById,
                      icons
                    )
                  : null;

                return (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => {
                      onSelectBanner(banner);
                      handleClose();
                    }}
                    className={cn(
                      'flex flex-col overflow-hidden rounded-md border bg-[#09090b] text-left transition-colors',
                      isActive
                        ? 'border-amber-400 ring-1 ring-amber-400/40'
                        : 'border-zinc-800 hover:border-zinc-600'
                    )}
                  >
                    <div className="flex items-center gap-3 p-3">
                      <div className="h-14 w-24 shrink-0 overflow-hidden rounded border border-zinc-800 bg-[#111114]">
                        {banner.bannerImageUrl ? (
                          <AssetImage
                            src={banner.bannerImageUrl}
                            alt={banner.title}
                            fallbackText={banner.title}
                            fit="cover"
                            className="h-full w-full object-cover"
                          />
                        ) : meta ? (
                          <AssetImage
                            src={meta.splashUrl || meta.iconUrl}
                            alt={meta.name}
                            fallbackText={meta.name}
                            fit="contain"
                            className="h-full w-full object-contain"
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded border border-zinc-800 bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                            {banner.version === 'Permanent' || banner.version === 'Beta'
                              ? banner.version
                              : `v${banner.version} P${banner.phase}`}
                          </span>
                          {banner.isMultiChoice ? (
                            <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                              {banner.featuredFiveStarIds.length}× Choice
                            </span>
                          ) : null}
                          {banner.isBeta ? (
                            <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                              BETA
                            </span>
                          ) : null}
                        </div>

                        <p className="mt-1 truncate text-sm font-medium text-zinc-100">
                          {banner.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {banner.featuredFiveStarIds
                            .map((id) =>
                              banner.featuredFiveStarKind === 'resonator'
                                ? resonatorById.get(id)?.name ?? id
                                : weaponById.get(id)?.name ?? id
                            )
                            .join(', ')}
                        </p>
                        {banner.startDate &&
                        banner.version !== 'Permanent' &&
                        banner.version !== 'Beta' ? (
                          <p className="mt-0.5 font-mono text-[10px] text-zinc-500 tabular-nums">
                            {banner.startDate} → {banner.endDate}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
