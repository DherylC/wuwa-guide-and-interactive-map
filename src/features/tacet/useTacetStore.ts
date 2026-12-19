import { useCallback, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import type { Echo, SonataSet } from '../../types/game.ts';
import type {
  RolledEchoRecord,
  TacetFieldDef,
  TacetNestDef,
  TacetSourceKind,
  TacetStateRecord,
} from '../../types/tacet.ts';
import {
  getAvailableNightmareNests,
  getAvailableTacetFields,
  getAvailableTdNests,
  getBossEchoes,
  getFarmableCustomSonataSets,
  isPhantomEcho,
} from './tacetCatalog.ts';
import { createDefaultTacetState } from './tacetEngine.ts';

export interface TacetStoreValue {
  isLoading: boolean;
  allVisibleEchoes: Echo[];
  echoes: Echo[];
  echoMap: Map<string, Echo>;
  sonataSets: SonataSet[];
  sonataMap: Map<string, SonataSet>;
  availableFields: TacetFieldDef[];
  customSonataSets: SonataSet[];
  nightmareNests: TacetNestDef[];
  tdNests: TacetNestDef[];
  bossEchoes: Echo[];
  tacetState: TacetStateRecord;
  keptEchoes: RolledEchoRecord[];
  recordRunTelemetry: (params: {
    sourceKind: TacetSourceKind;
    claims: number;
    waveplatesCost: number;
    rolledCount: number;
  }) => Promise<void>;
  keepEcho: (echo: RolledEchoRecord) => Promise<void>;
  keepManyEchoes: (echoes: readonly RolledEchoRecord[]) => Promise<void>;
  discardEcho: (id: string, decrementKeptCounter?: boolean) => Promise<void>;
  clearAllKeptEchoes: () => Promise<void>;
  resetTelemetry: () => Promise<void>;
}

export function useTacetStore(): TacetStoreValue {
  const { showBeta } = useBetaMode();

  const rawEchoes = useLiveQuery(() => db.echoes.toArray(), []);
  const rawSonataSets = useLiveQuery(() => db.sonataSets.toArray(), []);
  const syncedCatalog = useLiveQuery(() => db.tacetCatalog.get('current'), []);
  const storedState = useLiveQuery(() => db.tacetState.get('default'), []);
  const storedKeptEchoes = useLiveQuery(
    () => db.tacetKeptEchoes.orderBy('rolledAt').reverse().toArray(),
    []
  );

  const allVisibleEchoes = useMemo(
    () => filterBetaVisible(rawEchoes ?? [], showBeta),
    [rawEchoes, showBeta]
  );

  const echoes = useMemo(
    () => allVisibleEchoes.filter((echo) => !isPhantomEcho(echo)),
    [allVisibleEchoes]
  );

  const echoMap = useMemo(() => {
    const map = new Map<string, Echo>();
    for (const echo of allVisibleEchoes) {
      map.set(echo.id, echo);
    }
    return map;
  }, [allVisibleEchoes]);

  const sonataSets = useMemo(
    () => filterBetaVisible(rawSonataSets ?? [], showBeta),
    [rawSonataSets, showBeta]
  );

  const sonataMap = useMemo(() => {
    const map = new Map<string, SonataSet>();
    for (const set of sonataSets) {
      map.set(set.id, set);
    }
    return map;
  }, [sonataSets]);

  const availableFields = useMemo(
    () => getAvailableTacetFields(sonataMap, echoes, syncedCatalog?.fields),
    [sonataMap, echoes, syncedCatalog?.fields]
  );

  const customSonataSets = useMemo(
    () => getFarmableCustomSonataSets(sonataSets, echoes),
    [sonataSets, echoes]
  );

  const nightmareNests = useMemo(
    () =>
      getAvailableNightmareNests(
        sonataMap,
        echoes,
        syncedCatalog?.nightmareNests
      ),
    [sonataMap, echoes, syncedCatalog?.nightmareNests]
  );

  const tdNests = useMemo(
    () => getAvailableTdNests(sonataMap, echoes, syncedCatalog?.tdNests),
    [sonataMap, echoes, syncedCatalog?.tdNests]
  );

  const bossEchoes = useMemo(() => getBossEchoes(echoes), [echoes]);

  const tacetState = useMemo(
    () => storedState ?? createDefaultTacetState(),
    [storedState]
  );

  const keptEchoes = useMemo(() => storedKeptEchoes ?? [], [storedKeptEchoes]);

  const recordRunTelemetry = useCallback(
    async (params: {
      sourceKind: TacetSourceKind;
      claims: number;
      waveplatesCost: number;
      rolledCount: number;
    }) => {
      await db.transaction('rw', [db.tacetState], async () => {
        const current =
          (await db.tacetState.get('default')) ?? createDefaultTacetState();
        const isBoss = params.sourceKind === 'boss';
        const next: TacetStateRecord = {
          ...current,
          totalFieldRuns: current.totalFieldRuns + (isBoss ? 0 : params.claims),
          totalBossRuns: current.totalBossRuns + (isBoss ? params.claims : 0),
          totalWaveplatesSpent:
            current.totalWaveplatesSpent + params.waveplatesCost,
          totalEchoesRolled: current.totalEchoesRolled + params.rolledCount,
          updatedAt: new Date().toISOString(),
        };
        await db.tacetState.put(next);
      });
    },
    []
  );

  const keepEcho = useCallback(async (echo: RolledEchoRecord) => {
    await db.transaction('rw', [db.tacetState, db.tacetKeptEchoes], async () => {
      const existing = await db.tacetKeptEchoes.get(echo.id);
      await db.tacetKeptEchoes.put(echo);
      if (!existing) {
        const current =
          (await db.tacetState.get('default')) ?? createDefaultTacetState();
        await db.tacetState.put({
          ...current,
          totalEchoesKept: current.totalEchoesKept + 1,
          updatedAt: new Date().toISOString(),
        });
      }
    });
  }, []);

  const keepManyEchoes = useCallback(
    async (batch: readonly RolledEchoRecord[]) => {
      if (batch.length === 0) return;
      await db.transaction(
        'rw',
        [db.tacetState, db.tacetKeptEchoes],
        async () => {
          const existingRecords = await db.tacetKeptEchoes.bulkGet(
            batch.map((item) => item.id)
          );
          let newlyAdded = 0;
          for (const rec of existingRecords) {
            if (!rec) newlyAdded += 1;
          }
          await db.tacetKeptEchoes.bulkPut([...batch]);
          if (newlyAdded > 0) {
            const current =
              (await db.tacetState.get('default')) ?? createDefaultTacetState();
            await db.tacetState.put({
              ...current,
              totalEchoesKept: current.totalEchoesKept + newlyAdded,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      );
    },
    []
  );

  const discardEcho = useCallback(
    async (id: string, decrementKeptCounter = false) => {
      await db.transaction(
        'rw',
        [db.tacetState, db.tacetKeptEchoes],
        async () => {
          const existing = await db.tacetKeptEchoes.get(id);
          if (!existing) return;
          await db.tacetKeptEchoes.delete(id);
          if (decrementKeptCounter) {
            const current =
              (await db.tacetState.get('default')) ?? createDefaultTacetState();
            await db.tacetState.put({
              ...current,
              totalEchoesKept: Math.max(0, current.totalEchoesKept - 1),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      );
    },
    []
  );

  const clearAllKeptEchoes = useCallback(async () => {
    await db.tacetKeptEchoes.clear();
  }, []);

  const resetTelemetry = useCallback(async () => {
    await db.tacetState.put(createDefaultTacetState());
  }, []);

  return {
    isLoading: rawEchoes === undefined || rawSonataSets === undefined,
    allVisibleEchoes,
    echoes,
    echoMap,
    sonataSets,
    sonataMap,
    availableFields,
    customSonataSets,
    nightmareNests,
    tdNests,
    bossEchoes,
    tacetState,
    keptEchoes,
    recordRunTelemetry,
    keepEcho,
    keepManyEchoes,
    discardEcho,
    clearAllKeptEchoes,
    resetTelemetry,
  };
}
