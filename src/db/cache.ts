import type {
  ArchiveData,
  Echo,
  IconCatalog,
  Resonator,
  SonataSet,
  Weapon,
} from '../types/game.ts';

let resonatorsCache: Resonator[] | undefined;
let weaponsCache: Weapon[] | undefined;
let echoesCache: Echo[] | undefined;
let sonataSetsCache: SonataSet[] | undefined;
let archiveCache: ArchiveData | undefined;
let iconsCache: IconCatalog | undefined;

export function getCachedResonators(): Resonator[] | undefined {
  return resonatorsCache;
}

export function setCachedResonators(items: Resonator[]): void {
  resonatorsCache = items;
}

export function getCachedWeapons(): Weapon[] | undefined {
  return weaponsCache;
}

export function setCachedWeapons(items: Weapon[]): void {
  weaponsCache = items;
}

export function getCachedEchoes(): Echo[] | undefined {
  return echoesCache;
}

export function setCachedEchoes(items: Echo[]): void {
  echoesCache = items;
}

export function getCachedSonataSets(): SonataSet[] | undefined {
  return sonataSetsCache;
}

export function setCachedSonataSets(items: SonataSet[]): void {
  sonataSetsCache = items;
}

export function getCachedArchive(): ArchiveData | undefined {
  return archiveCache;
}

export function setCachedArchive(record: ArchiveData): void {
  archiveCache = record;
}

export function getCachedIcons(): IconCatalog | undefined {
  return iconsCache;
}

export function setCachedIcons(record: IconCatalog): void {
  iconsCache = record;
}
