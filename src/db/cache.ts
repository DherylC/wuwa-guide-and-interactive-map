import type { CharacterBuildGuide } from '../types/builds.ts';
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
let characterBuildsCache: Map<string, CharacterBuildGuide> | undefined;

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

export function hasCachedCharacterBuilds(): boolean {
  return characterBuildsCache !== undefined;
}

export function getCachedCharacterBuild(
  resonatorId: string
): CharacterBuildGuide | undefined {
  return characterBuildsCache?.get(resonatorId);
}

export function setCachedCharacterBuilds(items: CharacterBuildGuide[]): void {
  characterBuildsCache = new Map(items.map((item) => [item.resonatorId, item]));
}

export function upsertCachedCharacterBuild(item: CharacterBuildGuide): void {
  if (!characterBuildsCache) {
    characterBuildsCache = new Map();
  }
  characterBuildsCache.set(item.resonatorId, item);
}
