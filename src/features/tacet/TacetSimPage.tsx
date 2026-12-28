import { useCallback, useState } from 'react';
import { Info } from '@phosphor-icons/react';
import { SonataSetModal } from '../../components/ui/SonataSetModal.tsx';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';
import type { RolledEchoRecord } from '../../types/tacet.ts';
import { BossEchoSection } from './BossEchoSection.tsx';
import { KeptEchoBagPanel } from './KeptEchoBagPanel.tsx';
import { TacetDropModal } from './TacetDropModal.tsx';
import {
  type EchoDropDecision,
  TacetEchoInspectorModal,
} from './TacetEchoInspectorModal.tsx';
import { TacetFieldSection, type TacetRunRequest } from './TacetFieldSection.tsx';
import { TacetPossibleEchoesModal } from './TacetPossibleEchoesModal.tsx';
import { TacetRatesModal } from './TacetRatesModal.tsx';
import {
  executeBossEchoRun,
  executeNestRun,
  executeTacetFieldRun,
} from './tacetEngine.ts';
import { useTacetStore } from './useTacetStore.ts';

type ActiveRunTrigger =
  | { kind: 'boss'; bossEcho: Echo; claims: 1 | 2 | 4 }
  | { kind: 'field'; request: TacetRunRequest };

interface ActiveDropSession {
  sourceLabel: string;
  claimsLabel: string;
  drops: RolledEchoRecord[];
  decisions: Record<string, EchoDropDecision>;
  viewedIds: Record<string, true>;
  trigger: ActiveRunTrigger;
}

interface InspectedEchoState {
  echo: RolledEchoRecord;
  mode: 'drop' | 'bag';
}

function findNextUnviewedDrop(
  drops: readonly RolledEchoRecord[],
  currentEchoId: string,
  viewedIds: Record<string, true>,
  decisions: Record<string, EchoDropDecision>
): RolledEchoRecord | null {
  if (drops.length === 0) return null;
  const currentIdx = drops.findIndex((d) => d.id === currentEchoId);
  const startIdx = currentIdx >= 0 ? currentIdx + 1 : 0;

  for (let offset = 0; offset < drops.length; offset += 1) {
    const candidate = drops[(startIdx + offset) % drops.length];
    if (candidate.id === currentEchoId) continue;
    const isUnviewed = !viewedIds[candidate.id];
    const isUndecided =
      (decisions[candidate.id] ?? 'undecided') === 'undecided';
    if (isUnviewed && isUndecided) {
      return candidate;
    }
  }
  return null;
}

export function TacetSimPage() {
  const store = useTacetStore();
  const [activeDropSession, setActiveDropSession] =
    useState<ActiveDropSession | null>(null);
  const [inspectedState, setInspectedState] =
    useState<InspectedEchoState | null>(null);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [selectedSonataModal, setSelectedSonataModal] =
    useState<SonataSet | null>(null);
  const [possibleEchoesModal, setPossibleEchoesModal] = useState<{
    sourceLabel: string;
    sonataIds: readonly string[];
    echoes: Echo[];
  } | null>(null);

  const launchTrigger = useCallback(
    (trigger: ActiveRunTrigger) => {
      if (trigger.kind === 'boss') {
        const result = executeBossEchoRun({
          bossEcho: trigger.bossEcho,
          claims: trigger.claims,
        });
        if (result.drops.length === 0) return;

        void store.recordRunTelemetry({
          sourceKind: 'boss',
          claims: trigger.claims,
          waveplatesCost: 0,
          rolledCount: result.drops.length,
        });

        setActiveDropSession({
          sourceLabel: trigger.bossEcho.name,
          claimsLabel: `Boss ×${trigger.claims}`,
          drops: result.drops,
          decisions: {},
          viewedIds: {},
          trigger,
        });
        return;
      }

      const { request } = trigger;
      const isNest =
        request.sourceKind === 'nightmare-nest' ||
        request.sourceKind === 'td-nest';

      const result = isNest
        ? executeNestRun({
            sourceKind:
              request.sourceKind === 'nightmare-nest'
                ? 'nightmare-nest'
                : 'td-nest',
            sourceId: request.sourceId,
            sourceLabel: request.sourceLabel,
            sonataIds: request.sonataIds,
            echoSlugs: request.echoSlugs,
            claims: request.claims,
            echoes: store.echoes,
          })
        : executeTacetFieldRun({
            sourceKind:
              request.sourceKind === 'custom-sonata'
                ? 'custom-sonata'
                : 'tacet-field',
            sourceId: request.sourceId,
            sourceLabel: request.sourceLabel,
            sonataIds: request.sonataIds,
            echoSlugs: request.echoSlugs,
            claims: request.claims,
            echoes: store.echoes,
          });

      if (result.drops.length === 0) return;

      void store.recordRunTelemetry({
        sourceKind: request.sourceKind,
        claims: request.claims,
        waveplatesCost: result.waveplatesCost,
        rolledCount: result.drops.length,
      });

      setActiveDropSession({
        sourceLabel: request.sourceLabel,
        claimsLabel: isNest
          ? `Clear ×${request.claims}`
          : `Claim ×${request.claims}`,
        drops: result.drops,
        decisions: {},
        viewedIds: {},
        trigger,
      });
    },
    [store]
  );

  const handleSimulateBoss = useCallback(
    (bossEcho: Echo, claims: 1 | 2 | 4) => {
      launchTrigger({ kind: 'boss', bossEcho, claims });
    },
    [launchTrigger]
  );

  const handleSimulateField = useCallback(
    (request: TacetRunRequest) => {
      launchTrigger({ kind: 'field', request });
    },
    [launchTrigger]
  );

  const handleKeepFromDrop = useCallback(
    (echo: RolledEchoRecord) => {
      void store.keepEcho(echo);
      setActiveDropSession((prev) =>
        prev
          ? {
              ...prev,
              decisions: { ...prev.decisions, [echo.id]: 'kept' },
              viewedIds: { ...prev.viewedIds, [echo.id]: true },
            }
          : null
      );
      setInspectedState(null);
    },
    [store]
  );

  const handleDiscardFromDrop = useCallback(
    (echo: RolledEchoRecord) => {
      const wasKept = activeDropSession?.decisions[echo.id] === 'kept';
      if (wasKept) {
        void store.discardEcho(echo.id, true);
      }
      setActiveDropSession((prev) =>
        prev
          ? {
              ...prev,
              decisions: { ...prev.decisions, [echo.id]: 'discarded' },
              viewedIds: { ...prev.viewedIds, [echo.id]: true },
            }
          : null
      );
      setInspectedState(null);
    },
    [activeDropSession, store]
  );

  const handleSwipeDecision = useCallback(
    (echo: RolledEchoRecord, action: 'kept' | 'discarded') => {
      if (!activeDropSession) return;
      if (action === 'kept') {
        void store.keepEcho(echo);
      } else if (activeDropSession.decisions[echo.id] === 'kept') {
        void store.discardEcho(echo.id, true);
      }

      const nextDecisions: Record<string, EchoDropDecision> = {
        ...activeDropSession.decisions,
        [echo.id]: action,
      };
      const nextViewedIds: Record<string, true> = {
        ...activeDropSession.viewedIds,
        [echo.id]: true,
      };

      setActiveDropSession({
        ...activeDropSession,
        decisions: nextDecisions,
        viewedIds: nextViewedIds,
      });

      const nextEcho = findNextUnviewedDrop(
        activeDropSession.drops,
        echo.id,
        nextViewedIds,
        nextDecisions
      );
      if (nextEcho) {
        setInspectedState({ echo: nextEcho, mode: 'drop' });
      } else {
        setInspectedState(null);
      }
    },
    [activeDropSession, store]
  );

  const handleCloseInspector = useCallback(() => {
    if (inspectedState?.mode === 'drop') {
      const closedId = inspectedState.echo.id;
      setActiveDropSession((prev) =>
        prev
          ? {
              ...prev,
              viewedIds: { ...prev.viewedIds, [closedId]: true },
            }
          : null
      );
    }
    setInspectedState(null);
  }, [inspectedState]);

  const handleKeepAll = useCallback(() => {
    if (!activeDropSession) return;
    const toKeep = activeDropSession.drops.filter(
      (drop) => activeDropSession.decisions[drop.id] !== 'kept'
    );
    if (toKeep.length > 0) {
      void store.keepManyEchoes(toKeep);
    }
    const nextDecisions: Record<string, EchoDropDecision> = {
      ...activeDropSession.decisions,
    };
    const nextViewedIds: Record<string, true> = {
      ...activeDropSession.viewedIds,
    };
    for (const drop of activeDropSession.drops) {
      nextDecisions[drop.id] = 'kept';
      nextViewedIds[drop.id] = true;
    }
    setActiveDropSession({
      ...activeDropSession,
      decisions: nextDecisions,
      viewedIds: nextViewedIds,
    });
  }, [activeDropSession, store]);

  const handleDiscardRemaining = useCallback(() => {
    if (!activeDropSession) return;
    const nextDecisions: Record<string, EchoDropDecision> = {
      ...activeDropSession.decisions,
    };
    const nextViewedIds: Record<string, true> = {
      ...activeDropSession.viewedIds,
    };
    for (const drop of activeDropSession.drops) {
      if (!nextDecisions[drop.id] || nextDecisions[drop.id] === 'undecided') {
        nextDecisions[drop.id] = 'discarded';
        nextViewedIds[drop.id] = true;
      }
    }
    setActiveDropSession({
      ...activeDropSession,
      decisions: nextDecisions,
      viewedIds: nextViewedIds,
    });
  }, [activeDropSession]);

  const handleRunAgain = useCallback(() => {
    if (!activeDropSession) return;
    setInspectedState(null);
    launchTrigger(activeDropSession.trigger);
  }, [activeDropSession, launchTrigger]);

  const handleDiscardFromBag = useCallback(
    (echo: RolledEchoRecord) => {
      void store.discardEcho(echo.id, false);
      setInspectedState(null);
    },
    [store]
  );

  if (store.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
          Loading Echo and Sonata catalog...
        </div>
      </div>
    );
  }

  const canSwipeCurrent = Boolean(
    inspectedState &&
      inspectedState.mode === 'drop' &&
      activeDropSession &&
      !activeDropSession.viewedIds[inspectedState.echo.id] &&
      (activeDropSession.decisions[inspectedState.echo.id] ?? 'undecided') ===
        'undecided'
  );

  const queuePosition =
    inspectedState && inspectedState.mode === 'drop' && activeDropSession
      ? (() => {
          const idx = activeDropSession.drops.findIndex(
            (d) => d.id === inspectedState.echo.id
          );
          if (idx < 0) return null;
          return { current: idx + 1, total: activeDropSession.drops.length };
        })()
      : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <h1 className={Type.pageTitle}>Tacet Field Simulation</h1>

        <button
          type="button"
          onClick={() => setRatesOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
        >
          <Info size={15} className="text-cyan-400" />
          <span>Drop Rates &amp; RNG</span>
        </button>
      </div>

      <BossEchoSection
        bossEchoes={store.bossEchoes}
        sonataMap={store.sonataMap}
        onSimulateBoss={handleSimulateBoss}
        onInspectSonata={setSelectedSonataModal}
      />

      <TacetFieldSection
        availableFields={store.availableFields}
        customSonataSets={store.customSonataSets}
        nightmareNests={store.nightmareNests}
        tdNests={store.tdNests}
        sonataMap={store.sonataMap}
        echoes={store.echoes}
        tacetState={store.tacetState}
        onRunSimulation={handleSimulateField}
        onResetTelemetry={() => void store.resetTelemetry()}
        onInspectSonata={setSelectedSonataModal}
        onViewPossibleEchoes={setPossibleEchoesModal}
      />

      <KeptEchoBagPanel
        keptEchoes={store.keptEchoes}
        sonataSets={store.sonataSets}
        sonataMap={store.sonataMap}
        onInspectEcho={(echo) => setInspectedState({ echo, mode: 'bag' })}
        onInspectSonata={setSelectedSonataModal}
        onClearBag={() => void store.clearAllKeptEchoes()}
      />

      <TacetDropModal
        open={activeDropSession !== null}
        sourceLabel={activeDropSession?.sourceLabel ?? ''}
        claimsLabel={activeDropSession?.claimsLabel ?? ''}
        drops={activeDropSession?.drops ?? []}
        decisions={activeDropSession?.decisions ?? {}}
        sonataMap={store.sonataMap}
        onInspect={(echo) => setInspectedState({ echo, mode: 'drop' })}
        onInspectSonata={setSelectedSonataModal}
        onKeepAll={handleKeepAll}
        onDiscardRemaining={handleDiscardRemaining}
        onRunAgain={handleRunAgain}
        onClose={() => {
          setInspectedState(null);
          setActiveDropSession(null);
        }}
      />

      <TacetEchoInspectorModal
        open={inspectedState !== null}
        echo={inspectedState?.echo ?? null}
        echoDef={
          inspectedState
            ? store.echoMap.get(inspectedState.echo.echoId)
            : undefined
        }
        sonata={
          inspectedState
            ? store.sonataMap.get(inspectedState.echo.sonataId)
            : undefined
        }
        mode={inspectedState?.mode ?? 'drop'}
        decision={
          inspectedState && inspectedState.mode === 'drop' && activeDropSession
            ? (activeDropSession.decisions[inspectedState.echo.id] ??
              'undecided')
            : undefined
        }
        canSwipe={canSwipeCurrent}
        queuePosition={queuePosition}
        onInspectSonata={setSelectedSonataModal}
        onKeep={
          inspectedState?.mode === 'drop' ? handleKeepFromDrop : undefined
        }
        onDiscard={
          inspectedState?.mode === 'drop'
            ? handleDiscardFromDrop
            : handleDiscardFromBag
        }
        onSwipeKeep={(echo) => handleSwipeDecision(echo, 'kept')}
        onSwipeDiscard={(echo) => handleSwipeDecision(echo, 'discarded')}
        onClose={handleCloseInspector}
      />

      <TacetRatesModal open={ratesOpen} onClose={() => setRatesOpen(false)} />

      <TacetPossibleEchoesModal
        open={possibleEchoesModal !== null}
        sourceLabel={possibleEchoesModal?.sourceLabel ?? ''}
        sonataIds={possibleEchoesModal?.sonataIds ?? []}
        echoes={possibleEchoesModal?.echoes ?? []}
        sonataMap={store.sonataMap}
        onInspectSonata={setSelectedSonataModal}
        onClose={() => setPossibleEchoesModal(null)}
      />

      <SonataSetModal
        sonata={selectedSonataModal}
        echoes={store.allVisibleEchoes}
        onClose={() => setSelectedSonataModal(null)}
      />
    </div>
  );
}
