import type { Echo, SonataSet } from '../../types/game.ts';
import type { TacetFieldDef, TacetNestDef } from '../../types/tacet.ts';

export function isPhantomEcho(echo: Echo): boolean {
  return (
    echo.name.toLowerCase().startsWith('phantom') ||
    echo.slug.toLowerCase().startsWith('phantom-')
  );
}

export function isNightmareEcho(echo: Echo): boolean {
  return (
    echo.name.toLowerCase().includes('nightmare') ||
    echo.slug.toLowerCase().includes('nightmare')
  );
}

export function resolveSourceEchoPool(params: {
  sourceKind: 'tacet-field' | 'custom-sonata' | 'nightmare-nest' | 'td-nest';
  sonataIds: readonly string[];
  echoes: readonly Echo[];
  echoSlugs?: readonly string[];
}): Echo[] {
  const sonataSet = new Set(params.sonataIds);
  const baseMatches = params.echoes.filter((echo) => {
    if (isPhantomEcho(echo)) return false;
    if (echo.cost !== 1 && echo.cost !== 3) return false;
    if (!echo.sonataIds.some((id) => sonataSet.has(id))) return false;
    if (params.sourceKind === 'nightmare-nest') {
      return isNightmareEcho(echo);
    }
    if (
      params.sourceKind === 'tacet-field' ||
      params.sourceKind === 'td-nest'
    ) {
      return !isNightmareEcho(echo);
    }
    return true;
  });

  let filtered = baseMatches;
  if (params.echoSlugs && params.echoSlugs.length > 0) {
    const slugSet = new Set(params.echoSlugs);
    const curatedMatches = baseMatches.filter((echo) => slugSet.has(echo.slug));
    if (curatedMatches.length > 0) {
      filtered = curatedMatches;
    }
  }

  const deduped = Array.from(
    new Map(filtered.map((echo) => [echo.id, echo])).values()
  );
  return deduped.sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));
}

export function getSonataEchoPoolCounts(
  sonataId: string,
  echoes: readonly Echo[],
  excludeNightmare = false
): { cost1: number; cost3: number; cost4: number } {
  let cost1 = 0;
  let cost3 = 0;
  let cost4 = 0;
  for (const echo of echoes) {
    if (isPhantomEcho(echo)) continue;
    if (excludeNightmare && isNightmareEcho(echo)) continue;
    if (!echo.sonataIds.includes(sonataId)) continue;
    if (echo.cost === 1) cost1 += 1;
    else if (echo.cost === 3) cost3 += 1;
    else if (echo.cost === 4) cost4 += 1;
  }
  return { cost1, cost3, cost4 };
}

export function getAvailableTacetFields(
  sonataMap: Map<string, SonataSet>,
  echoes: readonly Echo[],
  syncedFields?: readonly TacetFieldDef[]
): TacetFieldDef[] {
  if (!syncedFields || syncedFields.length === 0) return [];
  const out: TacetFieldDef[] = [];

  for (const field of syncedFields) {
    const validIds = field.sonataIds.filter((id) => {
      if (!sonataMap.has(id)) return false;
      const counts = getSonataEchoPoolCounts(id, echoes, true);
      return counts.cost1 + counts.cost3 > 0;
    });
    if (validIds.length > 0) {
      out.push({ ...field, sonataIds: validIds });
    }
  }

  return out;
}

export function getAvailableNightmareNests(
  sonataMap: Map<string, SonataSet>,
  echoes: readonly Echo[],
  syncedNests?: readonly TacetNestDef[]
): TacetNestDef[] {
  if (!syncedNests || syncedNests.length === 0) return [];
  const out: TacetNestDef[] = [];

  for (const nest of syncedNests) {
    const validIds = nest.sonataIds.filter((id) => sonataMap.has(id));
    if (validIds.length === 0) continue;
    const pool = resolveSourceEchoPool({
      sourceKind: 'nightmare-nest',
      sonataIds: validIds,
      echoes,
      echoSlugs: nest.echoSlugs,
    });
    if (pool.length > 0) {
      out.push({ ...nest, sonataIds: validIds });
    }
  }

  return out;
}

export function getAvailableTdNests(
  sonataMap: Map<string, SonataSet>,
  echoes: readonly Echo[],
  syncedNests?: readonly TacetNestDef[]
): TacetNestDef[] {
  if (!syncedNests || syncedNests.length === 0) return [];
  const out: TacetNestDef[] = [];

  for (const nest of syncedNests) {
    const validIds = nest.sonataIds.filter((id) => sonataMap.has(id));
    if (validIds.length === 0) continue;
    const pool = resolveSourceEchoPool({
      sourceKind: 'td-nest',
      sonataIds: validIds,
      echoes,
      echoSlugs: nest.echoSlugs,
    });
    if (pool.length > 0) {
      out.push({ ...nest, sonataIds: validIds });
    }
  }

  return out;
}

export function getFarmableCustomSonataSets(
  sonataSets: readonly SonataSet[],
  echoes: readonly Echo[]
): SonataSet[] {
  return sonataSets
    .filter((set) => {
      const counts = getSonataEchoPoolCounts(set.id, echoes);
      return counts.cost1 + counts.cost3 > 0;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getBossEchoes(echoes: readonly Echo[]): Echo[] {
  return echoes
    .filter(
      (echo) =>
        !isPhantomEcho(echo) && echo.cost === 4 && echo.sonataIds.length > 0
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}
