import type { CuratedGuide } from '../../types/guide.ts';
import type { Resonator } from '../../types/game.ts';
import { DPS_GUIDES } from './dpsGuides.ts';
import { SUPPORT_AND_FLEX_GUIDES } from './supportGuides.ts';

export const CURATED_GUIDES: CuratedGuide[] = [
  ...DPS_GUIDES,
  ...SUPPORT_AND_FLEX_GUIDES,
];

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export function findCuratedGuide(resonator: Pick<Resonator, 'slug' | 'name'>): CuratedGuide | undefined {
  const byExactSlug = CURATED_GUIDES.find((g) => g.slug === resonator.slug);
  if (byExactSlug) return byExactSlug;

  // Handle duplicate Rover gender slugs like rover-havoc-havoc
  const byPrefixSlug = CURATED_GUIDES.find((g) => resonator.slug.startsWith(`${g.slug}-`));
  if (byPrefixSlug) return byPrefixSlug;

  const normName = normalizeKey(resonator.name);
  return CURATED_GUIDES.find((g) => normalizeKey(g.resonatorName) === normName);
}

export function hasCuratedGuide(resonator: Pick<Resonator, 'slug' | 'name'>): boolean {
  return findCuratedGuide(resonator) !== undefined;
}
