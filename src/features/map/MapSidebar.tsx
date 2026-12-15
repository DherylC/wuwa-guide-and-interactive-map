import { useMemo, useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  CheckSquare,
  Eye,
  EyeSlash,
  MagnifyingGlass,
  Path,
  Square,
  Trash,
  X,
} from '@phosphor-icons/react';
import { Collapsible } from '../../components/ui/Collapsible.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type {
  WorldMapCategory,
  WorldMapConfig,
  WorldMapMarker,
} from '../../types/game.ts';
import type { CustomRoute } from '../../types/user.ts';
import { CATEGORY_GROUPS } from './mapRegions.ts';

export type MapToolMode = 'browse' | 'draw-route';

interface MapSidebarProps {
  maps: WorldMapConfig[];
  activeMap: WorldMapConfig;
  onSelectMap: (mapId: string) => void;
  categories: WorldMapCategory[];
  markers: WorldMapMarker[];
  collectedIds: Set<string>;
  visibleCategoryIds: Set<string>;
  onToggleCategory: (categoryId: string) => void;
  onSetCategories: (next: Set<string>) => void;
  toolMode: MapToolMode;
  onChangeToolMode: (mode: MapToolMode) => void;
  draftPointCount: number;
  onFinishRoute: () => void;
  onCancelRoute: () => void;
  customRoutes: CustomRoute[];
  onToggleRouteVisibility: (route: CustomRoute) => void;
  onDeleteRoute: (id: string) => void;
  onCollapseDesktop?: () => void;
  onCloseMobile?: () => void;
  className?: string;
}

export function MapSidebar({
  maps,
  activeMap,
  onSelectMap,
  categories,
  markers,
  collectedIds,
  visibleCategoryIds,
  onToggleCategory,
  onSetCategories,
  toolMode,
  onChangeToolMode,
  draftPointCount,
  onFinishRoute,
  onCancelRoute,
  customRoutes,
  onToggleRouteVisibility,
  onDeleteRoute,
  onCollapseDesktop,
  onCloseMobile,
  className,
}: MapSidebarProps) {
  const [catSearch, setCatSearch] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(['Enemies', 'Local Materials', 'Treasures & Collectibles', 'General'])
  );

  // memo: expensive over full catalog
  const collectedByCat = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of markers) {
      if (collectedIds.has(m.id)) {
        counts.set(m.categoryId, (counts.get(m.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [markers, collectedIds]);

  // memo: expensive over full catalog
  const groupedSections = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    const map = new Map<string, WorldMapCategory[]>();
    for (const grp of CATEGORY_GROUPS) map.set(grp, []);

    for (const c of categories) {
      if (q && !c.title.toLowerCase().includes(q)) continue;
      const bucket = map.get(c.group) ?? map.get('General') ?? [];
      bucket.push(c);
      if (!map.has(c.group)) map.set('General', bucket);
    }

    return Array.from(map.entries())
      .filter(([, list]) => list.length > 0)
      .map(([group, list]) => {
        const total = list.reduce((sum, c) => sum + c.count, 0);
        const collected = list.reduce((sum, c) => sum + (collectedByCat.get(c.id) ?? 0), 0);
        const activeCount = list.filter((c) => visibleCategoryIds.has(c.id)).length;
        return { group, list, total, collected, activeCount };
      });
  }, [categories, catSearch, collectedByCat, visibleCategoryIds]);

  const totalCollected = markers.filter((m) => collectedIds.has(m.id)).length;

  const toggleSectionOpen = (grp: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(grp)) next.delete(grp);
      else next.add(grp);
      return next;
    });
  };

  return (
    <aside className={cn('flex w-full flex-col gap-3 bg-[#111114] p-3 sm:gap-5 sm:p-5', className)}>
      <div className="space-y-2 border-b border-zinc-800 pb-3 sm:space-y-3 sm:pb-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className={Type.sectionHeading}>Solaris-3 Map</h1>

          <div className="flex items-center gap-2">
            <span className={cn(Type.monoSmall, 'text-amber-300 tabular-nums')}>
              {totalCollected} / {markers.length}
            </span>

            {onCollapseDesktop ? (
              <button
                type="button"
                onClick={onCollapseDesktop}
                aria-label="Hide map sidebar"
                title="Hide sidebar (fullscreen map)"
                className="hidden h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 lg:inline-flex"
              >
                <CaretLeft size={15} weight="bold" />
              </button>
            ) : null}

            {onCloseMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close map settings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 lg:hidden"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>
        </div>

        <CustomSelect
          label="Region / Layer Map"
          value={activeMap.id}
          onChange={onSelectMap}
          options={maps.map((m) => ({
            value: m.id,
            label: m.name,
            hint: m.markerCount > 0 ? String(m.markerCount) : undefined,
          }))}
        />
      </div>

      <div className="space-y-2 border-b border-zinc-800 pb-3 sm:space-y-3 sm:pb-4">
        <div className="flex items-center justify-between">
          <span className={Type.label}>Categorized Pins</span>
          <button
            type="button"
            onClick={() => onSetCategories(new Set())}
            className="text-[11px] text-zinc-400 hover:text-zinc-200"
          >
            Clear All
          </button>
        </div>

        <div className="space-y-1 sm:space-y-1.5">
          <label htmlFor="map-marker-search" className={Type.label}>
            Search
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-zinc-500"
            />
            <input
              id="map-marker-search"
              type="text"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Filter marker types…"
              className="h-9 w-full rounded border border-zinc-800 bg-[#09090b] pr-3 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-[42vh] space-y-2.5 overflow-y-auto overscroll-contain pr-0.5 lg:max-h-[26rem]">
          {groupedSections.map((section) => {
            const isSearching = catSearch.trim().length > 0;
            const isCollapsed = !isSearching && collapsedGroups.has(section.group);
            const allInGroupShown = section.activeCount === section.list.length;

            return (
              <div
                key={section.group}
                className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]"
              >
                <div className="flex items-center justify-between gap-2 bg-[#141418] px-3 py-2.5">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleSectionOpen(section.group)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium text-zinc-100 hover:text-amber-200"
                  >
                    <CaretRight
                      size={13}
                      className={cn(
                        'shrink-0 transition-transform duration-150 ease-out motion-reduce:transition-none',
                        !isCollapsed ? 'rotate-90 text-zinc-400' : 'text-zinc-500'
                      )}
                    />
                    <span className="break-words">{section.group}</span>
                    <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                      ({section.list.length})
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
                      {section.collected}/{section.total}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = new Set(visibleCategoryIds);
                        if (allInGroupShown) {
                          for (const c of section.list) next.delete(c.id);
                        } else {
                          for (const c of section.list) next.add(c.id);
                        }
                        onSetCategories(next);
                      }}
                      className={cn(
                        'rounded border px-2 py-0.5 text-[10px] transition-colors',
                        allInGroupShown
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                      )}
                    >
                      {allInGroupShown ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <Collapsible open={!isCollapsed}>
                  <div className="space-y-1 p-2.5">
                    {section.list.map((cat) => {
                      const visible = visibleCategoryIds.has(cat.id);
                      const done = collectedByCat.get(cat.id) ?? 0;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => onToggleCategory(cat.id)}
                          className={cn(
                            'flex w-full items-center justify-between gap-2.5 rounded px-2.5 py-2 text-left text-xs transition-colors',
                            visible
                              ? 'bg-zinc-900 text-zinc-100 hover:bg-zinc-800'
                              : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200'
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {visible ? (
                              <CheckSquare size={14} className="shrink-0 text-amber-400" />
                            ) : (
                              <Square size={14} className="shrink-0 text-zinc-600" />
                            )}
                            <img
                              src={cat.iconUrl}
                              alt=""
                              width={18}
                              height={18}
                              loading="lazy"
                              draggable={false}
                              onContextMenu={(e) => e.preventDefault()}
                              className="pointer-events-none h-4.5 w-4.5 shrink-0 object-contain"
                            />
                            <span className="break-words">{cat.title}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-400 tabular-nums">
                            {done}/{cat.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Collapsible>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={Type.label}>Route Mode</span>
          <span className={Type.monoSmall}>{customRoutes.length} Saved</span>
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeToolMode(toolMode === 'draw-route' ? 'browse' : 'draw-route')
          }
          className={cn(
            'inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors',
            toolMode === 'draw-route'
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
              : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700 hover:text-zinc-100'
          )}
        >
          <Path size={15} />
          <span>{toolMode === 'draw-route' ? 'Route Mode Active' : 'Enable Route Mode'}</span>
        </button>

        <Collapsible open={toolMode === 'draw-route'}>
          <div className="space-y-2.5 rounded-md border border-emerald-500/35 bg-emerald-950/20 p-3 text-xs">
            <p className="text-emerald-200">
              Tap map waypoints to plot a route ({draftPointCount} placed).
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={draftPointCount < 2}
                onClick={onFinishRoute}
                className="rounded bg-emerald-400 px-3 py-1.5 font-medium text-zinc-950 disabled:opacity-40"
              >
                Save Route
              </button>
              <button
                type="button"
                onClick={onCancelRoute}
                className="rounded border border-zinc-700 px-3 py-1.5 text-zinc-300 hover:border-zinc-500"
              >
                Cancel
              </button>
              {onCloseMobile ? (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="ml-auto rounded border border-emerald-500/40 px-2.5 py-1.5 text-emerald-200 lg:hidden"
                >
                  Place on Map
                </button>
              ) : null}
            </div>
          </div>
        </Collapsible>

        {customRoutes.length > 0 ? (
          <div className="space-y-1.5">
            {customRoutes.map((route) => (
              <div
                key={route.id}
                className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs"
              >
                <span className="min-w-0 flex-1 break-words text-zinc-200">
                  {route.name}{' '}
                  <span className="font-mono text-[11px] text-zinc-500">
                    ({route.points.length} pts)
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Toggle ${route.name}`}
                    onClick={() => onToggleRouteVisibility(route)}
                    className="rounded p-1.5 text-zinc-400 hover:text-zinc-100"
                  >
                    {route.visible ? <Eye size={14} /> : <EyeSlash size={14} />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${route.name}`}
                    onClick={() => onDeleteRoute(route.id)}
                    className="rounded p-1.5 text-zinc-400 hover:text-rose-300"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
