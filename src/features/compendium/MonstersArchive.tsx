import { useMemo, useState } from 'react';
import { Funnel, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { MobileDetailModal } from '../../components/ui/MobileDetailModal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { StatRowsGrid } from '../../components/ui/StatRowsGrid.tsx';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import {
  TIER_STYLES,
  attributeFilterActiveClass,
  monsterClassToTier,
} from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Monster, MonsterLevelStats } from '../../types/game.ts';

interface MonstersArchiveProps {
  monsters: Monster[];
}

const MONSTER_LEVEL_STOPS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
const PAGE_SIZE = 100;

function getMonsterStatsAtLevel(
  monster: Monster,
  level: number
): MonsterLevelStats | undefined {
  const tuple = monster.levelCurve?.[level - 1];
  if (tuple) {
    return {
      level,
      hp: tuple[0],
      atk: tuple[1],
      def: tuple[2],
      hardness: tuple[3],
      rage: tuple[4],
    };
  }
  return (
    monster.levelStats?.find((s) => s.level === level) ??
    monster.levelStats?.[monster.levelStats.length - 1]
  );
}

function buildAttributeOptions(monsters: Monster[]): Array<[string, string | undefined]> {
  const map = new Map<string, string | undefined>();
  for (const m of monsters) {
    if (!map.has(m.elementName)) map.set(m.elementName, m.elementIconUrl);
  }
  return Array.from(map.entries());
}

export function MonstersArchive({ monsters }: MonstersArchiveProps) {
  const isDesktop = useIsDesktop();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [attributeFilter, setAttributeFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [monsterLevel, setMonsterLevel] = useState<number>(90);
  const [page, setPage] = useState<number>(1);

  const classOptions = ['All', ...Array.from(new Set(monsters.map((m) => m.rarityLabel)))];

  const attributeOptions = buildAttributeOptions(monsters);

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsters
      .filter((m) => {
        if (q && !m.name.toLowerCase().includes(q)) return false;
        if (classFilter !== 'All' && m.rarityLabel !== classFilter) return false;
        if (attributeFilter !== 'All' && m.elementName !== attributeFilter) return false;
        return true;
      })
      .sort((a, b) => b.rarityId - a.rarityId || a.name.localeCompare(b.name));
  }, [monsters, search, classFilter, attributeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeMonster =
    filtered.find((m) => m.id === selectedId) ?? pageItems[0] ?? filtered[0] ?? null;

  const statsAtLevel = activeMonster
    ? getMonsterStatsAtLevel(activeMonster, monsterLevel)
    : undefined;

  const activeFilterCount = (classFilter !== 'All' ? 1 : 0) + (attributeFilter !== 'All' ? 1 : 0);

  const renderMonsterDetailContent = () => {
    if (!activeMonster) return null;
    return (
      <>
        <div className="flex items-start gap-4 border-b border-zinc-800 pb-4">
          <AssetImage
            src={activeMonster.iconUrl}
            alt={activeMonster.name}
            fallbackText={activeMonster.name}
            width={68}
            height={68}
            className="h-17 w-17 shrink-0 rounded-md border border-zinc-800 bg-zinc-950"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={Type.sectionHeading}>{activeMonster.name}</h2>
              {activeMonster.isBeta ? (
                <span className="rounded border border-cyan-500/50 bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  BETA
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-200">
                {activeMonster.elementIconUrl ? (
                  <img
                    src={activeMonster.elementIconUrl}
                    alt=""
                    width={14}
                    height={14}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="pointer-events-none h-3.5 w-3.5 object-contain"
                  />
                ) : null}
                <span>{activeMonster.elementName}</span>
              </span>
              <span
                className={cn(
                  'rounded border px-2 py-0.5 text-xs font-medium',
                  TIER_STYLES[monsterClassToTier(activeMonster.rarityLabel, activeMonster.rarityId)].filterActive
                )}
              >
                {activeMonster.rarityLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-b border-zinc-800 pb-4">
          <CustomSlider
            label="Enemy Level"
            value={monsterLevel}
            min={1}
            max={120}
            step={1}
            quickStops={MONSTER_LEVEL_STOPS}
            formatValue={(v) => `Lv. ${v}`}
            onChange={setMonsterLevel}
          />

          {statsAtLevel ? (
            <StatRowsGrid
              rows={[
                { statName: 'HP', value: statsAtLevel.hp.toLocaleString() },
                { statName: 'ATK', value: statsAtLevel.atk.toLocaleString() },
                { statName: 'DEF', value: statsAtLevel.def.toLocaleString() },
                ...(statsAtLevel.hardness > 0
                  ? [{ statName: 'Vibration', value: statsAtLevel.hardness.toLocaleString() }]
                  : []),
                ...(statsAtLevel.rage > 0
                  ? [{ statName: 'Rage', value: statsAtLevel.rage.toLocaleString() }]
                  : []),
              ]}
            />
          ) : null}
        </div>

        {activeMonster.resistances && activeMonster.resistances.length > 0 ? (
          <div className="space-y-2 border-b border-zinc-800 pb-4">
            <span className={Type.label}>Attribute Resistances</span>
            <div className="grid grid-cols-2 gap-1.5">
              {activeMonster.resistances.map((res) => (
                <div
                  key={res.name}
                  className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-1.5 break-words text-zinc-300">
                    {res.iconUrl ? (
                      <img
                        src={res.iconUrl}
                        alt=""
                        width={14}
                        height={14}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
                      />
                    ) : null}
                    <span className="break-words">{res.name}</span>
                  </span>
                  <span
                    className={cn(
                      'font-mono tabular-nums',
                      res.valuePercent >= 40 ? 'text-rose-300' : 'text-zinc-200'
                    )}
                  >
                    {res.valuePercent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {activeMonster.description ? (
          <div className="space-y-1.5">
            <span className={Type.label}>Codex Entry</span>
            <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-400">
              {activeMonster.description}
            </p>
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
            <label htmlFor="monsters-search" className={Type.label}>
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
              />
              <input
                id="monsters-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Tacet Discord / Boss…"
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
                setClassFilter('All');
                setAttributeFilter('All');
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
            <div className="space-y-1.5 lg:col-span-5">
              <span className={Type.label}>Class</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {classOptions.map((cls) => {
                  if (cls === 'All') {
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => {
                          setClassFilter(cls);
                          setPage(1);
                        }}
                        className={cn(
                          'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                          classFilter === 'All'
                            ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                            : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                        )}
                      >
                        All
                      </button>
                    );
                  }
                  const tier = TIER_STYLES[monsterClassToTier(cls)];
                  const active = classFilter === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setClassFilter((prev) => (prev === cls ? 'All' : cls));
                        setPage(1);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? tier.filterActive
                          : cn('border-zinc-800 bg-[#09090b] text-zinc-300', tier.filterHover)
                      )}
                    >
                      <span>{cls}</span>
                      {active ? <X size={11} className="shrink-0 opacity-80" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 lg:col-span-7">
              <span className={Type.label}>Attribute</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAttributeFilter('All');
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    attributeFilter === 'All'
                      ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  All
                </button>
                {attributeOptions.map(([name, icon]) => {
                  const active = attributeFilter === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setAttributeFilter((prev) => (prev === name ? 'All' : name));
                        setPage(1);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? attributeFilterActiveClass(name)
                          : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                      )}
                    >
                      {icon ? (
                        <img src={icon} alt="" width={14} height={14} draggable={false} onContextMenu={(e) => e.preventDefault()} className="pointer-events-none h-3.5 w-3.5 object-contain" />
                      ) : null}
                      <span>{name}</span>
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
        itemLabel="enemies"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 md:grid-cols-5">
            {pageItems.map((monster) => (
              <EntityBoxCard
                key={monster.id}
                name={monster.name}
                imageUrl={monster.iconUrl}
                tier={monsterClassToTier(monster.rarityLabel, monster.rarityId)}
                selected={activeMonster?.id === monster.id}
                onClick={() => {
                  setSelectedId(monster.id);
                  if (!isDesktop) setMobileModalOpen(true);
                }}
                topLeft={
                  monster.isBeta ? (
                    <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                      BETA
                    </span>
                  ) : null
                }
                topRight={
                  monster.elementIconUrl ? (
                    <img
                      src={monster.elementIconUrl}
                      alt={monster.elementName}
                      width={20}
                      height={20}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="h-5 w-5 rounded-full bg-[#09090b]/85 p-0.5 object-contain"
                    />
                  ) : null
                }
              />
            ))}
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5">
          {activeMonster ? (
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto overscroll-contain rounded-lg border border-zinc-800 bg-[#111114] p-5">
              {renderMonsterDetailContent()}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-center">
              <p className={Type.bodyMuted}>No Monsters match your filters.</p>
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
        itemLabel="enemies"
      />

      <MobileDetailModal
        open={mobileModalOpen && activeMonster !== null}
        title={activeMonster?.name ?? 'Enemy Details'}
        onClose={() => setMobileModalOpen(false)}
      >
        {renderMonsterDetailContent()}
      </MobileDetailModal>
    </div>
  );
}
