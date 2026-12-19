import type {
  ConveneBannerRecord,
  ConveneInventoryItem,
  ConvenePoolState,
  ConvenePoolType,
  ConvenePullRecord,
  ConveneStateRecord,
  ConveneTideKey,
  ConveneWalletState,
} from '../../types/convene.ts';

export const HARD_PITY_5 = 80;
export const SOFT_PITY_START_5 = 66;
export const BASE_RATE_5 = 0.008;
export const HARD_PITY_4 = 10;
export const BASE_RATE_4 = 0.06;
export const ASTRITE_PER_TIDE = 160;
export const AFTERGLOW_CORAL_PER_TIDE = 8;
export const DEFAULT_BUDGET_ASTRITES = 0;

export function getFiveStarRate(nextPull: number): number {
  if (nextPull >= HARD_PITY_5) return 1;
  if (nextPull < SOFT_PITY_START_5) return BASE_RATE_5;
  if (nextPull <= 70) {
    return BASE_RATE_5 + (nextPull - 65) * 0.04;
  }
  if (nextPull <= 75) {
    return 0.208 + (nextPull - 70) * 0.08;
  }
  return Math.min(1, 0.608 + (nextPull - 75) * 0.1);
}

export function getFourStarRate(nextPull4: number): number {
  return nextPull4 >= HARD_PITY_4 ? 1 : BASE_RATE_4;
}

export function calculateCoralCashback(
  kind: 'resonator' | 'weapon',
  rarity: 3 | 4 | 5,
  copyNumber: number
): { afterglow: number; oscillated: number } {
  if (rarity === 3) {
    return { afterglow: 0, oscillated: 15 };
  }
  if (kind === 'weapon') {
    return { afterglow: rarity === 5 ? 15 : 3, oscillated: 0 };
  }
  if (copyNumber <= 1) {
    return { afterglow: 0, oscillated: 0 };
  }
  if (rarity === 4) {
    return { afterglow: copyNumber <= 7 ? 3 : 8, oscillated: 0 };
  }
  return { afterglow: copyNumber <= 7 ? 15 : 40, oscillated: 0 };
}

export function getPoolTideKey(poolType: ConvenePoolType): ConveneTideKey {
  if (poolType === 'featured-resonator') return 'radiantTides';
  if (poolType === 'featured-weapon') return 'forgingTides';
  return 'lustrousTides';
}

export function getPoolTideLabel(poolType: ConvenePoolType): string {
  if (poolType === 'featured-resonator') return 'Radiant Tide';
  if (poolType === 'featured-weapon') return 'Forging Tide';
  return 'Lustrous Tide';
}

export function getSpentTideField(
  tideKey: ConveneTideKey
): 'spentRadiantTides' | 'spentForgingTides' | 'spentLustrousTides' {
  if (tideKey === 'radiantTides') return 'spentRadiantTides';
  if (tideKey === 'forgingTides') return 'spentForgingTides';
  return 'spentLustrousTides';
}

export function createEmptyPoolState(
  poolType: ConvenePoolType,
  nowIso: string = new Date().toISOString()
): ConvenePoolState {
  return {
    poolType,
    pity5: 0,
    pity4: 0,
    guaranteed5: false,
    guaranteed4: false,
    totalPulls: 0,
    fiveStarCount: 0,
    fourStarCount: 0,
    won5050Count: 0,
    lost5050Count: 0,
    selectedTargetId: poolType === 'standard-weapon' ? '21020015' : undefined,
    updatedAt: nowIso,
  };
}

export function createDefaultWallet(): ConveneWalletState {
  return {
    astrites: DEFAULT_BUDGET_ASTRITES,
    radiantTides: 0,
    forgingTides: 0,
    lustrousTides: 0,
    afterglowCoral: 0,
    oscillatedCoral: 0,
    spentAstrites: 0,
    spentRadiantTides: 0,
    spentForgingTides: 0,
    spentLustrousTides: 0,
    earnedAfterglowCoral: 0,
    earnedOscillatedCoral: 0,
  };
}

export function createDefaultConveneState(): ConveneStateRecord {
  const nowIso = new Date().toISOString();
  return {
    id: 'default',
    mode: 'sandbox',
    skipAnimation: false,
    wallet: createDefaultWallet(),
    pools: {
      'featured-resonator': createEmptyPoolState('featured-resonator', nowIso),
      'featured-weapon': createEmptyPoolState('featured-weapon', nowIso),
      'standard-resonator': createEmptyPoolState('standard-resonator', nowIso),
      'standard-weapon': createEmptyPoolState('standard-weapon', nowIso),
    },
    updatedAt: nowIso,
  };
}

export function canAffordPulls(
  wallet: ConveneWalletState,
  poolType: ConvenePoolType,
  count: 1 | 10
): {
  canAfford: boolean;
  tidesUsed: number;
  astritesUsed: number;
  deficitPulls: number;
} {
  const tideKey = getPoolTideKey(poolType);
  const availableTides = Math.max(0, Math.floor(wallet[tideKey]));
  const astritePulls = Math.floor(Math.max(0, wallet.astrites) / ASTRITE_PER_TIDE);
  const totalPullsAvailable = availableTides + astritePulls;

  const tidesUsed = Math.min(availableTides, count);
  const remaining = count - tidesUsed;
  const astritesUsed = remaining * ASTRITE_PER_TIDE;

  return {
    canAfford: totalPullsAvailable >= count,
    tidesUsed,
    astritesUsed,
    deficitPulls: Math.max(0, count - totalPullsAvailable),
  };
}

function pickUniform<T>(items: readonly T[]): T {
  const idx = Math.floor(Math.random() * items.length);
  return items[idx];
}

export interface ExecuteConveneParams {
  state: ConveneStateRecord;
  banner: ConveneBannerRecord;
  count: 1 | 10;
  activeTargetId?: string;
  inventoryMap: Map<string, ConveneInventoryItem>;
  itemNameLookup: (kind: 'resonator' | 'weapon', id: string) => string;
  startPullNumber: number;
  nowIso?: string;
}

export interface ExecuteConveneResult {
  nextState: ConveneStateRecord;
  newPulls: ConvenePullRecord[];
  updatedInventoryItems: ConveneInventoryItem[];
}

export function executeConveneBatch(
  params: ExecuteConveneParams
): ExecuteConveneResult {
  const {
    state,
    banner,
    count,
    activeTargetId,
    inventoryMap,
    itemNameLookup,
    startPullNumber,
  } = params;
  const nowIso = params.nowIso ?? new Date().toISOString();
  const poolType = banner.poolType;
  const tideKey = getPoolTideKey(poolType);
  const spentTideKey = getSpentTideField(tideKey);

  const nextWallet: ConveneWalletState = { ...state.wallet };

  if (state.mode === 'budget') {
    const affordability = canAffordPulls(nextWallet, poolType, count);
    if (!affordability.canAfford) {
      throw new Error(
        `Insufficient balance for ${count}x Convene (short ${affordability.deficitPulls} pull${
          affordability.deficitPulls === 1 ? '' : 's'
        }).`
      );
    }
    nextWallet[tideKey] = Math.max(0, nextWallet[tideKey] - affordability.tidesUsed);
    nextWallet.astrites = Math.max(0, nextWallet.astrites - affordability.astritesUsed);
    nextWallet[spentTideKey] += affordability.tidesUsed;
    nextWallet.spentAstrites += affordability.astritesUsed;
  } else {
    nextWallet[spentTideKey] += count;
    nextWallet.spentAstrites += count * ASTRITE_PER_TIDE;
  }

  const prevPool = state.pools[poolType] ?? createEmptyPoolState(poolType, nowIso);
  const nextPool: ConvenePoolState = { ...prevPool, updatedAt: nowIso };
  const workingInventory = new Map<string, ConveneInventoryItem>();
  for (const [k, v] of inventoryMap.entries()) {
    workingInventory.set(k, { ...v });
  }
  const touchedKeys = new Set<string>();
  const newPulls: ConvenePullRecord[] = [];

  const resolvedTarget5 =
    activeTargetId && banner.featuredFiveStarIds.includes(activeTargetId)
      ? activeTargetId
      : banner.featuredFiveStarIds[0] ?? banner.standardFiveStarIds[0];

  const offBannerFourPool: Array<{ id: string; kind: 'resonator' | 'weapon' }> = [
    ...banner.offBannerFourStarResonatorIds.map((id) => ({
      id,
      kind: 'resonator' as const,
    })),
    ...banner.offBannerFourStarWeaponIds.map((id) => ({
      id,
      kind: 'weapon' as const,
    })),
  ];

  const isLimited =
    poolType === 'featured-resonator' || poolType === 'featured-weapon';

  for (let i = 0; i < count; i++) {
    const nextPull5 = nextPool.pity5 + 1;
    const nextPull4 = nextPool.pity4 + 1;
    const roll = Math.random();
    const rate5 = getFiveStarRate(nextPull5);
    const rate4 = getFourStarRate(nextPull4);

    let rarity: 3 | 4 | 5 = 3;
    let itemId = '';
    let itemKind: 'resonator' | 'weapon' = 'weapon';
    let pityUsed = nextPull5;
    let wasFeatured = false;
    let wasGuaranteed = false;
    let won5050: boolean | undefined;

    if (roll < rate5) {
      rarity = 5;
      pityUsed = nextPull5;
      nextPool.pity5 = 0;
      // 4-star pity increments when interrupted by 5-star so deferred guarantee triggers next non-5-star pull
      nextPool.pity4 = nextPull4;
      nextPool.fiveStarCount += 1;

      if (poolType === 'featured-resonator') {
        itemKind = 'resonator';
        wasGuaranteed = nextPool.guaranteed5;
        if (wasGuaranteed || Math.random() < 0.5) {
          itemId = resolvedTarget5;
          wasFeatured = true;
          nextPool.guaranteed5 = false;
          if (!wasGuaranteed) {
            won5050 = true;
            nextPool.won5050Count += 1;
          }
        } else {
          itemId = pickUniform(banner.standardFiveStarIds);
          wasFeatured = false;
          won5050 = false;
          nextPool.guaranteed5 = true;
          nextPool.lost5050Count += 1;
        }
      } else if (poolType === 'featured-weapon') {
        itemKind = 'weapon';
        itemId = resolvedTarget5;
        wasFeatured = true;
        wasGuaranteed = true;
        nextPool.guaranteed5 = false;
      } else if (poolType === 'standard-weapon') {
        itemKind = 'weapon';
        itemId = resolvedTarget5;
        wasFeatured = true;
        wasGuaranteed = true;
        nextPool.guaranteed5 = false;
      } else {
        itemKind = 'resonator';
        itemId = pickUniform(banner.standardFiveStarIds);
        wasFeatured = false;
        wasGuaranteed = false;
      }
    } else if (roll < rate5 + rate4) {
      rarity = 4;
      pityUsed = nextPull4;
      nextPool.pity5 = nextPull5;
      nextPool.pity4 = 0;
      nextPool.fourStarCount += 1;

      if (isLimited && banner.featuredFourStarIds.length > 0) {
        wasGuaranteed = nextPool.guaranteed4;
        if (wasGuaranteed || Math.random() < 0.5) {
          itemId = pickUniform(banner.featuredFourStarIds);
          itemKind = banner.featuredFourStarKind;
          wasFeatured = true;
          nextPool.guaranteed4 = false;
        } else {
          const picked =
            offBannerFourPool.length > 0
              ? pickUniform(offBannerFourPool)
              : {
                  id: pickUniform(banner.featuredFourStarIds),
                  kind: banner.featuredFourStarKind,
                };
          itemId = picked.id;
          itemKind = picked.kind;
          wasFeatured = false;
          nextPool.guaranteed4 = true;
        }
      } else {
        const picked =
          offBannerFourPool.length > 0
            ? pickUniform(offBannerFourPool)
            : { id: '1402', kind: 'resonator' as const };
        itemId = picked.id;
        itemKind = picked.kind;
        wasFeatured = false;
        wasGuaranteed = false;
      }
    } else {
      rarity = 3;
      pityUsed = nextPull5;
      nextPool.pity5 = nextPull5;
      nextPool.pity4 = nextPull4;
      itemKind = 'weapon';
      itemId =
        banner.threeStarWeaponIds.length > 0
          ? pickUniform(banner.threeStarWeaponIds)
          : '21010013';
    }

    nextPool.totalPulls += 1;

    const itemKey = `${itemKind}:${itemId}`;
    const existingInv = workingInventory.get(itemKey);
    const copyNumber = (existingInv?.count ?? 0) + 1;
    workingInventory.set(itemKey, {
      itemKey,
      itemId,
      itemKind,
      rarity,
      count: copyNumber,
      firstObtainedAt: existingInv?.firstObtainedAt ?? nowIso,
      lastObtainedAt: nowIso,
    });
    touchedKeys.add(itemKey);

    const coral = calculateCoralCashback(itemKind, rarity, copyNumber);
    nextWallet.afterglowCoral += coral.afterglow;
    nextWallet.oscillatedCoral += coral.oscillated;
    nextWallet.earnedAfterglowCoral += coral.afterglow;
    nextWallet.earnedOscillatedCoral += coral.oscillated;

    const pullNumber = startPullNumber + i + 1;
    newPulls.push({
      id: `${nowIso}-${pullNumber}-${Math.random().toString(36).slice(2, 8)}`,
      pullNumber,
      poolType,
      bannerId: banner.id,
      bannerTitle: banner.title,
      bannerVersion: banner.version,
      itemId,
      itemKind,
      itemName: itemNameLookup(itemKind, itemId),
      rarity,
      pityUsed,
      wasFeatured,
      wasGuaranteed,
      ...(won5050 !== undefined ? { won5050 } : {}),
      afterglowCoral: coral.afterglow,
      oscillatedCoral: coral.oscillated,
      copyNumber,
      timestamp: nowIso,
    });
  }

  const nextState: ConveneStateRecord = {
    ...state,
    wallet: nextWallet,
    pools: {
      ...state.pools,
      [poolType]: nextPool,
    },
    updatedAt: nowIso,
  };

  const updatedInventoryItems = [...touchedKeys]
    .map((key) => workingInventory.get(key))
    .filter((item): item is ConveneInventoryItem => item !== undefined);

  return {
    nextState,
    newPulls,
    updatedInventoryItems,
  };
}
