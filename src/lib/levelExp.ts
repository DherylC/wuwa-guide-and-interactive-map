import type {
  AscensionMaterial,
  AscensionStage,
  Rarity,
  Resonator,
  ResonatorLevelStats,
  Weapon,
  WeaponLevelStats,
} from '../types/game.ts';

export const LEVEL_STOPS: number[] = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90];

// Cumulative Resonator EXP required from Lv.1 to each 10-level stop
const RESONATOR_CUMULATIVE_EXP: Record<number, number> = {
  1: 0,
  10: 8400,
  20: 41000,
  30: 109400,
  40: 215800,
  50: 368400,
  60: 579200,
  70: 874200,
  80: 1320000,
  90: 2437200,
};

// Cumulative Weapon EXP required from Lv.1 to each 10-level stop (5★ baseline; 4★ is ~0.8x, 3★ is ~0.6x)
const WEAPON_CUMULATIVE_EXP_5STAR: Record<number, number> = {
  1: 0,
  10: 7800,
  20: 36800,
  30: 98500,
  40: 194200,
  50: 332600,
  60: 526400,
  70: 798200,
  80: 1212000,
  90: 2238000,
};

export interface LevelCostSummary {
  totalExp: number;
  premiumUnitCount: number;
  levelingShellCredits: number;
  ascensionShellCredits: number;
  totalShellCredits: number;
  materials: AscensionMaterial[];
}

function interpolateCumulativeExp(table: Record<number, number>, level: number): number {
  if (table[level] !== undefined) {
    return table[level];
  }
  for (let i = 0; i < LEVEL_STOPS.length - 1; i += 1) {
    const lo = LEVEL_STOPS[i];
    const hi = LEVEL_STOPS[i + 1];
    if (level > lo && level < hi) {
      const t = (level - lo) / (hi - lo);
      return Math.round(table[lo] + (table[hi] - table[lo]) * t);
    }
  }
  return 0;
}

function interpolateFormattedStat(lowerRaw: string, upperRaw: string, ratio: number): string {
  const lowerMatch = lowerRaw.trim().match(/^([+-]?\d+(?:\.\d+)?)(.*)$/);
  const upperMatch = upperRaw.trim().match(/^([+-]?\d+(?:\.\d+)?)(.*)$/);
  if (!lowerMatch || !upperMatch) {
    return ratio >= 0.5 ? upperRaw : lowerRaw;
  }
  const loNum = parseFloat(lowerMatch[1]);
  const hiNum = parseFloat(upperMatch[1]);
  if (!Number.isFinite(loNum) || !Number.isFinite(hiNum)) {
    return ratio >= 0.5 ? upperRaw : lowerRaw;
  }
  const loDec = lowerMatch[1].includes('.') ? lowerMatch[1].split('.')[1].length : 0;
  const hiDec = upperMatch[1].includes('.') ? upperMatch[1].split('.')[1].length : 0;
  const decimals = Math.max(loDec, hiDec);
  const val = loNum + (hiNum - loNum) * ratio;
  const suffix = upperMatch[2] || lowerMatch[2] || '';
  return `${val.toFixed(decimals)}${suffix}`;
}

export function resolveResonatorStatsAtLevel(
  resonator: Resonator,
  level: number
): ResonatorLevelStats {
  const clamped = Math.min(90, Math.max(1, Math.round(level)));
  const exact = resonator.levelStats.find((s) => s.level === clamped);
  if (exact) return exact;

  const sorted = [...resonator.levelStats].sort((a, b) => a.level - b.level);
  if (sorted.length === 0) {
    return {
      level: clamped,
      hp: resonator.baseStats.hp,
      atk: resonator.baseStats.atk,
      def: resonator.baseStats.def,
    };
  }
  if (clamped <= sorted[0].level) return sorted[0];
  const last = sorted[sorted.length - 1];
  if (clamped >= last.level) return last;

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (clamped >= lo.level && clamped <= hi.level) {
      const span = hi.level - lo.level;
      const ratio = span > 0 ? (clamped - lo.level) / span : 0;
      return {
        level: clamped,
        hp: Math.round(lo.hp + (hi.hp - lo.hp) * ratio),
        atk: Math.round(lo.atk + (hi.atk - lo.atk) * ratio),
        def: Math.round(lo.def + (hi.def - lo.def) * ratio),
      };
    }
  }
  return last;
}

export function resolveWeaponStatsAtLevel(
  weapon: Weapon,
  level: number
): WeaponLevelStats {
  const clamped = Math.min(90, Math.max(1, Math.round(level)));
  const exact = weapon.levelStats.find((s) => s.level === clamped);
  if (exact) return exact;

  const sorted = [...weapon.levelStats].sort((a, b) => a.level - b.level);
  if (sorted.length === 0) {
    return {
      level: clamped,
      baseAtk: weapon.baseAtk,
      substatValue: weapon.substatValue,
    };
  }
  if (clamped <= sorted[0].level) return sorted[0];
  const last = sorted[sorted.length - 1];
  if (clamped >= last.level) return last;

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (clamped >= lo.level && clamped <= hi.level) {
      const span = hi.level - lo.level;
      const ratio = span > 0 ? (clamped - lo.level) / span : 0;
      return {
        level: clamped,
        baseAtk: Math.round(lo.baseAtk + (hi.baseAtk - lo.baseAtk) * ratio),
        substatValue: interpolateFormattedStat(lo.substatValue, hi.substatValue, ratio),
      };
    }
  }
  return last;
}

export function computeLevelCosts(
  kind: 'resonator' | 'weapon',
  targetLevel: number,
  rarity: Rarity,
  ascensions: AscensionStage[]
): LevelCostSummary {
  const clamped = Math.min(90, Math.max(1, targetLevel));

  let totalExp = 0;
  if (kind === 'resonator') {
    totalExp = interpolateCumulativeExp(RESONATOR_CUMULATIVE_EXP, clamped);
  } else {
    const base = interpolateCumulativeExp(WEAPON_CUMULATIVE_EXP_5STAR, clamped);
    const scale = rarity === 5 ? 1 : rarity === 4 ? 0.8 : rarity === 3 ? 0.6 : 0.45;
    totalExp = Math.round(base * scale);
  }

  // 20,000 EXP per Premium Resonance Potion / Premium Energy Core
  const premiumUnitCount = Math.ceil(totalExp / 20000);
  // 0.35 Shell Credit per EXP point (official WuWa ratio)
  const levelingShellCredits = Math.round(totalExp * 0.35);

  // Aggregate ascension stages unlocked to reach targetLevel
  let ascensionShellCredits = 0;
  const matMap = new Map<string, AscensionMaterial>();

  for (const stage of ascensions) {
    // Stage with maxLevel=40 is the Lv.20->40 breakthrough, needed when targetLevel > 20
    const prevCap = stage.rank === 0 ? 1 : stage.rank === 1 ? 20 : stage.rank === 2 ? 40 : stage.rank === 3 ? 50 : stage.rank === 4 ? 60 : stage.rank === 5 ? 70 : 80;
    if (stage.rank > 0 && clamped > prevCap) {
      ascensionShellCredits += stage.shellCredits;
      for (const mat of stage.materials) {
        const existing = matMap.get(mat.itemId);
        if (existing) {
          existing.count += mat.count;
        } else {
          matMap.set(mat.itemId, { ...mat });
        }
      }
    }
  }

  return {
    totalExp,
    premiumUnitCount,
    levelingShellCredits,
    ascensionShellCredits,
    totalShellCredits: levelingShellCredits + ascensionShellCredits,
    materials: Array.from(matMap.values()).sort((a, b) => b.rarity - a.rarity || b.count - a.count),
  };
}
