import Dexie, { type Table } from 'dexie';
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
import type {
  CollectedPin,
  CustomPin,
  CustomRoute,
} from '../types/user.ts';
import type {
  ConveneBannerRecord,
  ConveneInventoryItem,
  ConvenePullRecord,
  ConveneStateRecord,
} from '../types/convene.ts';
import type { CharacterBuildGuide } from '../types/builds.ts';
import type {
  RolledEchoRecord,
  TacetCatalogData,
  TacetStateRecord,
} from '../types/tacet.ts';

export interface SyncMetaRecord {
  key: 'current';
  manifest: DataManifest;
}

class WuWaCodexDb extends Dexie {
  // Overwritable Game Data Tables (hydrated from /data/v1/)
  resonators!: Table<Resonator, string>;
  weapons!: Table<Weapon, string>;
  echoes!: Table<Echo, string>;
  sonataSets!: Table<SonataSet, string>;
  monsters!: Table<Monster, string>;
  items!: Table<GameItem, string>;
  worldMaps!: Table<WorldMapConfig, string>;
  mapMarkers!: Table<MapPin, string>;
  archive!: Table<ArchiveData, string>;
  icons!: Table<IconCatalog, string>;
  syncMeta!: Table<SyncMetaRecord, string>;
  conveneBanners!: Table<ConveneBannerRecord, string>;
  characterBuilds!: Table<CharacterBuildGuide, string>;
  tacetCatalog!: Table<TacetCatalogData, string>;

  // Strictly Persistent User State Tables (never overwritten by patch sync)
  collectedPins!: Table<CollectedPin, string>;
  customPins!: Table<CustomPin, string>;
  customRoutes!: Table<CustomRoute, string>;
  conveneState!: Table<ConveneStateRecord, string>;
  conveneHistory!: Table<ConvenePullRecord, string>;
  conveneInventory!: Table<ConveneInventoryItem, string>;
  tacetState!: Table<TacetStateRecord, string>;
  tacetKeptEchoes!: Table<RolledEchoRecord, string>;

  constructor() {
    super('wuwa-codex-db');
    this.version(7).stores({
      resonators: '&id, slug, name, attribute, weaponType, rarity',
      weapons: '&id, slug, name, weaponType, rarity',
      echoes: '&id, slug, name, cost, *sonataIds',
      sonataSets: '&id, name',
      monsters: '&id, slug, name, elementName, rarityId',
      items: '&id, slug, name, typeName, rarity',
      worldMaps: '&id, group',
      mapMarkers: '&id, region, category',
      archive: '&key',
      icons: '&key',
      syncMeta: '&key',
      userBuilds: '&id, resonatorId, updatedAt',
      userRotations: '&id, resonatorId, updatedAt',
      collectedPins: '&pinId, collectedAt',
      customPins: '&id, region, category',
      customRoutes: '&id, region, updatedAt',
    });
    this.version(8).stores({
      resonators: '&id, slug, name, attribute, weaponType, rarity',
      weapons: '&id, slug, name, weaponType, rarity',
      echoes: '&id, slug, name, cost, *sonataIds',
      sonataSets: '&id, name',
      monsters: '&id, slug, name, elementName, rarityId',
      items: '&id, slug, name, typeName, rarity',
      worldMaps: '&id, group',
      mapMarkers: '&id, region, category',
      archive: '&key',
      icons: '&key',
      syncMeta: '&key',
      conveneBanners: '&id, version, poolType, category, sortOrder',
      userBuilds: '&id, resonatorId, updatedAt',
      userRotations: '&id, resonatorId, updatedAt',
      collectedPins: '&pinId, collectedAt',
      customPins: '&id, region, category',
      customRoutes: '&id, region, updatedAt',
      conveneState: '&id',
      conveneHistory: '&id, poolType, bannerId, rarity, timestamp',
      conveneInventory: '&itemKey, itemKind, rarity, lastObtainedAt',
    });

    this.version(9).stores({
      resonators: '&id, slug, name, attribute, weaponType, rarity',
      weapons: '&id, slug, name, weaponType, rarity',
      echoes: '&id, slug, name, cost, *sonataIds',
      sonataSets: '&id, name',
      monsters: '&id, slug, name, elementName, rarityId',
      items: '&id, slug, name, typeName, rarity',
      worldMaps: '&id, group',
      mapMarkers: '&id, region, category',
      archive: '&key',
      icons: '&key',
      syncMeta: '&key',
      conveneBanners: '&id, version, poolType, category, sortOrder',
      characterBuilds: '&resonatorId, slug',
      userBuilds: '&id, resonatorId, updatedAt',
      userRotations: '&id, resonatorId, updatedAt',
      collectedPins: '&pinId, collectedAt',
      customPins: '&id, region, category',
      customRoutes: '&id, region, updatedAt',
      conveneState: '&id',
      conveneHistory: '&id, poolType, bannerId, rarity, timestamp',
      conveneInventory: '&itemKey, itemKind, rarity, lastObtainedAt',
    });

    this.version(10).stores({
      userBuilds: null,
      userRotations: null,
    });

    this.version(11).stores({
      tacetState: '&id',
      tacetKeptEchoes: '&id, echoId, sonataId, cost, rolledAt',
    });

    this.version(12).stores({
      tacetCatalog: '&key',
    });
  }
}

export const db = new WuWaCodexDb();
