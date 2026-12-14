import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema.ts';
import type { IconCatalog } from '../types/game.ts';

export function useIconCatalog(): IconCatalog | undefined {
  return useLiveQuery(() => db.icons.get('current'), []);
}

export function resolveStatIcon(
  catalog: IconCatalog | undefined,
  statName: string
): string | undefined {
  if (!catalog || !statName) return undefined;
  const direct = catalog.stats[statName];
  if (direct) return direct;

  const lower = statName.toLowerCase();
  for (const [key, url] of Object.entries(catalog.stats)) {
    if (key.toLowerCase() === lower) return url;
  }

  for (const [attr, url] of Object.entries(catalog.attributes)) {
    if (lower.includes(attr.toLowerCase())) return url;
  }

  if (lower.includes('crit') && lower.includes('rate')) return catalog.stats['Crit. Rate'];
  if (lower.includes('crit') && lower.includes('dmg')) return catalog.stats['Crit. DMG'];
  if (lower.includes('energy')) return catalog.stats['Energy Regen'];
  if (lower.includes('heal')) return catalog.stats['Healing Bonus'];
  if (lower.includes('hp')) return catalog.stats['HP'];
  if (lower.includes('def')) return catalog.stats['DEF'];
  if (lower.includes('atk') || lower.includes('dmg')) return catalog.stats['ATK'];

  return undefined;
}
