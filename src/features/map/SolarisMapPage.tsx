import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CaretRight,
  CaretUp,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { db } from '../../db/schema.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { cn } from '../../lib/cn.ts';
import {
  dismissModalLayer,
  pushModalLayer,
} from '../../lib/modalStack.ts';
import {
  sanitizeHexColor,
  sanitizeImageUrl,
  sanitizeLocalDataPath,
  sanitizeTileUrlTemplate,
} from '../../lib/sanitizeUrl.ts';
import { Type } from '../../styles/Type.ts';
import type {
  WorldMapBundle,
  WorldMapConfig,
  WorldMapMarker,
} from '../../types/game.ts';
import type { CustomRoute } from '../../types/user.ts';
import {
  DEFAULT_WORLD_MAP,
  TRANSPARENT_1PX_PNG,
  pickDefaultVisibleCategories,
} from './mapRegions.ts';
import { MapSidebar, type MapToolMode } from './MapSidebar.tsx';

const MOBILE_SETTINGS_LAYER_ID = 'mobile-map-settings';

function createRealMarkerIcon(iconUrl: string, collected: boolean): L.Icon {
  const safeIcon = sanitizeImageUrl(iconUrl) || TRANSPARENT_1PX_PNG;
  return L.icon({
    iconUrl: safeIcon,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    className: collected
      ? 'wuwa-real-marker wuwa-real-marker-collected'
      : 'wuwa-real-marker',
  });
}

export function SolarisMapPage() {
  useDocumentMeta(
    'Interactive Solaris-3 World Maps — WooWa',
    'Explore Huanglong, Black Shores, Rinascita, Septimont, Lahai-Roi, Roya Frostlands, Mengzhou, and New Federation with official map icons, pin tracking, and route plotting.'
  );

  const isDesktop = useIsDesktop();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const worldMaps = useLiveQuery(() => db.worldMaps.toArray(), []) ?? [];
  const collectedRecords = useLiveQuery(() => db.collectedPins.toArray(), []) ?? [];
  const allCustomRoutes = useLiveQuery(() => db.customRoutes.toArray(), []) ?? [];

  const mapsList: WorldMapConfig[] =
    worldMaps.length > 0 ? worldMaps : [DEFAULT_WORLD_MAP];

  const [selectedMapId, setSelectedMapId] = useState<string>('huanglong');
  const activeMap =
    mapsList.find((m) => m.id === selectedMapId) ?? mapsList[0] ?? DEFAULT_WORLD_MAP;

  const [bundleCache, setBundleCache] = useState<Record<string, WorldMapBundle>>({});
  const [visibleCategoryIds, setVisibleCategoryIds] = useState<Set<string>>(() => new Set());
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: activeMap.center[0],
    lng: activeMap.center[1],
  });
  const [toolMode, setToolMode] = useState<MapToolMode>('browse');
  const [draftPoints, setDraftPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  const toolModeRef = useRef<MapToolMode>(toolMode);
  toolModeRef.current = toolMode;

  const collectedIds = useMemo(
    () => new Set(collectedRecords.map((r) => r.pinId)),
    [collectedRecords]
  );

  const activeBundle = bundleCache[activeMap.id];
  const categories = activeBundle?.categories ?? [];
  const markers = activeBundle?.markers ?? [];

  const customRoutes = useMemo(
    () =>
      allCustomRoutes.filter(
        (r) =>
          (r.region as string) === activeMap.id ||
          (r.region === 'Huanglong' && activeMap.id === 'huanglong')
      ),
    [allCustomRoutes, activeMap.id]
  );

  const closeMobileSettings = () => {
    setMobileSettingsOpen(false);
    dismissModalLayer(MOBILE_SETTINGS_LAYER_ID);
  };

  // Participate in global LIFO Back / Escape modal stack while mobile settings drawer is open
  useEffect(() => {
    const isSheetActive = mobileSettingsOpen && !isDesktop;
    if (!isSheetActive) return;

    pushModalLayer(MOBILE_SETTINGS_LAYER_ID, () => setMobileSettingsOpen(false));
    return () => {
      dismissModalLayer(MOBILE_SETTINGS_LAYER_ID, { skipHistoryBack: true });
    };
  }, [mobileSettingsOpen, isDesktop]);

  // Lazy-fetch active region bundle on map switch
  useEffect(() => {
    let cancelled = false;
    const existing = bundleCache[activeMap.id];
    if (existing) {
      setVisibleCategoryIds(pickDefaultVisibleCategories(existing.categories));
      return;
    }

    const safeDataPath = sanitizeLocalDataPath(activeMap.dataPath);
    if (!safeDataPath) return;

    fetch(safeDataPath)
      .then((res) => (res.ok ? (res.json() as Promise<WorldMapBundle>) : null))
      .then((bundle) => {
        if (cancelled || !bundle) return;
        setBundleCache((prev) => ({ ...prev, [activeMap.id]: bundle }));
        setVisibleCategoryIds(pickDefaultVisibleCategories(bundle.categories));
      })
      .catch(() => {
        // Silent fallback when offline
      });

    return () => {
      cancelled = true;
    };
  }, [activeMap.id, activeMap.dataPath]);

  const toggleCollected = useCallback(async (pinId: string) => {
    const existing = await db.collectedPins.get(pinId);
    if (existing) {
      await db.collectedPins.delete(pinId);
    } else {
      await db.collectedPins.put({
        pinId,
        collectedAt: new Date().toISOString(),
      });
    }
  }, []);

  // Initialize Leaflet CRS.Simple once cleanly (with zoom control top-right + ResizeObserver)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = L.map(container, {
      crs: L.CRS.Simple,
      minZoom: 1,
      maxZoom: 6,
      zoomSnap: 0.5,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    const markerGroup = L.layerGroup().addTo(map);
    const routeGroup = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({
        lat: Math.round(e.latlng.lat * 10) / 10,
        lng: Math.round(e.latlng.lng * 10) / 10,
      });
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (toolModeRef.current !== 'draw-route') return;
      const lng = Math.round(e.latlng.lng * 100) / 100;
      const lat = Math.round(e.latlng.lat * 100) / 100;
      setDraftPoints((prev) => [...prev, { x: lng, y: -lat }]);
    });

    mapRef.current = map;
    markerLayerRef.current = markerGroup;
    routeLayerRef.current = routeGroup;

    let observer: ResizeObserver | undefined;
    let resizeFrame = 0;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (resizeFrame !== 0) return;
        resizeFrame = window.requestAnimationFrame(() => {
          resizeFrame = 0;
          map.invalidateSize({ animate: false });
        });
      });
      observer.observe(container);
    }

    return () => {
      if (resizeFrame !== 0) window.cancelAnimationFrame(resizeFrame);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markerLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Swap tile layer & viewport whenever activeMap changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const bounds: L.LatLngBoundsExpression = [
      [-256, 0],
      [0, 256],
    ];

    const safeTileUrl =
      sanitizeTileUrlTemplate(activeMap.tileUrl) || TRANSPARENT_1PX_PNG;
    const layer =
      activeMap.tileScheme === 'appsample-tms'
        ? (() => {
            const zoomOffset = activeMap.tileZoomOffset ?? 8;
            const AppsampleTileLayer = L.TileLayer.extend({
              getTileUrl(coords: L.Coords): string {
                const half = Math.pow(2, coords.z - 1);
                const appX = coords.x - half;
                const appY = half - 1 - coords.y;
                if (appX < -half || appX >= half || appY < -half || appY >= half) {
                  return TRANSPARENT_1PX_PNG;
                }
                return safeTileUrl
                  .replace('{z}', String(coords.z + zoomOffset))
                  .replace('{x}', String(appX))
                  .replace('{y}', String(appY));
              },
            });
            // Leaflet's extend() returns a constructable TileLayer subclass.
            return new (AppsampleTileLayer as unknown as new (
              urlTemplate: string,
              options?: L.TileLayerOptions
            ) => L.TileLayer)(safeTileUrl, {
              minZoom: activeMap.minZoom,
              maxZoom: activeMap.maxZoom,
              tileSize: 256,
              noWrap: true,
              bounds,
              errorTileUrl: TRANSPARENT_1PX_PNG,
            });
          })().addTo(map)
        : L.tileLayer(safeTileUrl, {
            minZoom: activeMap.minZoom,
            maxZoom: activeMap.maxZoom,
            tileSize: 256,
            noWrap: true,
            bounds,
            errorTileUrl: TRANSPARENT_1PX_PNG,
          }).addTo(map);

    tileLayerRef.current = layer;
    map.setMinZoom(activeMap.minZoom);
    map.setMaxZoom(activeMap.maxZoom);
    map.setMaxBounds([
      [-280, -32],
      [32, 288],
    ]);
    map.setView(activeMap.center, activeMap.zoom, { animate: false });
  }, [activeMap]);

  // Render visible real-icon markers
  useEffect(() => {
    const group = markerLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const visibleMarkers: WorldMapMarker[] = markers.filter((m) =>
      visibleCategoryIds.has(m.categoryId)
    );

    for (const pin of visibleMarkers) {
      const isCollected = collectedIds.has(pin.id);
      const leafletMarker = L.marker([pin.lat, pin.lng], {
        icon: createRealMarkerIcon(pin.iconUrl, isCollected),
      });

      const wrapper = document.createElement('div');
      wrapper.className = 'space-y-2 min-w-[190px] text-xs';

      const header = document.createElement('div');
      header.style.cssText = 'display:flex;align-items:center;gap:8px;';

      const safePinIcon = sanitizeImageUrl(pin.iconUrl);
      if (safePinIcon) {
        const img = document.createElement('img');
        img.src = safePinIcon;
        img.alt = '';
        img.width = 26;
        img.height = 26;
        img.draggable = false;
        img.referrerPolicy = 'no-referrer';
        img.style.cssText =
          'pointer-events:none;width:26px;height:26px;object-fit:contain;';
        header.appendChild(img);
      }

      const textBox = document.createElement('div');
      const titleEl = document.createElement('div');
      titleEl.style.cssText = 'font-weight:600;color:#f4f4f5;';
      titleEl.textContent = pin.title;
      const metaEl = document.createElement('div');
      metaEl.style.cssText = 'color:#a1a1aa;margin-top:2px;';
      metaEl.textContent = `${pin.categoryGroup}${pin.cost ? ` · Cost ${pin.cost}` : ''}`;
      textBox.appendChild(titleEl);
      textBox.appendChild(metaEl);
      header.appendChild(textBox);

      wrapper.appendChild(header);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = isCollected ? 'Collected (Undo)' : 'Mark Collected';
      btn.style.cssText = isCollected
        ? 'width:100%;padding:5px 8px;border-radius:4px;border:1px solid #3f3f46;background:#18181b;color:#d4d4d8;cursor:pointer;font-size:11px;'
        : 'width:100%;padding:5px 8px;border-radius:4px;border:none;background:#f59e0b;color:#09090b;font-weight:600;cursor:pointer;font-size:11px;';
      btn.addEventListener('click', () => {
        void toggleCollected(pin.id);
      });
      wrapper.appendChild(btn);

      leafletMarker.bindPopup(wrapper);
      leafletMarker.addTo(group);
    }
  }, [markers, collectedIds, visibleCategoryIds, toggleCollected]);

  // Render saved routes + active draft polyline
  useEffect(() => {
    const group = routeLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const route of customRoutes) {
      if (!route.visible || route.points.length < 2) continue;
      L.polyline(
        route.points.map((p) => [-p.y, p.x] as [number, number]),
        {
          color: sanitizeHexColor(route.color, '#34d399'),
          weight: 3,
          opacity: 0.9,
        }
      ).addTo(group);
    }

    if (draftPoints.length > 0) {
      if (draftPoints.length >= 2) {
        L.polyline(
          draftPoints.map((p) => [-p.y, p.x] as [number, number]),
          {
            color: '#22d3ee',
            weight: 3,
            dashArray: '6 6',
          }
        ).addTo(group);
      }
      for (const pt of draftPoints) {
        L.circleMarker([-pt.y, pt.x], {
          radius: 4,
          color: '#22d3ee',
          fillOpacity: 1,
        }).addTo(group);
      }
    }
  }, [customRoutes, draftPoints]);

  const handleToggleCategory = (catId: string) => {
    setVisibleCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const handleSelectMap = (id: string) => {
    setSelectedMapId(id);
    setDraftPoints([]);
    setToolMode('browse');
  };

  const handleFinishRoute = async () => {
    if (draftPoints.length < 2) return;
    const now = new Date().toISOString();
    const route: CustomRoute = {
      id: crypto.randomUUID(),
      name: `Route ${customRoutes.length + 1}`,
      region: activeMap.id,
      points: draftPoints,
      color: '#34d399',
      visible: true,
      createdAt: now,
      updatedAt: now,
    };
    await db.customRoutes.put(route);
    setDraftPoints([]);
    setToolMode('browse');
  };

  const sidebarSharedProps = {
    maps: mapsList,
    activeMap,
    onSelectMap: handleSelectMap,
    categories,
    markers,
    collectedIds,
    visibleCategoryIds,
    onToggleCategory: handleToggleCategory,
    onSetCategories: setVisibleCategoryIds,
    toolMode,
    onChangeToolMode: (mode: MapToolMode) => {
      setToolMode(mode);
      if (mode !== 'draw-route') setDraftPoints([]);
    },
    draftPointCount: draftPoints.length,
    onFinishRoute: () => void handleFinishRoute(),
    onCancelRoute: () => {
      setDraftPoints([]);
      setToolMode('browse');
    },
    customRoutes,
    onToggleRouteVisibility: (route: CustomRoute) =>
      void db.customRoutes.update(route.id, {
        visible: !route.visible,
        updatedAt: new Date().toISOString(),
      }),
    onDeleteRoute: (id: string) => void db.customRoutes.delete(id),
  };

  return (
    <div className="relative h-[calc(100dvh-6.75rem)] w-full overflow-hidden bg-[#06131c] md:h-[calc(100dvh-3.6rem)]">
      {/* Fullscreen Leaflet Canvas */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Coordinate Pill (top-left on mobile, bottom-right on desktop) */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-2.5 rounded border border-zinc-800 bg-[#111114]/90 px-2.5 py-1.5 backdrop-blur-xs lg:top-auto lg:right-4 lg:bottom-4 lg:left-auto lg:px-3">
        <span className={Type.monoSmall}>{activeMap.name}</span>
        <span className={Type.monoSmall}>
          {cursorCoords.lng}, {cursorCoords.lat}
        </span>
      </div>

      {/* PC: Floating Reopen Button when left sidebar is collapsed */}
      <button
        type="button"
        onClick={() => setDesktopSidebarOpen(true)}
        aria-label="Open map sidebar"
        className={cn(
          'absolute top-3 left-3 z-[470] hidden items-center gap-2 rounded-md border border-zinc-700 bg-[#111114]/95 px-3 py-2 text-xs font-medium text-zinc-100 backdrop-blur-xs transition-[transform,opacity] duration-200 hover:border-amber-400/70 hover:text-amber-200 motion-reduce:transition-none lg:inline-flex',
          desktopSidebarOpen
            ? 'pointer-events-none -translate-x-2 opacity-0'
            : 'translate-x-0 opacity-100'
        )}
      >
        <SlidersHorizontal size={15} className="text-amber-300" />
        <span>Map Sidebar</span>
        <CaretRight size={13} weight="bold" />
      </button>

      {/* PC: Collapsible Left Sidebar Drawer */}
      <div
        className={cn(
          'absolute inset-y-0 left-0 z-[480] hidden w-84 flex-col border-r border-zinc-800 bg-[#111114]/98 backdrop-blur-xs transition-transform duration-300 ease-out motion-reduce:transition-none lg:flex',
          desktopSidebarOpen
            ? 'translate-x-0'
            : 'pointer-events-none -translate-x-full'
        )}
      >
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <MapSidebar
            {...sidebarSharedProps}
            onCollapseDesktop={() => setDesktopSidebarOpen(false)}
          />
        </div>
      </div>

      {/* Mobile: Floating Route Drawing HUD above closed bottom dock */}
      {toolMode === 'draw-route' && !mobileSettingsOpen ? (
        <div className="absolute inset-x-3 bottom-[6.85rem] z-[475] flex items-center justify-between gap-2 rounded-md border border-emerald-500/40 bg-[#111114]/95 px-3 py-2 text-xs backdrop-blur-xs lg:hidden">
          <span className="font-mono text-emerald-200 tabular-nums">
            Route: {draftPoints.length} pts
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={draftPoints.length < 2}
              onClick={() => void handleFinishRoute()}
              className="rounded bg-emerald-400 px-2.5 py-1 font-medium text-zinc-950 disabled:opacity-40"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftPoints([]);
                setToolMode('browse');
              }}
              className="rounded border border-zinc-700 px-2.5 py-1 text-zinc-300"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {/* Mobile: Closed Bottom Dock (ONLY Layer Map selector + trigger to expand settings) */}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-[480] border-t border-zinc-800 bg-[#111114]/95 px-3.5 pt-2 pb-3 backdrop-blur-xs transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none lg:hidden',
          mobileSettingsOpen
            ? 'pointer-events-none translate-y-full opacity-0'
            : 'translate-y-0 opacity-100'
        )}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setMobileSettingsOpen(true)}
            aria-expanded={mobileSettingsOpen}
            aria-label="Open map settings"
            className="flex w-full items-center justify-between rounded-md border border-zinc-800 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-600"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={14} className="text-amber-300" />
              <span>Map Settings</span>
            </span>
            <span className="h-1 w-8 rounded-full bg-zinc-700" aria-hidden="true" />
            <CaretUp size={14} weight="bold" className="text-zinc-400" />
          </button>

          <CustomSelect
            value={activeMap.id}
            onChange={handleSelectMap}
            dropdownPosition="up"
            options={mapsList.map((m) => ({
              value: m.id,
              label: m.name,
              hint: m.markerCount > 0 ? String(m.markerCount) : undefined,
            }))}
          />
        </div>
      </div>

      {/* Mobile: Backdrop behind expanded bottom sheet */}
      <div
        aria-hidden={!mobileSettingsOpen}
        onClick={closeMobileSettings}
        className={cn(
          'absolute inset-0 z-[490] bg-black/60 backdrop-blur-[1px] transition-opacity duration-300 ease-out motion-reduce:transition-none lg:hidden',
          mobileSettingsOpen
            ? 'opacity-100'
            : 'pointer-events-none opacity-0'
        )}
      />

      {/* Mobile: Animated Bottom Map Settings Sheet */}
      <div
        role="dialog"
        aria-modal={mobileSettingsOpen && !isDesktop ? 'true' : undefined}
        aria-label="Map Settings"
        aria-hidden={!mobileSettingsOpen}
        className={cn(
          'absolute inset-x-0 bottom-0 z-[500] flex max-h-[82%] flex-col overflow-hidden rounded-t-lg border-t border-zinc-700 bg-[#111114] transition-transform duration-300 ease-out motion-reduce:transition-none lg:hidden',
          mobileSettingsOpen
            ? 'translate-y-0'
            : 'pointer-events-none translate-y-full'
        )}
      >
        <div className="flex shrink-0 justify-center border-b border-zinc-800/80 py-2">
          <button
            type="button"
            onClick={closeMobileSettings}
            aria-label="Collapse map settings"
            className="h-1.5 w-12 rounded-full bg-zinc-700 hover:bg-zinc-500"
          />
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <MapSidebar
            {...sidebarSharedProps}
            onCloseMobile={closeMobileSettings}
          />
        </div>
      </div>
    </div>
  );
}
