import { useCallback, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import type {
  ConveneBannerRecord,
  ConveneInventoryItem,
  ConveneMode,
  ConvenePoolType,
  ConvenePullRecord,
  ConveneStateRecord,
  ConveneTideKey,
  ConveneWalletState,
} from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import {
  AFTERGLOW_CORAL_PER_TIDE,
  ASTRITE_PER_TIDE,
  createDefaultConveneState,
  createEmptyPoolState,
  executeConveneBatch,
} from './conveneEngine.ts';

export interface ConveneStoreResult {
  ready: boolean;
  banners: ConveneBannerRecord[];
  state: ConveneStateRecord;
  history: ConvenePullRecord[];
  inventory: ConveneInventoryItem[];
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
  runPulls: (
    banner: ConveneBannerRecord,
    count: 1 | 10,
    activeTargetId?: string
  ) => Promise<ConvenePullRecord[]>;
  setMode: (mode: ConveneMode) => Promise<void>;
  setSkipAnimation: (skip: boolean) => Promise<void>;
  setPoolTarget: (poolType: ConvenePoolType, targetId: string) => Promise<void>;
  updateWallet: (partial: Partial<ConveneWalletState>) => Promise<void>;
  convertCoralToTide: (tideKey: ConveneTideKey, tidesCount: number) => Promise<void>;
  convertAstriteToTide: (tideKey: ConveneTideKey, tidesCount: number) => Promise<void>;
  resetPool: (poolType: ConvenePoolType) => Promise<void>;
  resetHistory: () => Promise<void>;
  resetInventory: () => Promise<void>;
  resetAll: () => Promise<void>;
}

export function useConveneStore(): ConveneStoreResult {
  const { showBeta } = useBetaMode();

  const rawBanners = useLiveQuery(() => db.conveneBanners.orderBy('sortOrder').toArray(), []);
  const savedState = useLiveQuery(() => db.conveneState.get('default'), []);
  const rawHistory = useLiveQuery(
    () => db.conveneHistory.orderBy('timestamp').reverse().toArray(),
    []
  );
  const rawInventory = useLiveQuery(() => db.conveneInventory.toArray(), []);
  const rawResonators = useLiveQuery(() => db.resonators.toArray(), []);
  const rawWeapons = useLiveQuery(() => db.weapons.toArray(), []);
  const icons = useLiveQuery(() => db.icons.get('current'), []);

  const ready =
    rawBanners !== undefined &&
    rawResonators !== undefined &&
    rawWeapons !== undefined;

  const banners = useMemo(
    () => filterBetaVisible(rawBanners ?? [], showBeta),
    [rawBanners, showBeta]
  );

  const state = useMemo(
    () => savedState ?? createDefaultConveneState(),
    [savedState]
  );

  const history = rawHistory ?? [];
  const inventory = rawInventory ?? [];

  const resonatorById = useMemo(
    () => new Map((rawResonators ?? []).map((r) => [r.id, r])),
    [rawResonators]
  );

  const weaponById = useMemo(
    () => new Map((rawWeapons ?? []).map((w) => [w.id, w])),
    [rawWeapons]
  );

  const getEffectiveState = useCallback(async (): Promise<ConveneStateRecord> => {
    const current = await db.conveneState.get('default');
    return current ?? createDefaultConveneState();
  }, []);

  const runPulls = useCallback(
    async (
      banner: ConveneBannerRecord,
      count: 1 | 10,
      activeTargetId?: string
    ): Promise<ConvenePullRecord[]> => {
      const currentResonators = await db.resonators.toArray();
      const currentWeapons = await db.weapons.toArray();
      const resMap = new Map(currentResonators.map((r) => [r.id, r.name]));
      const weapMap = new Map(currentWeapons.map((w) => [w.id, w.name]));

      let createdPulls: ConvenePullRecord[] = [];

      await db.transaction(
        'rw',
        [db.conveneState, db.conveneHistory, db.conveneInventory],
        async () => {
          const currentState = await getEffectiveState();
          const existingInv = await db.conveneInventory.toArray();
          const invMap = new Map(existingInv.map((item) => [item.itemKey, item]));
          const totalExistingPulls = await db.conveneHistory.count();

          const { nextState, newPulls, updatedInventoryItems } = executeConveneBatch({
            state: currentState,
            banner,
            count,
            activeTargetId,
            inventoryMap: invMap,
            itemNameLookup: (kind, id) =>
              (kind === 'resonator' ? resMap.get(id) : weapMap.get(id)) ?? id,
            startPullNumber: totalExistingPulls,
          });

          await db.conveneState.put(nextState);
          await db.conveneHistory.bulkPut(newPulls);
          await db.conveneInventory.bulkPut(updatedInventoryItems);
          createdPulls = newPulls;
        }
      );

      return createdPulls;
    },
    [getEffectiveState]
  );

  const setMode = useCallback(
    async (mode: ConveneMode) => {
      const current = await getEffectiveState();
      await db.conveneState.put({
        ...current,
        mode,
        updatedAt: new Date().toISOString(),
      });
    },
    [getEffectiveState]
  );

  const setSkipAnimation = useCallback(
    async (skipAnimation: boolean) => {
      const current = await getEffectiveState();
      await db.conveneState.put({
        ...current,
        skipAnimation,
        updatedAt: new Date().toISOString(),
      });
    },
    [getEffectiveState]
  );

  const setPoolTarget = useCallback(
    async (poolType: ConvenePoolType, targetId: string) => {
      const current = await getEffectiveState();
      const nowIso = new Date().toISOString();
      const pool = current.pools[poolType] ?? createEmptyPoolState(poolType, nowIso);
      await db.conveneState.put({
        ...current,
        pools: {
          ...current.pools,
          [poolType]: {
            ...pool,
            selectedTargetId: targetId,
            updatedAt: nowIso,
          },
        },
        updatedAt: nowIso,
      });
    },
    [getEffectiveState]
  );

  const updateWallet = useCallback(
    async (partial: Partial<ConveneWalletState>) => {
      const current = await getEffectiveState();
      await db.conveneState.put({
        ...current,
        wallet: {
          ...current.wallet,
          ...partial,
        },
        updatedAt: new Date().toISOString(),
      });
    },
    [getEffectiveState]
  );

  const convertCoralToTide = useCallback(
    async (tideKey: ConveneTideKey, tidesCount: number) => {
      if (tidesCount <= 0) return;
      const current = await getEffectiveState();
      const maxAffordable = Math.floor(
        current.wallet.afterglowCoral / AFTERGLOW_CORAL_PER_TIDE
      );
      const qty = Math.min(tidesCount, maxAffordable);
      if (qty <= 0) return;
      await db.conveneState.put({
        ...current,
        wallet: {
          ...current.wallet,
          afterglowCoral:
            current.wallet.afterglowCoral - qty * AFTERGLOW_CORAL_PER_TIDE,
          [tideKey]: current.wallet[tideKey] + qty,
        },
        updatedAt: new Date().toISOString(),
      });
    },
    [getEffectiveState]
  );

  const convertAstriteToTide = useCallback(
    async (tideKey: ConveneTideKey, tidesCount: number) => {
      if (tidesCount <= 0) return;
      const current = await getEffectiveState();
      const maxAffordable = Math.floor(current.wallet.astrites / ASTRITE_PER_TIDE);
      const qty = Math.min(tidesCount, maxAffordable);
      if (qty <= 0) return;
      await db.conveneState.put({
        ...current,
        wallet: {
          ...current.wallet,
          astrites: current.wallet.astrites - qty * ASTRITE_PER_TIDE,
          [tideKey]: current.wallet[tideKey] + qty,
        },
        updatedAt: new Date().toISOString(),
      });
    },
    [getEffectiveState]
  );

  const resetPool = useCallback(
    async (poolType: ConvenePoolType) => {
      const current = await getEffectiveState();
      const nowIso = new Date().toISOString();
      await db.conveneState.put({
        ...current,
        pools: {
          ...current.pools,
          [poolType]: createEmptyPoolState(poolType, nowIso),
        },
        updatedAt: nowIso,
      });
    },
    [getEffectiveState]
  );

  const resetHistory = useCallback(async () => {
    await db.conveneHistory.clear();
  }, []);

  const resetInventory = useCallback(async () => {
    await db.conveneInventory.clear();
  }, []);

  const resetAll = useCallback(async () => {
    await db.transaction(
      'rw',
      [db.conveneState, db.conveneHistory, db.conveneInventory],
      async () => {
        await Promise.all([
          db.conveneState.put(createDefaultConveneState()),
          db.conveneHistory.clear(),
          db.conveneInventory.clear(),
        ]);
      }
    );
  }, []);

  return {
    ready,
    banners,
    state,
    history,
    inventory,
    resonatorById,
    weaponById,
    icons,
    runPulls,
    setMode,
    setSkipAnimation,
    setPoolTarget,
    updateWallet,
    convertCoralToTide,
    convertAstriteToTide,
    resetPool,
    resetHistory,
    resetInventory,
    resetAll,
  };
}
