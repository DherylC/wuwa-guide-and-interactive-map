import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import type {
  WorldMapBundle,
  WorldMapCategory,
  WorldMapConfig,
  WorldMapCoords,
  WorldMapMarker,
} from '../src/types/game.ts';

interface MapSeedSpec {
  id: string;
  name: string;
  group: string;
  route: string;
  dataKey: string;
  defaultTileUrl: string;
  defaultCenter: [number, number];
  defaultZoom: number;
  defaultMinZoom: number;
  defaultMaxZoom: number;
  defaultCoords: WorldMapCoords;
}

const MAP_SPECS: MapSeedSpec[] = [
  {
    id: 'huanglong',
    name: 'Huanglong & Mt. Firmament',
    group: 'Huanglong',
    route: '/map',
    dataKey: 'map-marks',
    defaultTileUrl: 'https://wuthering.gg/tiles/{z}/{x}/{y}.png',
    defaultCenter: [-105, 128],
    defaultZoom: 2,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 5950, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'tethys-deep',
    name: 'Black Shores — Tethys’ Deep',
    group: 'Black Shores',
    route: '/map/tethys-deep',
    dataKey: 'map-tethys',
    defaultTileUrl: 'https://wuthering.gg/tethys-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 2550, mapStartX: 1700, mapStartY: 850 },
  },
  {
    id: 'rinascita',
    name: 'Rinascita',
    group: 'Rinascita',
    route: '/map/rinascita',
    dataKey: 'map-rinscita',
    defaultTileUrl: 'https://wuthering.gg/rinascita-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: {
      xOffset: 66431263,
      yOffset: 38600000,
      mapSize: 5100,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'vault-underground',
    name: 'Vault Underground',
    group: 'Rinascita',
    route: '/map/vault-underground',
    dataKey: 'map-vault',
    defaultTileUrl: 'https://wuthering.gg/vault-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 2550, mapStartX: -850, mapStartY: 850 },
  },
  {
    id: 'beohr-waters',
    name: 'Beohr Waters',
    group: 'Rinascita',
    route: '/map/beohr-waters',
    dataKey: 'map-beohr',
    defaultTileUrl: 'https://wuthering.gg/beohr-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: {
      xOffset: 86031263,
      yOffset: 72900000,
      mapSize: 3750,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'avinoleum',
    name: 'Avinoleum',
    group: 'Rinascita',
    route: '/map/avinoleum',
    dataKey: 'map-avinoleum',
    defaultTileUrl: 'https://wuthering.gg/avinoleum-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 3400, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'riccioli-island',
    name: 'Riccioli Islands',
    group: 'Rinascita',
    route: '/map/riccioli-island',
    dataKey: 'map-riccioli',
    defaultTileUrl: 'https://wuthering.gg/riccioli-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: {
      xOffset: 66551263,
      yOffset: 26850000,
      mapSize: 2550,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'septimont',
    name: 'Septimont',
    group: 'Rinascita',
    route: '/map/septimont',
    dataKey: 'map-septimont',
    defaultTileUrl: 'https://wuthering.gg/septimont-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 5,
    defaultCoords: {
      xOffset: 108990000,
      yOffset: 98129000,
      mapSize: 4250,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'fabricatorium',
    name: 'Fabricatorium of the Deep',
    group: 'Rinascita',
    route: '/map/fabricatorium',
    dataKey: 'map-fabricatorium',
    defaultTileUrl: 'https://wuthering.gg/fabricatorium-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-57, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 13600, mapStartX: 5940, mapStartY: 1700 },
  },
  {
    id: 'sanguis',
    name: 'Sanguis Plateaus',
    group: 'Rinascita',
    route: '/map/sanguis',
    dataKey: 'map-sanguis',
    defaultTileUrl: 'https://wuthering.gg/sanguis-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-65, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 5,
    defaultCoords: {
      xOffset: 108880000,
      yOffset: 129000000,
      mapSize: 3400,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'chronorift-metropolis',
    name: 'Chronorift Metropolis',
    group: 'Rinascita',
    route: '/map/chronorift-metropolis',
    dataKey: 'map-chronorift-metropolis',
    defaultTileUrl: 'https://wuthering.gg/chronorift-metropolis-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 1700, mapStartX: 850, mapStartY: 850 },
  },
  {
    id: 'lahai-roi',
    name: 'Lahai-Roi',
    group: 'Lahai-Roi',
    route: '/map/lahai-roi',
    dataKey: 'map-lahai-roi',
    defaultTileUrl: 'https://wuthering.gg/lahai-roi-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-100, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 9350, mapStartX: 5950, mapStartY: 11050 },
  },
  {
    id: 'roya-frostlands',
    name: 'Roya Frostlands',
    group: 'Lahai-Roi',
    route: '/map/roya-frostlands',
    dataKey: 'map-roya-frostlands',
    defaultTileUrl: 'https://wuthering.gg/roya-frostlands-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-80, 72],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 5,
    defaultCoords: { mapSize: 13600, mapStartX: 5100, mapStartY: 11900 },
  },
  {
    id: 'dimmr-plains',
    name: 'Dimmr Plains',
    group: 'Lahai-Roi',
    route: '/map/dimmr-plains',
    dataKey: 'map-dimmr-plains',
    defaultTileUrl: 'https://wuthering.gg/dimmr-plains-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-70, 80],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 6800, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'mengzhou',
    name: 'Mengzhou: Land of Xuanfang',
    group: 'Mengzhou',
    route: '/map/mengzhou',
    dataKey: 'map-mengzhou',
    defaultTileUrl: 'https://wuthering.gg/mengzhou-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-60, 80],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 13700, mapStartX: 11080, mapStartY: 3420 },
  },
  {
    id: 'simulacrum-nexus',
    name: 'Simulacrum Nexus of Mengzhou',
    group: 'Mengzhou',
    route: '/map/simulacrum-nexus',
    dataKey: 'map-simulacrum-nexus',
    defaultTileUrl: 'https://wuthering.gg/simulacrum-nexus-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 3400, mapStartX: 1700, mapStartY: 1700 },
  },
];

function rawToLeafletLatLng(
  rawX: number,
  rawY: number,
  coords: WorldMapCoords
): [number, number] {
  const sx = (rawX - (coords.xOffset ?? 0)) / 1e4;
  const sy = (rawY - (coords.yOffset ?? 0)) / 1e4;
  const lng = ((coords.mapStartX + sx) / coords.mapSize) * 256;
  const lat = ((coords.mapStartY + sy) / coords.mapSize) * -256;
  return [Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000];
}

function resolveMarkerIconUrl(unlockPic: unknown, isMain: boolean): string {
  const pic = typeof unlockPic === 'string' ? unlockPic.trim() : '';
  if (!pic) return 'https://wuthering.gg/images/mapicons/SP_IconMap_CS_02_UI.png';
  if (pic.startsWith('http://') || pic.startsWith('https://')) return pic;
  if (
    isMain ||
    pic.includes('SP_IconMonster') ||
    pic.includes('SP_IconRedMonster') ||
    pic.includes('SP_IconMap')
  ) {
    return `https://wuthering.gg/images/mapicons/${pic}`;
  }
  return `https://wuthering.gg/images/items/${pic}`;
}

function inferCategoryGroup(
  title: string,
  isMonster: boolean,
  typeNum: number,
  typeIdStr: string,
  iconUrl: string,
  cost?: number
): string {
  const lower = title.toLowerCase();
  const iconLower = iconUrl.toLowerCase();

  if (
    typeNum === 1 ||
    typeNum === 2 ||
    typeNum === 31 ||
    lower.includes('nexus') ||
    lower.includes('beacon') ||
    lower.includes('flight point') ||
    lower.includes('gondola platform')
  ) {
    return 'Teleporters';
  }

  if (
    typeNum === 4 ||
    typeNum === 5 ||
    typeNum === 6 ||
    typeNum === 7 ||
    typeNum === 23 ||
    typeNum === 33 ||
    typeNum === 37 ||
    lower.includes('forgery challenge') ||
    lower.includes('tacet field') ||
    lower.includes('tactical hologram') ||
    lower.includes('simulation training') ||
    lower.includes('anomaly zone') ||
    lower.includes('void storm zone')
  ) {
    return 'Domains';
  }

  if (
    typeNum === 99 ||
    typeNum === 9 ||
    cost === 4 ||
    iconLower.includes('sp_iconredmonster') ||
    (isMonster && lower.includes('nightmare'))
  ) {
    return 'Bosses';
  }

  if (
    isMonster ||
    iconLower.includes('sp_iconmonsterhead') ||
    typeIdStr.startsWith('6200') ||
    typeIdStr.startsWith('6400')
  ) {
    return 'Enemies';
  }

  if (
    typeIdStr.startsWith('846') ||
    typeIdStr.startsWith('848') ||
    typeIdStr.startsWith('850') ||
    typeIdStr.startsWith('852') ||
    iconLower.includes('t_iconc_') ||
    iconLower.includes('t_iconrup_')
  ) {
    return 'Local Materials';
  }

  if (
    typeIdStr.startsWith('19999') ||
    typeIdStr.startsWith('8008') ||
    typeNum === 10 ||
    typeNum === 11 ||
    typeNum === 13 ||
    typeNum === 16 ||
    typeNum === 20 ||
    typeNum === 26 ||
    typeNum === 27 ||
    lower.includes('chest') ||
    lower.includes('tidal heritage') ||
    lower.includes('casket') ||
    lower.includes('windchime') ||
    lower.includes('mutterfly') ||
    lower.includes('musicfly') ||
    lower.includes('viewpoint') ||
    lower.includes('treasure') ||
    lower.includes('soliskin')
  ) {
    return 'Treasures & Collectibles';
  }

  return 'General';
}

function evalNuxtDataModule(jsSource: string): {
  main?: Record<string, unknown>[];
  more?: Record<string, unknown>[];
} | null {
  const exportMatch = jsSource.match(/export\{([a-zA-Z0-9_]+) as default[^}]*\};?\s*$/);
  if (!exportMatch) return null;
  const body = jsSource.slice(0, exportMatch.index);
  const result = vm.runInNewContext(
    `(function(){${body}; return ${exportMatch[1]};})()`,
    Object.create(null),
    { timeout: 3000 }
  ) as { main?: Record<string, unknown>[]; more?: Record<string, unknown>[] } | undefined;
  return result ?? null;
}

export async function syncWorldMaps(outDir: string): Promise<WorldMapConfig[]> {
  const mapsDir = resolve(outDir, 'maps');
  await mkdir(mapsDir, { recursive: true });

  const configs: WorldMapConfig[] = [];

  try {
    // 1. Discover dynamic chunk map from wuthering.gg/map -> EV9lQdRD.js (or equivalent)
    const mapHtml = await (await fetch('https://wuthering.gg/map')).text();
    const nuxtScripts = [...new Set(mapHtml.match(/\/_nuxt\/[A-Za-z0-9_-]+\.js/g) || [])];

    const dataChunkMap = new Map<string, string>();
    for (const scriptPath of nuxtScripts) {
      const js = await (await fetch(`https://wuthering.gg${scriptPath}`)).text();
      if (js.includes('../data/en/map-')) {
        const matches = js.matchAll(
          /"\.\.\/data\/en\/(map-[a-z0-9-]+)\.json":\(\)=>t\(\(\)=>import\("\.\/([^"]+)"\)/g
        );
        for (const m of matches) {
          dataChunkMap.set(m[1], m[2]);
        }
        if (dataChunkMap.size > 0) break;
      }
    }

    console.log(`[sync-maps] Discovered ${dataChunkMap.size} map marker bundles.`);

    for (const spec of MAP_SPECS) {
      let tileUrl = spec.defaultTileUrl;
      let center = spec.defaultCenter;
      let zoom = spec.defaultZoom;
      let minZoom = spec.defaultMinZoom;
      let maxZoom = spec.defaultMaxZoom;
      const coords = { ...spec.defaultCoords };

      // Check live page config for updated tileUrl / coords
      try {
        const pageHtml = await (await fetch(`https://wuthering.gg${spec.route}`)).text();
        const pageScripts = [
          ...new Set(pageHtml.match(/\/_nuxt\/[A-Za-z0-9_-]+\.js/g) || []),
        ];
        for (const s of pageScripts.slice(0, 6)) {
          const js = await (await fetch(`https://wuthering.gg${s}`)).text();
          if (js.includes('tileUrl:')) {
            const tilePath = js.match(/tileUrl:"([^"]+)"/)?.[1];
            if (tilePath) {
              tileUrl = tilePath.startsWith('http')
                ? tilePath
                : `https://wuthering.gg${tilePath}`;
            }
            const cMatch = js.match(/center:\[([-\d.]+),([-\d.]+)\]/);
            if (cMatch) center = [Number(cMatch[1]), Number(cMatch[2])];
            const zMatch = js.match(/zoom:(\d+),minZoom:(\d+),maxZoom:(\d+)/);
            if (zMatch) {
              zoom = Number(zMatch[1]);
              minZoom = Number(zMatch[2]);
              maxZoom = Number(zMatch[3]);
            }
            break;
          }
        }
      } catch {
        // Keep defaults on transient page miss
      }

      const markers: WorldMapMarker[] = [];
      const catMap = new Map<string, WorldMapCategory>();

      const chunkFile = dataChunkMap.get(spec.dataKey);
      if (chunkFile) {
        try {
          const chunkJs = await (await fetch(`https://wuthering.gg/_nuxt/${chunkFile}`)).text();
          const parsed = evalNuxtDataModule(chunkJs);

          const pushEntry = (
            rawEntry: Record<string, unknown>,
            isMain: boolean,
            idxHint: number
          ) => {
            const title = String(rawEntry.MarkTitle ?? '').trim();
            if (!title) return;
            const typeId = String(rawEntry.Type ?? title.toLowerCase().replace(/\s+/g, '-'));
            const iconUrl = resolveMarkerIconUrl(rawEntry.UnlockMarkPic, isMain);
            const isMonster = Boolean(rawEntry.Monster);
            const cost = typeof rawEntry.Cost === 'number' ? rawEntry.Cost : undefined;
            const group = inferCategoryGroup(
              title,
              isMonster,
              Number(rawEntry.Type ?? 0),
              typeId,
              iconUrl,
              cost
            );
            const categoryId = `${isMain ? 'm' : 'x'}-${typeId}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

            const pointList: Array<[number, number]> = [];
            if (Array.isArray(rawEntry.Location) && rawEntry.Location.length >= 2) {
              pointList.push([Number(rawEntry.Location[0]), Number(rawEntry.Location[1])]);
            }
            if (Array.isArray(rawEntry.Locations)) {
              for (const loc of rawEntry.Locations) {
                if (Array.isArray(loc) && loc.length >= 2) {
                  pointList.push([Number(loc[0]), Number(loc[1])]);
                }
              }
            }

            if (pointList.length === 0) return;

            const existingCat = catMap.get(categoryId);
            if (existingCat) {
              existingCat.count += pointList.length;
            } else {
              catMap.set(categoryId, {
                id: categoryId,
                title,
                iconUrl,
                count: pointList.length,
                group,
              });
            }

            pointList.forEach(([rawX, rawY], locIdx) => {
              if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
              const [lat, lng] = rawToLeafletLatLng(rawX, rawY, coords);
              markers.push({
                id: `${spec.id}:${categoryId}:${idxHint}:${locIdx}`,
                mapId: spec.id,
                categoryId,
                title,
                categoryGroup: group,
                iconUrl,
                lat,
                lng,
                rawX,
                rawY,
                cost,
              });
            });
          };

          (parsed?.main ?? []).forEach((entry, i) => pushEntry(entry, true, i));
          (parsed?.more ?? []).forEach((entry, i) => pushEntry(entry, false, i));
        } catch (err) {
          console.warn(`[sync-maps] Failed parsing ${spec.id} (${chunkFile}):`, err);
        }
      }

      const bundle: WorldMapBundle = {
        mapId: spec.id,
        categories: Array.from(catMap.values()).sort((a, b) => b.count - a.count),
        markers,
      };

      const dataPath = `/data/v1/maps/${spec.id}.json`;
      await writeFile(resolve(mapsDir, `${spec.id}.json`), JSON.stringify(bundle));

      configs.push({
        id: spec.id,
        name: spec.name,
        group: spec.group,
        tileUrl,
        center,
        zoom,
        minZoom,
        maxZoom,
        coords,
        markerCount: markers.length,
        dataPath,
      });

      console.log(`[sync-maps] ${spec.name}: ${markers.length} markers (${bundle.categories.length} types)`);
    }
  } catch (err) {
    console.warn('[sync-maps] Map sync fallback:', err);
    for (const spec of MAP_SPECS) {
      configs.push({
        id: spec.id,
        name: spec.name,
        group: spec.group,
        tileUrl: spec.defaultTileUrl,
        center: spec.defaultCenter,
        zoom: spec.defaultZoom,
        minZoom: spec.defaultMinZoom,
        maxZoom: spec.defaultMaxZoom,
        coords: spec.defaultCoords,
        markerCount: 0,
        dataPath: `/data/v1/maps/${spec.id}.json`,
      });
    }
  }

  return configs;
}
