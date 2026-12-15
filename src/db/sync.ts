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
import {
  setCachedArchive,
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

async function fetchBundle<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path} (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function syncGameDataIfNeeded(options?: {
  force?: boolean;
}): Promise<DataManifest> {
  const manifest = await fetchBundle<DataManifest>('/data/v1/manifest.json');
  const existingMeta = await db.syncMeta.get('current');
  const resonatorCount = await db.resonators.count();
  const worldMapCount = await db.worldMaps.count();

  const needsHydration =
    options?.force === true ||
    !existingMeta ||
    worldMapCount === 0 ||
    existingMeta.manifest.schemaVersion !== manifest.schemaVersion ||
    existingMeta.manifest.contentHash !== manifest.contentHash ||
    resonatorCount === 0;

  if (!needsHydration && existingMeta) {
    void preloadCatalogCaches();
    return existingMeta.manifest;
  }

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
  ] = await Promise.all([
    fetchBundle<Resonator[]>('/data/v1/resonators.json'),
    fetchBundle<Weapon[]>('/data/v1/weapons.json'),
    fetchBundle<Echo[]>('/data/v1/echoes.json'),
    fetchBundle<SonataSet[]>('/data/v1/sonata-sets.json'),
    fetchBundle<Monster[]>('/data/v1/monsters.json'),
    fetchBundle<GameItem[]>('/data/v1/items.json'),
    fetchBundle<WorldMapConfig[]>('/data/v1/world-maps.json'),
    fetchBundle<MapPin[]>('/data/v1/map-pins.json'),
    fetchBundle<ArchiveData>('/data/v1/archive.json'),
    fetchBundle<IconCatalog>('/data/v1/icons.json'),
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
      ]);
    }
  );

  setCachedResonators(resonators);
  setCachedWeapons(weapons);
  setCachedEchoes(echoes);
  setCachedSonataSets(sonataSets);
  setCachedArchive({ ...archive, key: 'current' });
  setCachedIcons({ ...icons, key: 'current' });

  return manifest;
}

async function preloadCatalogCaches(): Promise<void> {
  try {
    const [resonators, weapons, echoes, sonataSets, archive, icons] = await Promise.all([
      db.resonators.toArray(),
      db.weapons.toArray(),
      db.echoes.toArray(),
      db.sonataSets.toArray(),
      db.archive.get('current'),
      db.icons.get('current'),
    ]);
    setCachedResonators(resonators);
    setCachedWeapons(weapons);
    setCachedEchoes(echoes);
    setCachedSonataSets(sonataSets);
    if (archive) setCachedArchive(archive);
    if (icons) setCachedIcons(icons);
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
