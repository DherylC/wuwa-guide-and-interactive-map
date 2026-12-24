import { useCallback, useEffect, useState } from 'react';
import type {
  ArchiveData,
  DataManifest,
  Echo,
  GameItem,
  IconCatalog,
  MapPin,
  Monster,
  Resonator,
  SonataSet,
  Weapon,
  WorldMapConfig,
} from '../types/game.ts';
import type { ConveneBannerRecord } from '../types/convene.ts';
import type { CharacterBuildGuide } from '../types/builds.ts';
import type { TacetCatalogData } from '../types/tacet.ts';
import {
  setCachedArchive,
  setCachedCharacterBuilds,
  setCachedEchoes,
  setCachedIcons,
  setCachedResonators,
  setCachedSonataSets,
  setCachedWeapons,
} from './cache.ts';
import { db } from './schema.ts';

export interface SyncStatusState {
  status: 'idle' | 'syncing' | 'ready' | 'error';
  manifest: DataManifest | null;
  error: string | null;
}

async function fetchBundle<T>(
  path: string,
  cacheMode: RequestCache = 'no-cache'
): Promise<T> {
  const res = await fetch(path, { cache: cacheMode });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path} (${res.status})`);
  }
  return (await res.json()) as T;
}

async function fetchOptionalBundle<T>(
  path: string,
  fallback: T,
  cacheMode: RequestCache = 'no-cache'
): Promise<T> {
  try {
    const res = await fetch(path, { cache: cacheMode });
    if (!res.ok) {
      return fallback;
    }
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export async function syncGameDataIfNeeded(options?: {
  force?: boolean;
}): Promise<DataManifest> {
  const manifest = await fetchBundle<DataManifest>('/data/v1/manifest.json', 'no-store');
  const existingMeta = await db.syncMeta.get('current');
  const resonatorCount = await db.resonators.count();
  const worldMapCount = await db.worldMaps.count();
  const bannerCount = await db.conveneBanners.count();
  const buildsCount = await db.characterBuilds.count();
  const tacetCatalogCount = await db.tacetCatalog.count();
  const expectedBannerCount = manifest.counts.conveneBanners ?? 0;

  const needsHydration =
    options?.force === true ||
    !existingMeta ||
    worldMapCount === 0 ||
    existingMeta.manifest.schemaVersion !== manifest.schemaVersion ||
    existingMeta.manifest.contentHash !== manifest.contentHash ||
    resonatorCount === 0 ||
    (expectedBannerCount > 0 && bannerCount === 0) ||
    ((manifest.counts.characterBuilds ?? 0) > 0 && buildsCount === 0) ||
    ((manifest.counts.tacetFields ?? 0) > 0 && tacetCatalogCount === 0);

  if (!needsHydration && existingMeta) {
    void preloadCatalogCaches();
    return existingMeta.manifest;
  }

  const versionQuery = `?v=${encodeURIComponent(manifest.contentHash)}`;

  const [
    resonators,
    weapons,
    echoes,
    sonataSets,
    monsters,
    items,
    worldMaps,
    mapPins,
    archive,
    icons,
    conveneBanners,
    characterBuilds,
    tacetCatalog,
  ] = await Promise.all([
    fetchBundle<Resonator[]>(`/data/v1/resonators.json${versionQuery}`),
    fetchBundle<Weapon[]>(`/data/v1/weapons.json${versionQuery}`),
    fetchBundle<Echo[]>(`/data/v1/echoes.json${versionQuery}`),
    fetchBundle<SonataSet[]>(`/data/v1/sonata-sets.json${versionQuery}`),
    fetchBundle<Monster[]>(`/data/v1/monsters.json${versionQuery}`),
    fetchBundle<GameItem[]>(`/data/v1/items.json${versionQuery}`),
    fetchBundle<WorldMapConfig[]>(`/data/v1/world-maps.json${versionQuery}`),
    fetchBundle<MapPin[]>(`/data/v1/map-pins.json${versionQuery}`),
    fetchBundle<ArchiveData>(`/data/v1/archive.json${versionQuery}`),
    fetchBundle<IconCatalog>(`/data/v1/icons.json${versionQuery}`),
    expectedBannerCount > 0
      ? fetchBundle<ConveneBannerRecord[]>(`/data/v1/convene-banners.json${versionQuery}`)
      : fetchOptionalBundle<ConveneBannerRecord[]>(`/data/v1/convene-banners.json${versionQuery}`, []),
    fetchOptionalBundle<CharacterBuildGuide[]>(`/data/v1/character-builds.json${versionQuery}`, []),
    fetchOptionalBundle<TacetCatalogData | null>(`/data/v1/tacet-fields.json${versionQuery}`, null),
  ]);

  // Atomically replace ONLY game data tables; user tables remain untouched.
  await db.transaction(
    'rw',
    [
      db.resonators,
      db.weapons,
      db.echoes,
      db.sonataSets,
      db.monsters,
      db.items,
      db.worldMaps,
      db.mapMarkers,
      db.archive,
      db.icons,
      db.syncMeta,
      db.conveneBanners,
      db.characterBuilds,
      db.tacetCatalog,
    ],
    async () => {
      await Promise.all([
        db.resonators.clear(),
        db.weapons.clear(),
        db.echoes.clear(),
        db.sonataSets.clear(),
        db.monsters.clear(),
        db.items.clear(),
        db.worldMaps.clear(),
        db.mapMarkers.clear(),
        db.archive.clear(),
        db.icons.clear(),
        db.conveneBanners.clear(),
        db.characterBuilds.clear(),
        db.tacetCatalog.clear(),
      ]);

      await Promise.all([
        db.resonators.bulkPut(resonators),
        db.weapons.bulkPut(weapons),
        db.echoes.bulkPut(echoes),
        db.sonataSets.bulkPut(sonataSets),
        db.monsters.bulkPut(monsters),
        db.items.bulkPut(items),
        db.worldMaps.bulkPut(worldMaps),
        db.mapMarkers.bulkPut(mapPins),
        db.archive.put({ ...archive, key: 'current' }),
        db.icons.put({ ...icons, key: 'current' }),
        db.syncMeta.put({ key: 'current', manifest }),
        db.conveneBanners.bulkPut(conveneBanners),
        db.characterBuilds.bulkPut(characterBuilds),
        tacetCatalog
          ? db.tacetCatalog.put({ ...tacetCatalog, key: 'current' })
          : Promise.resolve(),
      ]);
    }
  );

  setCachedResonators(resonators);
  setCachedWeapons(weapons);
  setCachedEchoes(echoes);
  setCachedSonataSets(sonataSets);
  setCachedArchive({ ...archive, key: 'current' });
  setCachedIcons({ ...icons, key: 'current' });
  setCachedCharacterBuilds(characterBuilds);

  return manifest;
}

async function preloadCatalogCaches(): Promise<void> {
  try {
    const [
      resonators,
      weapons,
      echoes,
      sonataSets,
      archive,
      icons,
      characterBuilds,
    ] = await Promise.all([
      db.resonators.toArray(),
      db.weapons.toArray(),
      db.echoes.toArray(),
      db.sonataSets.toArray(),
      db.archive.get('current'),
      db.icons.get('current'),
      db.characterBuilds.toArray(),
    ]);
    setCachedResonators(resonators);
    setCachedWeapons(weapons);
    setCachedEchoes(echoes);
    setCachedSonataSets(sonataSets);
    if (archive) setCachedArchive(archive);
    if (icons) setCachedIcons(icons);
    if (characterBuilds.length > 0) setCachedCharacterBuilds(characterBuilds);
  } catch {
    // Background cache priming is best-effort; live queries still populate UI.
  }
}

export function useGameDataSync(): SyncStatusState & { resync: () => Promise<void> } {
  const [state, setState] = useState<SyncStatusState>({
    status: 'syncing',
    manifest: null,
    error: null,
  });

  const runSync = useCallback(async (force = false) => {
    setState((prev) => ({ ...prev, status: 'syncing', error: null }));
    try {
      const manifest = await syncGameDataIfNeeded({ force });
      setState({ status: 'ready', manifest, error: null });
    } catch (err) {
      const existing = await db.syncMeta.get('current');
      setState({
        status: existing ? 'ready' : 'error',
        manifest: existing?.manifest ?? null,
        error: err instanceof Error ? err.message : 'Unable to hydrate game data.',
      });
    }
  }, []);

  useEffect(() => {
    void runSync(false);
  }, [runSync]);

  const resync = useCallback(async () => {
    await runSync(true);
  }, [runSync]);

  return { ...state, resync };
}
