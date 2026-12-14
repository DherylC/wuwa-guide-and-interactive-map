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
  UserBuild,
  UserRotation,
} from '../types/user.ts';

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

  // Strictly Persistent User State Tables (never overwritten by patch sync)
  userBuilds!: Table<UserBuild, string>;
  userRotations!: Table<UserRotation, string>;
  collectedPins!: Table<CollectedPin, string>;
  customPins!: Table<CustomPin, string>;
  customRoutes!: Table<CustomRoute, string>;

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
  }
}

export const db = new WuWaCodexDb();
