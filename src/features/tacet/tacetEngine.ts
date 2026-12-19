import type { Echo } from '../../types/game.ts';
import type {
  RolledEchoRecord,
  RolledEchoStat,
  TacetSourceKind,
  TacetStateRecord,
} from '../../types/tacet.ts';
import { isPhantomEcho, resolveSourceEchoPool } from './tacetCatalog.ts';

export const TACET_FIELD_WAVEPLATE_COST = 60;
export const TACET_FIELD_ECHOES_MIN = 4;
export const TACET_FIELD_ECHOES_MAX = 5;
export const TACET_FIELD_COST3_CHANCE = 0.5;
export const NEST_WAVEPLATE_COST = 0;
export const NEST_ECHOES_MIN = 10;
export const NEST_ECHOES_MAX = 16;

export interface PrimaryMainStatOption {
  stat: string;
  numericValue: number;
  isPercent: boolean;
}

export interface SubstatRollDefinition {
  stat: string;
  tiers: readonly number[];
  weights: readonly number[];
  isPercent: boolean;
}

export const FIXED_SECONDARY_STAT_BY_COST: Record<1 | 3 | 4, RolledEchoStat> = {
  1: {
    stat: 'HP',
    value: '2,280',
    numericValue: 2280,
    isPercent: false,
  },
  3: {
    stat: 'ATK',
    value: '100',
    numericValue: 100,
    isPercent: false,
  },
  4: {
    stat: 'ATK',
    value: '150',
    numericValue: 150,
    isPercent: false,
  },
};

export const PRIMARY_MAIN_STAT_POOLS: Record<
  1 | 3 | 4,
  readonly PrimaryMainStatOption[]
> = {
  1: [
    { stat: 'HP%', numericValue: 22.8, isPercent: true },
    { stat: 'ATK%', numericValue: 18.0, isPercent: true },
    { stat: 'DEF%', numericValue: 18.0, isPercent: true },
  ],
  3: [
    { stat: 'Aero DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'Electro DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'Fusion DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'Glacio DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'Havoc DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'Spectro DMG%', numericValue: 30.0, isPercent: true },
    { stat: 'ATK%', numericValue: 30.0, isPercent: true },
    { stat: 'HP%', numericValue: 30.0, isPercent: true },
    { stat: 'DEF%', numericValue: 38.0, isPercent: true },
    { stat: 'Energy Regen', numericValue: 32.0, isPercent: true },
  ],
  4: [
    { stat: 'Crit. Rate', numericValue: 22.0, isPercent: true },
    { stat: 'Crit. DMG', numericValue: 44.0, isPercent: true },
    { stat: 'ATK%', numericValue: 33.0, isPercent: true },
    { stat: 'HP%', numericValue: 33.0, isPercent: true },
    { stat: 'DEF%', numericValue: 41.8, isPercent: true },
    { stat: 'Healing Bonus', numericValue: 26.4, isPercent: true },
  ],
};

export const SUBSTAT_TIER_WEIGHTS_8: readonly number[] = [
  22.58,
  22.05,
  23.97,
  9.02,
  7.24,
  7.72,
  3.74,
  3.69,
];

export const SUBSTAT_TIER_WEIGHTS_4: readonly number[] = [
  44.63,
  32.99,
  14.96,
  7.43,
];

export const SUBSTAT_ROLL_POOL: readonly SubstatRollDefinition[] = [
  {
    stat: 'Crit. Rate',
    tiers: [6.3, 6.9, 7.5, 8.1, 8.7, 9.3, 9.9, 10.5],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Crit. DMG',
    tiers: [12.6, 13.8, 15.0, 16.2, 17.4, 18.6, 19.8, 21.0],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'ATK%',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'HP%',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'DEF%',
    tiers: [8.1, 9.0, 10.0, 10.9, 11.8, 12.8, 13.8, 14.7],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Energy Regen',
    tiers: [6.8, 7.6, 8.4, 9.2, 10.0, 10.8, 11.6, 12.4],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Basic Attack DMG',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Heavy Attack DMG',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Resonance Skill DMG',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'Resonance Liberation DMG',
    tiers: [6.4, 7.1, 7.9, 8.6, 9.4, 10.1, 10.9, 11.6],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: true,
  },
  {
    stat: 'HP',
    tiers: [320, 360, 390, 430, 470, 510, 540, 580],
    weights: SUBSTAT_TIER_WEIGHTS_8,
    isPercent: false,
  },
  {
    stat: 'ATK',
    tiers: [30, 40, 50, 60],
    weights: SUBSTAT_TIER_WEIGHTS_4,
    isPercent: false,
  },
  {
    stat: 'DEF',
    tiers: [40, 50, 60, 70],
    weights: SUBSTAT_TIER_WEIGHTS_4,
    isPercent: false,
  },
];

export function formatStatValue(numericValue: number, isPercent: boolean): string {
  if (isPercent) {
    return `${numericValue.toFixed(1)}%`;
  }
  return numericValue.toLocaleString('en-US');
}

function createUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `echo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickUniform<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[idx];
}

function pickWeightedIndex(weights: readonly number[], rng: () => number): number {
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

export function createDefaultTacetState(): TacetStateRecord {
  return {
    id: 'default',
    totalFieldRuns: 0,
    totalBossRuns: 0,
    totalWaveplatesSpent: 0,
    totalEchoesRolled: 0,
    totalEchoesKept: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function rollSubstats(rng: () => number = Math.random): RolledEchoStat[] {
  const pool = [...SUBSTAT_ROLL_POOL];
  const selected: SubstatRollDefinition[] = [];

  for (let i = 0; i < 5 && pool.length > 0; i += 1) {
    const swapIdx = i + Math.floor(rng() * (pool.length - i));
    const chosen = pool[swapIdx];
    pool[swapIdx] = pool[i];
    pool[i] = chosen;
    selected.push(chosen);
  }

  return selected.map((def) => {
    const tierIdx = pickWeightedIndex(def.weights, rng);
    const numericValue = def.tiers[tierIdx] ?? def.tiers[0];
    return {
      stat: def.stat,
      value: formatStatValue(numericValue, def.isPercent),
      numericValue,
      isPercent: def.isPercent,
    };
  });
}

export function rollEchoInstance(params: {
  echo: Echo;
  sonataId: string;
  sourceKind: TacetSourceKind;
  sourceId: string;
  sourceLabel: string;
  rng?: () => number;
}): RolledEchoRecord {
  const rng = params.rng ?? Math.random;
  const cost = params.echo.cost;
  const mainOption = pickUniform(PRIMARY_MAIN_STAT_POOLS[cost], rng);

  return {
    id: createUniqueId(),
    echoId: params.echo.id,
    echoSlug: params.echo.slug,
    echoName: params.echo.name,
    echoIconUrl: params.echo.iconUrl,
    cost,
    rarity: 5,
    level: 25,
    sonataId: params.sonataId,
    sourceKind: params.sourceKind,
    sourceId: params.sourceId,
    sourceLabel: params.sourceLabel,
    mainStat: {
      stat: mainOption.stat,
      value: formatStatValue(mainOption.numericValue, mainOption.isPercent),
      numericValue: mainOption.numericValue,
      isPercent: mainOption.isPercent,
    },
    fixedStat: FIXED_SECONDARY_STAT_BY_COST[cost],
    substats: rollSubstats(rng),
    rolledAt: new Date().toISOString(),
  };
}

export function executeTacetFieldRun(params: {
  sourceKind: 'tacet-field' | 'custom-sonata';
  sourceId: string;
  sourceLabel: string;
  sonataIds: readonly string[];
  echoSlugs?: readonly string[];
  claims: 1 | 2;
  echoes: readonly Echo[];
  rng?: () => number;
}): { drops: RolledEchoRecord[]; waveplatesCost: number } {
  const rng = params.rng ?? Math.random;
  const drops: RolledEchoRecord[] = [];

  const eligibleEchoes = resolveSourceEchoPool({
    sourceKind: params.sourceKind,
    sonataIds: params.sonataIds,
    echoes: params.echoes,
    echoSlugs: params.echoSlugs,
  });

  const activeSonataIds = params.sonataIds.filter((id) =>
    eligibleEchoes.some((echo) => echo.sonataIds.includes(id))
  );

  if (activeSonataIds.length === 0) {
    return { drops, waveplatesCost: 0 };
  }

  for (let claimIdx = 0; claimIdx < params.claims; claimIdx += 1) {
    const dropCount =
      rng() < 0.5 ? TACET_FIELD_ECHOES_MIN : TACET_FIELD_ECHOES_MAX;

    for (let i = 0; i < dropCount; i += 1) {
      const sonataId = pickUniform(activeSonataIds, rng);
      const cost1Pool = eligibleEchoes.filter(
        (echo) => echo.cost === 1 && echo.sonataIds.includes(sonataId)
      );
      const cost3Pool = eligibleEchoes.filter(
        (echo) => echo.cost === 3 && echo.sonataIds.includes(sonataId)
      );

      let chosenPool: Echo[];
      if (cost1Pool.length > 0 && cost3Pool.length > 0) {
        chosenPool =
          rng() < TACET_FIELD_COST3_CHANCE ? cost3Pool : cost1Pool;
      } else if (cost3Pool.length > 0) {
        chosenPool = cost3Pool;
      } else {
        chosenPool = cost1Pool;
      }

      if (chosenPool.length === 0) continue;

      const echo = pickUniform(chosenPool, rng);
      drops.push(
        rollEchoInstance({
          echo,
          sonataId,
          sourceKind: params.sourceKind,
          sourceId: params.sourceId,
          sourceLabel: params.sourceLabel,
          rng,
        })
      );
    }
  }

  return {
    drops,
    waveplatesCost: params.claims * TACET_FIELD_WAVEPLATE_COST,
  };
}

export function executeNestRun(params: {
  sourceKind: 'nightmare-nest' | 'td-nest';
  sourceId: string;
  sourceLabel: string;
  sonataIds: readonly string[];
  echoSlugs?: readonly string[];
  claims: 1 | 2;
  echoes: readonly Echo[];
  rng?: () => number;
}): { drops: RolledEchoRecord[]; waveplatesCost: 0 } {
  const rng = params.rng ?? Math.random;
  const drops: RolledEchoRecord[] = [];

  const eligibleEchoes = resolveSourceEchoPool({
    sourceKind: params.sourceKind,
    sonataIds: params.sonataIds,
    echoes: params.echoes,
    echoSlugs: params.echoSlugs,
  });

  const activeSonataIds = params.sonataIds.filter((id) =>
    eligibleEchoes.some((echo) => echo.sonataIds.includes(id))
  );

  if (activeSonataIds.length === 0) {
    return { drops, waveplatesCost: 0 };
  }

  for (let claimIdx = 0; claimIdx < params.claims; claimIdx += 1) {
    const dropCount =
      NEST_ECHOES_MIN +
      Math.floor(rng() * (NEST_ECHOES_MAX - NEST_ECHOES_MIN + 1));

    for (let i = 0; i < dropCount; i += 1) {
      const sonataId = pickUniform(activeSonataIds, rng);
      const cost1Pool = eligibleEchoes.filter(
        (echo) => echo.cost === 1 && echo.sonataIds.includes(sonataId)
      );
      const cost3Pool = eligibleEchoes.filter(
        (echo) => echo.cost === 3 && echo.sonataIds.includes(sonataId)
      );

      let chosenPool: Echo[];
      if (cost1Pool.length > 0 && cost3Pool.length > 0) {
        chosenPool =
          rng() < TACET_FIELD_COST3_CHANCE ? cost3Pool : cost1Pool;
      } else if (cost3Pool.length > 0) {
        chosenPool = cost3Pool;
      } else {
        chosenPool = cost1Pool;
      }

      if (chosenPool.length === 0) continue;

      const echo = pickUniform(chosenPool, rng);
      drops.push(
        rollEchoInstance({
          echo,
          sonataId,
          sourceKind: params.sourceKind,
          sourceId: params.sourceId,
          sourceLabel: params.sourceLabel,
          rng,
        })
      );
    }
  }

  return {
    drops,
    waveplatesCost: 0,
  };
}

export function executeBossEchoRun(params: {
  bossEcho: Echo;
  claims: 1 | 2 | 4;
  rng?: () => number;
}): { drops: RolledEchoRecord[]; waveplatesCost: 0 } {
  const rng = params.rng ?? Math.random;
  const drops: RolledEchoRecord[] = [];

  if (isPhantomEcho(params.bossEcho) || params.bossEcho.sonataIds.length === 0) {
    return { drops, waveplatesCost: 0 };
  }

  for (let i = 0; i < params.claims; i += 1) {
    const sonataId = pickUniform(params.bossEcho.sonataIds, rng);
    drops.push(
      rollEchoInstance({
        echo: params.bossEcho,
        sonataId,
        sourceKind: 'boss',
        sourceId: params.bossEcho.id,
        sourceLabel: `${params.bossEcho.name} (Boss Drop)`,
        rng,
      })
    );
  }

  return {
    drops,
    waveplatesCost: 0,
  };
}
