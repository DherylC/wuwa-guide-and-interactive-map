import { useMemo, useState } from 'react';
import { Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  RarityBadge,
  WeaponTypeBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { MaterialItemCard } from '../../components/ui/MaterialItemCard.tsx';
import { MobileDetailModal } from '../../components/ui/MobileDetailModal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { StatRowsGrid } from '../../components/ui/StatRowsGrid.tsx';
import { useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { ALL_WEAPON_TYPES, TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import {
  LEVEL_STOPS,
  computeLevelCosts,
  resolveWeaponStatsAtLevel,
} from '../../lib/levelExp.ts';
import { Type } from '../../styles/Type.ts';
import type { Rarity, Weapon, WeaponType } from '../../types/game.ts';

interface WeaponsArchiveProps {
  weapons: Weapon[];
}

const PAGE_SIZE = 100;

export function WeaponsArchive({ weapons }: WeaponsArchiveProps) {
  const icons = useIconCatalog();
  const isDesktop = useIsDesktop();
  const [search, setSearch] = useState('');
  const [weaponType, setWeaponType] = useState<WeaponType | 'All'>('All');
  const [rarity, setRarity] = useState<Rarity | 'All'>('All');
  const [level, setLevel] = useState<number>(90);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState<number>(1);

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return weapons
      .filter((w) => {
        if (q && !w.name.toLowerCase().includes(q) && !w.substatName.toLowerCase().includes(q)) {
          return false;
        }
        if (weaponType !== 'All' && w.weaponType !== weaponType) return false;
        if (rarity !== 'All' && w.rarity !== rarity) return false;
        return true;
      })
      .sort((a, b) => b.rarity - a.rarity || b.baseAtk - a.baseAtk || a.name.localeCompare(b.name));
  }, [weapons, search, weaponType, rarity]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeWeapon =
    filtered.find((w) => w.id === selectedId) ?? pageItems[0] ?? filtered[0] ?? null;

  const activeLevelStats = activeWeapon
    ? resolveWeaponStatsAtLevel(activeWeapon, level)
    : null;

  const levelCosts = activeWeapon
    ? computeLevelCosts('weapon', level, activeWeapon.rarity, activeWeapon.ascensions)
    : null;

  const activeFilterCount = (weaponType !== 'All' ? 1 : 0) + (rarity !== 'All' ? 1 : 0);

  const renderWeaponDetailContent = () => {
    if (!activeWeapon || !activeLevelStats || !levelCosts) return null;
    return (
      <>
        <div className="flex items-start gap-4 border-b border-zinc-800 pb-4">
          <AssetImage
            src={activeWeapon.iconUrl}
            alt={activeWeapon.name}
            fallbackText={activeWeapon.name}
            width={68}
            height={68}
            className="h-17 w-17 shrink-0 rounded-md border border-zinc-800 bg-zinc-950 p-1"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={Type.sectionHeading}>{activeWeapon.name}</h2>
              {activeWeapon.isBeta ? (
                <span className="rounded border border-cyan-500/50 bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  BETA
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RarityBadge rarity={activeWeapon.rarity} size={13} />
              <WeaponTypeBadge
                weaponType={activeWeapon.weaponType}
                iconUrl={activeWeapon.weaponIconUrl}
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 border-b border-zinc-800 pb-4">
          <CustomSlider
            label="Weapon Level"
            value={level}
            min={1}
            max={90}
            step={1}
            quickStops={LEVEL_STOPS}
            formatValue={(v) => `Lv. ${v}`}
            onChange={setLevel}
          />

          <StatRowsGrid
            rows={[
              { statName: 'ATK', value: String(activeLevelStats.baseAtk) },
              {
                statName: activeWeapon.substatName,
                value: activeLevelStats.substatValue,
                iconUrl: activeWeapon.substatIconUrl,
              },
            ]}
          />
        </div>

        <div className="space-y-1.5 border-b border-zinc-800 pb-4">
          <h3 className={Type.cardTitle}>{activeWeapon.passiveName}</h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            <FormattedGameText text={activeWeapon.passiveDescription} />
          </p>
        </div>

        {level > 1 ? (
          <div
            className={cn(
              'space-y-2.5',
              activeWeapon.description ? 'border-b border-zinc-800 pb-4' : ''
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={Type.label}>Materials (Lv. 1 → Lv. {level})</span>
              <span className={Type.monoSmall}>
                {levelCosts.totalExp.toLocaleString()} EXP ·{' '}
                {levelCosts.totalShellCredits.toLocaleString()} SC
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {levelCosts.premiumUnitCount > 0 ? (
                <MaterialItemCard
                  name="Premium Energy Core"
                  iconUrl={icons?.energyCoreIcon}
                  rarity={4}
                  count={levelCosts.premiumUnitCount}
                />
              ) : null}
              {levelCosts.totalShellCredits > 0 ? (
                <MaterialItemCard
                  itemId="2"
                  name="Shell Credit"
                  iconUrl={icons?.shellCreditIcon}
                  rarity={3}
                  count={levelCosts.totalShellCredits}
                />
              ) : null}
              {levelCosts.materials.map((mat) => (
                <MaterialItemCard
                  key={mat.itemId}
                  itemId={mat.itemId}
                  name={mat.name}
                  iconUrl={mat.iconUrl}
                  rarity={mat.rarity}
                  count={mat.count}
                />
              ))}
            </div>
          </div>
        ) : null}

        {activeWeapon.description ? (
          <p className={cn(Type.bodyMuted, 'break-words')}>{activeWeapon.description}</p>
        ) : null}
      </>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-3 sm:p-4">
        <div className="flex items-end gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor="weapons-search" className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id="weapons-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search weapon or substat…"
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
                setWeaponType('All');
                setRarity('All');
                setPage(1);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          ) : null}
        </div>

        <Collapsible open={mobileFiltersOpen} alwaysOpenFromSm>
          <div className="grid grid-cols-1 gap-3 border-t border-zinc-800/80 pt-2 sm:gap-4 sm:pt-3 lg:grid-cols-12">
            <div className="space-y-1.5 lg:col-span-7">
              <span className={Type.label}>Weapon Type</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setWeaponType('All');
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    weaponType === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All
                </button>
                {ALL_WEAPON_TYPES.map((t) => {
                  const icon = icons?.weaponTypes[t];
                  const active = weaponType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setWeaponType((prev) => (prev === t ? 'All' : t));
                        setPage(1);
                      }}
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
                      <span>{t}</span>
                      {active ? <X size={11} className="shrink-0 opacity-80" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 lg:col-span-5">
              <span className={Type.label}>Rarity</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRarity('All');
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    rarity === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All
                </button>
                {([5, 4, 3, 2, 1] as const).map((r) => {
                  const tier = TIER_STYLES[rarityToTier(r)];
                  const active = rarity === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setRarity((prev) => (prev === r ? 'All' : r));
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
        itemLabel="weapons"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 md:grid-cols-5">
            {pageItems.map((weapon) => {
              const wIcon = weapon.weaponIconUrl || icons?.weaponTypes[weapon.weaponType];
              return (
                <EntityBoxCard
                  key={weapon.id}
                  name={weapon.name}
                  imageUrl={weapon.iconUrl}
                  rarity={weapon.rarity}
                  selected={activeWeapon?.id === weapon.id}
                  onClick={() => {
                    setSelectedId(weapon.id);
                    if (!isDesktop) setMobileModalOpen(true);
                  }}
                  topLeft={
                    weapon.isBeta ? (
                      <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                        BETA
                      </span>
                    ) : null
                  }
                  topRight={
                    wIcon ? (
                      <img
                        src={wIcon}
                        alt={weapon.weaponType}
                        width={18}
                        height={18}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="h-4.5 w-4.5 rounded-full bg-[#09090b]/80 p-0.5 object-contain brightness-125"
                      />
                    ) : null
                  }
                />
              );
            })}
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5">
          {activeWeapon && activeLevelStats && levelCosts ? (
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto overscroll-contain rounded-lg border border-zinc-800 bg-[#111114] p-5">
              {renderWeaponDetailContent()}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-center">
              <p className={Type.bodyMuted}>No weapons match your filters.</p>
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
        itemLabel="weapons"
      />

      <MobileDetailModal
        open={mobileModalOpen && activeWeapon !== null}
        title={activeWeapon?.name ?? 'Weapon Details'}
        onClose={() => setMobileModalOpen(false)}
      >
        {renderWeaponDetailContent()}
      </MobileDetailModal>
    </div>
  );
}
