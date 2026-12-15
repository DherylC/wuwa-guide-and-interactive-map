import { useLiveQuery } from 'dexie-react-hooks';
import {
  getCachedArchive,
  getCachedEchoes,
  getCachedIcons,
  getCachedResonators,
  getCachedSonataSets,
  getCachedWeapons,
  setCachedArchive,
  setCachedEchoes,
  setCachedIcons,
  setCachedResonators,
  setCachedSonataSets,
  setCachedWeapons,
} from '../db/cache.ts';
import { db } from '../db/schema.ts';
import type {
  ArchiveData,
  Echo,
  IconCatalog,
  Resonator,
  SonataSet,
  Weapon,
} from '../types/game.ts';

export function useResonatorsCatalog(): Resonator[] | undefined {
  return useLiveQuery(
    async () => {
      const items = await db.resonators.toArray();
      setCachedResonators(items);
      return items;
    },
    [],
    getCachedResonators()
  );
}

export function useWeaponsCatalog(): Weapon[] | undefined {
  return useLiveQuery(
    async () => {
      const items = await db.weapons.toArray();
      setCachedWeapons(items);
      return items;
    },
    [],
    getCachedWeapons()
  );
}

export function useEchoesCatalog(): Echo[] | undefined {
  return useLiveQuery(
    async () => {
      const items = await db.echoes.toArray();
      setCachedEchoes(items);
      return items;
    },
    [],
    getCachedEchoes()
  );
}

export function useSonataSetsCatalog(): SonataSet[] | undefined {
  return useLiveQuery(
    async () => {
      const items = await db.sonataSets.toArray();
      setCachedSonataSets(items);
      return items;
    },
    [],
    getCachedSonataSets()
  );
}

export function useArchiveRecord(): ArchiveData | undefined {
  return useLiveQuery(
    async () => {
      const record = await db.archive.get('current');
      if (record) setCachedArchive(record);
      return record;
    },
    [],
    getCachedArchive()
  );
}

export function useCachedIcons(): IconCatalog | undefined {
  return useLiveQuery(
    async () => {
      const record = await db.icons.get('current');
      if (record) setCachedIcons(record);
      return record;
    },
    [],
    getCachedIcons()
  );
}
