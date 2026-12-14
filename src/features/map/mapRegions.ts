import type { WorldMapCategory, WorldMapConfig } from '../../types/game.ts';

export const TRANSPARENT_1PX_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export const DEFAULT_WORLD_MAP: WorldMapConfig = {
  id: 'huanglong',
  name: 'Huanglong & Mt. Firmament',
  group: 'Huanglong',
  tileUrl: 'https://wuthering.gg/tiles/{z}/{x}/{y}.png',
  center: [-105, 128],
  zoom: 2,
  minZoom: 2,
  maxZoom: 6,
  coords: { mapSize: 5950, mapStartX: 1700, mapStartY: 1700 },
  markerCount: 0,
  dataPath: '/data/v1/maps/huanglong.json',
};

export const CATEGORY_GROUPS = [
  'Teleporters',
  'Domains',
  'Bosses',
  'Enemies',
  'Local Materials',
  'Treasures & Collectibles',
  'General',
] as const;

export function pickDefaultVisibleCategories(categories: WorldMapCategory[]): Set<string> {
  const essential = categories.filter(
    (c) =>
      c.group === 'Teleporters' ||
      c.group === 'Domains' ||
      c.title.toLowerCase().includes('casket') ||
      c.title.toLowerCase().includes('windchime')
  );

  if (essential.length > 0) {
    return new Set(essential.slice(0, 14).map((c) => c.id));
  }
  return new Set(categories.slice(0, 6).map((c) => c.id));
}
