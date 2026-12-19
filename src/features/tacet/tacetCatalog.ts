import type { Echo, SonataSet } from '../../types/game.ts';
import type { TacetFieldDef, TacetNestDef } from '../../types/tacet.ts';

export const TACET_FIELD_CATALOG: readonly TacetFieldDef[] = [
  {
    id: 'central-plains',
    name: 'Central Plains (Qichi Village)',
    region: 'Huanglong',
    sonataIds: ['lingering-tunes', 'rejuvenating-glow'],
  },
  {
    id: 'desorock-highland',
    name: 'Desorock Highland',
    region: 'Huanglong',
    sonataIds: ['molten-rift', 'lingering-tunes'],
  },
  {
    id: 'misty-coast',
    name: 'Misty Coast',
    region: 'Huanglong',
    sonataIds: ['freezing-frost', 'moonlit-clouds'],
  },
  {
    id: 'tigers-maw-mine',
    name: "Tiger's Maw Mine",
    region: 'Huanglong',
    sonataIds: ['void-thunder', 'rejuvenating-glow'],
  },
  {
    id: 'port-city-of-guixu',
    name: 'Port City of Guixu',
    region: 'Huanglong',
    sonataIds: ['sierra-gale', 'moonlit-clouds'],
  },
  {
    id: 'dim-forest',
    name: 'Dim Forest',
    region: 'Huanglong',
    sonataIds: ['celestial-light', 'lingering-tunes'],
  },
  {
    id: 'whining-aixs-mire',
    name: "Whining Aix's Mire",
    region: 'Huanglong',
    sonataIds: ['havoc-eclipse', 'rejuvenating-glow'],
  },
  {
    id: 'wuming-bay',
    name: 'Wuming Bay (Corroded Ruins)',
    region: 'Huanglong',
    sonataIds: ['freezing-frost', 'void-thunder'],
  },
  {
    id: 'fagaceae-peninsula',
    name: 'Fagaceae Peninsula',
    region: 'Rinascita',
    sonataIds: ['frosty-resolve', 'eternal-radiance'],
  },
  {
    id: 'penitents-end',
    name: "Penitent's End",
    region: 'Rinascita',
    sonataIds: ['midnight-veil', 'empyrean-anthem'],
  },
  {
    id: 'riccioli-islands',
    name: 'Riccioli Islands',
    region: 'Rinascita',
    sonataIds: ['tidebreaking-courage', 'eternal-radiance'],
  },
  {
    id: 'beohr-waters',
    name: 'Beohr Waters',
    region: 'Rinascita',
    sonataIds: ['gusts-of-welkin', 'sierra-gale'],
  },
  {
    id: 'mournfell-canyon',
    name: 'Mournfell Canyon',
    region: 'Septimont',
    sonataIds: ['windward-pilgrimage', 'flaming-clawprint'],
  },
  {
    id: 'mawburrow-desert',
    name: 'Mawburrow Desert',
    region: 'Lahai-Roi',
    sonataIds: [
      'pact-of-neonlight-leap',
      'rite-of-gilded-revelation',
      'halo-of-starry-radiance',
    ],
  },
  {
    id: 'mount-gjallar',
    name: 'Mount Gjallar',
    region: 'Roya Frostlands',
    sonataIds: ['trailblazing-star', 'chromatic-foam'],
  },
  {
    id: 'frostlands-transit-port',
    name: 'Frostlands Transit Port',
    region: 'Roya Frostlands',
    sonataIds: ['trailblazing-star', 'sound-of-true-name'],
  },
  {
    id: 'solisia-landing',
    name: 'Solisia Landing',
    region: 'Dimmr Plains',
    sonataIds: ['reel-of-spliced-memories', 'wishes-of-quiet-snowfall'],
  },
  {
    id: 'eastern-xuan-peaks',
    name: 'Eastern Xuan Peaks',
    region: 'Mengzhou',
    sonataIds: ['song-of-feathered-trace', 'heart-of-evil-s-purge'],
  },
  {
    id: 'western-fang-peaks',
    name: 'Western Fang Peaks',
    region: 'Mengzhou',
    sonataIds: ['heart-of-evil-s-purge', 'lamp-of-nether-road'],
  },
  {
    id: 'heart-of-stillness',
    name: 'Heart of Stillness',
    region: 'Mengzhou — Simulacrum Nexus',
    sonataIds: ['flash-of-electric-reflection', 'flower-of-tinged-yearning'],
  },
  {
    id: 'heart-of-flames',
    name: 'Heart of Flames',
    region: 'Mengzhou — Simulacrum Nexus',
    sonataIds: ['heart-of-sworn-vigil', 'lamp-of-nether-road'],
  },
];

export const NIGHTMARE_NEST_CATALOG: readonly TacetNestDef[] = [
  {
    id: 'fallen-grave-nest',
    name: 'Fallen Grave Nightmare Nest',
    region: 'Fabricatorium of the Deep',
    sonataIds: ['dream-of-the-lost'],
  },
  {
    id: 'wastelands-nest',
    name: 'The Wastelands Nightmare Nest',
    region: 'Sanguis Plateaus',
    sonataIds: ['crown-of-valor'],
  },
  {
    id: 'tideline-verge-nest',
    name: 'Tideline Verge Nightmare Nest',
    region: 'Sanguis Plateaus',
    sonataIds: ['law-of-harmony'],
  },
  {
    id: 'three-heroes-crest-nest',
    name: "Three Heroes' Crest Nightmare Nest",
    region: 'Sanguis Plateaus',
    sonataIds: ['flamewing-s-shadow'],
  },
  {
    id: 'honami-city-nest',
    name: 'Honami City Nightmare Nest',
    region: 'Chronorift Metropolis',
    sonataIds: ['thread-of-severed-fate'],
  },
];

export const TD_NEST_CATALOG: readonly TacetNestDef[] = [
  {
    id: 'stagnant-run-td-nest',
    name: 'Stagnant Run TD Nest',
    region: 'Lahai-Roi',
    sonataIds: [
      'pact-of-neonlight-leap',
      'rite-of-gilded-revelation',
      'halo-of-starry-radiance',
    ],
    echoSlugs: [
      'mining-reindeer',
      'flora-reindeer',
      'ironhoof',
      'spacetrek-explorer',
      'flora-drone',
      'mining-drone',
      'geospider-s4',
      'zip-zap',
    ],
  },
  {
    id: 'rebirth-uplands-td-nest',
    name: 'Rebirth Uplands TD Nest',
    region: 'Lahai-Roi',
    sonataIds: [
      'pact-of-neonlight-leap',
      'rite-of-gilded-revelation',
      'halo-of-starry-radiance',
    ],
    echoSlugs: [
      'sabercat-reaver',
      'sabercat-prowler',
      'frostbite-coleoid',
      'windlash-coleoid',
      'twin-nova-nebulous-cannon',
      'twin-nova-collapsar-blade',
      'tremor-warrior',
      'geospider-s4',
      'zip-zap',
    ],
  },
  {
    id: 'starblind-crashsite-td-nest',
    name: 'Starblind Crashsite TD Nest',
    region: 'Roya Frostlands',
    sonataIds: ['trailblazing-star', 'chromatic-foam', 'sound-of-true-name'],
    echoSlugs: [
      'iceglint-dancer',
      'shadow-stepper',
      'kronablight',
      'glommoth',
      'geospider-s4',
      'tremor-warrior',
      'zip-zap',
      'twin-nova-collapsar-blade',
      'twin-nova-nebulous-cannon',
      'spacetrek-explorer',
    ],
  },
  {
    id: 'dimmr-plains-td-nest',
    name: 'Dimmr Plains TD Nest',
    region: 'Dimmr Plains',
    sonataIds: ['reel-of-spliced-memories', 'wishes-of-quiet-snowfall'],
    echoSlugs: [
      'flora-drone',
      'mining-drone',
      'iceglint-dancer',
      'flora-reindeer',
      'mining-reindeer',
      'ironhoof',
      'voidwing-moth',
      'tremor-warrior',
      'shadow-stepper',
      'frostbite-coleoid',
      'windlash-coleoid',
      'glommoth',
    ],
  },
  {
    id: 'xuanfang-td-nest',
    name: 'Xuanfang TD Nest',
    region: 'Mengzhou',
    sonataIds: [
      'song-of-feathered-trace',
      'heart-of-evil-s-purge',
      'lamp-of-nether-road',
    ],
    echoSlugs: [
      'smiter',
      'kernel-puppet-joy',
      'fog-lionarch-body',
      'fog-lionarch-head',
      'smolder',
      'aureate-picket',
      'kernel-puppet-anger',
      'kernel-puppet-worry',
      'kernel-puppet-reflection',
      'porcelain-picket',
      'stone-picket',
      'kernel-puppet-grief',
      'kernel-puppet-fright',
      'fog-lionarch',
      'forbidden-bastion',
    ],
  },
  {
    id: 'simulacrum-nexus-td-nest',
    name: 'Simulacrum Nexus TD Nest',
    region: 'Mengzhou',
    sonataIds: [
      'heart-of-sworn-vigil',
      'flash-of-electric-reflection',
      'flower-of-tinged-yearning',
    ],
    echoSlugs: [
      'kernel-puppet-joy',
      'fog-lionarch-body',
      'fog-lionarch-head',
      'jade-nether-serpent',
      'bloomburst-puppet',
      'porcelain-picket',
      'stone-picket',
      'aureate-picket',
      'kernel-puppet-worry',
      'kernel-puppet-anger',
      'kernel-puppet-reflection',
      'kernel-puppet-grief',
      'kernel-puppet-fright',
      'formrender',
      'soulfrayer',
      'skywatch-lancer',
    ],
  },
];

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
  const sourceFields =
    syncedFields && syncedFields.length > 0 ? syncedFields : TACET_FIELD_CATALOG;
  const out: TacetFieldDef[] = [];
  const coveredSonataIds = new Set<string>();

  for (const field of sourceFields) {
    const validIds = field.sonataIds.filter((id) => {
      if (!sonataMap.has(id)) return false;
      const counts = getSonataEchoPoolCounts(id, echoes, true);
      return counts.cost1 + counts.cost3 > 0;
    });
    if (validIds.length > 0) {
      for (const id of validIds) coveredSonataIds.add(id);
      out.push({ ...field, sonataIds: validIds });
    }
  }

  // Scalability: surface any newly released Sonata Sets with regular Cost 1/3 echoes
  const uncoveredSets = Array.from(sonataMap.values())
    .filter((set) => {
      if (coveredSonataIds.has(set.id)) return false;
      const counts = getSonataEchoPoolCounts(set.id, echoes, true);
      return counts.cost1 + counts.cost3 > 0;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  for (let i = 0; i < uncoveredSets.length; i += 2) {
    const first = uncoveredSets[i];
    const second = uncoveredSets[i + 1];
    if (second) {
      out.push({
        id: `auto-field-${first.id}-${second.id}`,
        name: `${first.name} / ${second.name}`,
        region: 'New Release',
        sonataIds: [first.id, second.id],
      });
    } else {
      out.push({
        id: `auto-field-${first.id}`,
        name: first.name,
        region: 'New Release',
        sonataIds: [first.id],
      });
    }
  }

  return out;
}

export function getAvailableNightmareNests(
  sonataMap: Map<string, SonataSet>,
  echoes: readonly Echo[],
  syncedNests?: readonly TacetNestDef[]
): TacetNestDef[] {
  const sourceNests =
    syncedNests && syncedNests.length > 0 ? syncedNests : NIGHTMARE_NEST_CATALOG;
  const nightmarePool = echoes.filter(
    (e) =>
      !isPhantomEcho(e) &&
      (e.cost === 1 || e.cost === 3) &&
      isNightmareEcho(e)
  );
  const availableSonataIds = new Set(
    nightmarePool.flatMap((e) =>
      e.sonataIds.filter((id) => sonataMap.has(id))
    )
  );

  const out: TacetNestDef[] = [];
  const coveredSonataIds = new Set<string>();

  for (const nest of sourceNests) {
    const validIds = nest.sonataIds.filter((id) => availableSonataIds.has(id));
    if (validIds.length > 0) {
      for (const id of validIds) coveredSonataIds.add(id);
      out.push({ ...nest, sonataIds: validIds });
    }
  }

  // Scalability: auto-register new Nightmare sets introduced in future patches
  const uncoveredNightmareIds = Array.from(availableSonataIds)
    .filter((id) => !coveredSonataIds.has(id))
    .sort((a, b) => a.localeCompare(b));

  for (const id of uncoveredNightmareIds) {
    const set = sonataMap.get(id);
    if (!set) continue;
    out.push({
      id: `auto-nightmare-${id}`,
      name: `${set.name} Nightmare Nest`,
      region: 'New Release',
      sonataIds: [id],
    });
  }

  return out;
}

export function getAvailableTdNests(
  sonataMap: Map<string, SonataSet>,
  echoes: readonly Echo[],
  syncedNests?: readonly TacetNestDef[]
): TacetNestDef[] {
  const sourceNests =
    syncedNests && syncedNests.length > 0 ? syncedNests : TD_NEST_CATALOG;
  const out: TacetNestDef[] = [];
  for (const nest of sourceNests) {
    const validIds = nest.sonataIds.filter((id) => {
      if (!sonataMap.has(id)) return false;
      const pool = resolveSourceEchoPool({
        sourceKind: 'td-nest',
        sonataIds: [id],
        echoes,
        echoSlugs: nest.echoSlugs,
      });
      return pool.length > 0;
    });
    if (validIds.length > 0) {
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
