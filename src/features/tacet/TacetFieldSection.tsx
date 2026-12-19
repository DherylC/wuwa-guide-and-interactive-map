import { useMemo, useState } from 'react';
import { ArrowCounterClockwise, Eye, Lightning } from '@phosphor-icons/react';
import { SonataBadge } from '../../components/ui/AttributeBadge.tsx';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../components/ui/SegmentedControl.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';
import type {
  TacetFieldDef,
  TacetNestDef,
  TacetStateRecord,
} from '../../types/tacet.ts';
import { resolveSourceEchoPool } from './tacetCatalog.ts';
import {
  NEST_ECHOES_MAX,
  NEST_ECHOES_MIN,
  TACET_FIELD_ECHOES_MAX,
  TACET_FIELD_ECHOES_MIN,
} from './tacetEngine.ts';
import {
  type LocationPickerOption,
  TacetLocationPicker,
} from './TacetLocationPicker.tsx';

export type TacetCategoryMode =
  | 'tacet-field'
  | 'custom-sonata'
  | 'nightmare-nest'
  | 'td-nest';

export interface TacetRunRequest {
  sourceKind: TacetCategoryMode;
  sourceId: string;
  sourceLabel: string;
  sonataIds: readonly string[];
  echoSlugs?: readonly string[];
  claims: 1 | 2;
}

interface TacetFieldSectionProps {
  availableFields: readonly TacetFieldDef[];
  customSonataSets: readonly SonataSet[];
  nightmareNests: readonly TacetNestDef[];
  tdNests: readonly TacetNestDef[];
  sonataMap: Map<string, SonataSet>;
  echoes: readonly Echo[];
  tacetState: TacetStateRecord;
  onRunSimulation: (request: TacetRunRequest) => void;
  onResetTelemetry: () => void;
  onInspectSonata: (sonata: SonataSet) => void;
  onViewPossibleEchoes: (params: {
    sourceLabel: string;
    sonataIds: readonly string[];
    echoes: Echo[];
  }) => void;
}

const CATEGORY_OPTIONS: SegmentedOption<TacetCategoryMode>[] = [
  { value: 'tacet-field', label: 'Tacet Fields' },
  { value: 'custom-sonata', label: 'Custom Sonata' },
  { value: 'nightmare-nest', label: 'Nightmare Nests' },
  { value: 'td-nest', label: 'TD Nests' },
];

export function TacetFieldSection({
  availableFields,
  customSonataSets,
  nightmareNests,
  tdNests,
  sonataMap,
  echoes,
  tacetState,
  onRunSimulation,
  onResetTelemetry,
  onInspectSonata,
  onViewPossibleEchoes,
}: TacetFieldSectionProps) {
  const [category, setCategory] = useState<TacetCategoryMode>('tacet-field');
  const [selectedFieldId, setSelectedFieldId] = useState<string>('');
  const [selectedCustomSonataId, setSelectedCustomSonataId] =
    useState<string>('');
  const [selectedNightmareNestId, setSelectedNightmareNestId] =
    useState<string>('');
  const [selectedTdNestId, setSelectedTdNestId] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState(false);

  const selectedField = useMemo(
    () =>
      availableFields.find((f) => f.id === selectedFieldId) ??
      availableFields[0],
    [availableFields, selectedFieldId]
  );

  const selectedCustomSonata = useMemo(
    () =>
      customSonataSets.find((s) => s.id === selectedCustomSonataId) ??
      customSonataSets[0],
    [customSonataSets, selectedCustomSonataId]
  );

  const selectedNightmareNest = useMemo(
    () =>
      nightmareNests.find((n) => n.id === selectedNightmareNestId) ??
      nightmareNests[0],
    [nightmareNests, selectedNightmareNestId]
  );

  const selectedTdNest = useMemo(
    () => tdNests.find((n) => n.id === selectedTdNestId) ?? tdNests[0],
    [tdNests, selectedTdNestId]
  );

  const selectOptions: LocationPickerOption[] = useMemo(() => {
    if (category === 'tacet-field') {
      return availableFields.map((f) => ({
        value: f.id,
        name: f.name,
        region: f.region,
        sonataIds: f.sonataIds,
      }));
    }
    if (category === 'custom-sonata') {
      return customSonataSets.map((s) => ({
        value: s.id,
        name: s.name,
        sonataIds: [s.id],
      }));
    }
    if (category === 'nightmare-nest') {
      return nightmareNests.map((n) => ({
        value: n.id,
        name: n.name,
        region: n.region,
        sonataIds: n.sonataIds,
      }));
    }
    return tdNests.map((n) => ({
      value: n.id,
      name: n.name,
      region: n.region,
      sonataIds: n.sonataIds,
    }));
  }, [
    category,
    availableFields,
    customSonataSets,
    nightmareNests,
    tdNests,
  ]);

  const activeSelection = useMemo(() => {
    if (category === 'tacet-field' && selectedField) {
      return {
        sourceId: selectedField.id,
        sourceLabel: selectedField.name,
        regionLabel: selectedField.region,
        sonataIds: selectedField.sonataIds,
        echoSlugs: selectedField.echoSlugs,
      };
    }
    if (category === 'custom-sonata' && selectedCustomSonata) {
      const sonataIds: readonly string[] = [selectedCustomSonata.id];
      return {
        sourceId: selectedCustomSonata.id,
        sourceLabel: selectedCustomSonata.name,
        regionLabel: 'Custom Single Sonata',
        sonataIds,
        echoSlugs: undefined,
      };
    }
    if (category === 'nightmare-nest' && selectedNightmareNest) {
      return {
        sourceId: selectedNightmareNest.id,
        sourceLabel: selectedNightmareNest.name,
        regionLabel: selectedNightmareNest.region,
        sonataIds: selectedNightmareNest.sonataIds,
        echoSlugs: selectedNightmareNest.echoSlugs,
      };
    }
    if (category === 'td-nest' && selectedTdNest) {
      return {
        sourceId: selectedTdNest.id,
        sourceLabel: selectedTdNest.name,
        regionLabel: selectedTdNest.region,
        sonataIds: selectedTdNest.sonataIds,
        echoSlugs: selectedTdNest.echoSlugs,
      };
    }
    return null;
  }, [
    category,
    selectedField,
    selectedCustomSonata,
    selectedNightmareNest,
    selectedTdNest,
  ]);

  const handleSelectChange = (value: string) => {
    if (category === 'tacet-field') setSelectedFieldId(value);
    else if (category === 'custom-sonata') setSelectedCustomSonataId(value);
    else if (category === 'nightmare-nest') setSelectedNightmareNestId(value);
    else setSelectedTdNestId(value);
  };

  const isNestMode =
    category === 'nightmare-nest' || category === 'td-nest';

  const activePoolEchoes = useMemo(() => {
    if (!activeSelection) return [];
    return resolveSourceEchoPool({
      sourceKind: category,
      sonataIds: activeSelection.sonataIds,
      echoes,
      echoSlugs: activeSelection.echoSlugs,
    });
  }, [activeSelection, category, echoes]);

  const activePoolCounts = useMemo(() => {
    let cost1 = 0;
    let cost3 = 0;
    for (const echo of activePoolEchoes) {
      if (echo.cost === 1) cost1 += 1;
      else if (echo.cost === 3) cost3 += 1;
    }
    return { cost1, cost3, total: activePoolEchoes.length };
  }, [activePoolEchoes]);

  const totalRuns = tacetState.totalFieldRuns + tacetState.totalBossRuns;
  const keptRate =
    tacetState.totalEchoesRolled > 0
      ? ((tacetState.totalEchoesKept / tacetState.totalEchoesRolled) * 100).toFixed(
          1
        )
      : '0.0';
  const hasTelemetry =
    totalRuns > 0 ||
    tacetState.totalWaveplatesSpent > 0 ||
    tacetState.totalEchoesRolled > 0 ||
    tacetState.totalEchoesKept > 0;

  return (
    <section className="space-y-4 border-t border-zinc-800 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Lightning size={18} className="text-amber-400" weight="fill" />
          <h2 className={Type.sectionHeading}>
            Tacet Field &amp; Nest Simulation
          </h2>
        </div>

        <SegmentedControl
          ariaLabel="Tacet simulation category"
          value={category}
          onChange={setCategory}
          options={CATEGORY_OPTIONS}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-8">
          <TacetLocationPicker
            label={
              category === 'tacet-field'
                ? 'Tacet Field'
                : category === 'custom-sonata'
                  ? 'Sonata Set'
                  : category === 'nightmare-nest'
                    ? 'Nightmare Nest'
                    : 'TD Nest'
            }
            value={activeSelection?.sourceId ?? ''}
            options={selectOptions}
            sonataMap={sonataMap}
            onChange={handleSelectChange}
          />

          {activeSelection ? (
            <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-[#111114]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-semibold text-zinc-100">
                    {activeSelection.sourceLabel}
                  </span>
                  <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                    {activeSelection.regionLabel}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {isNestMode
                      ? `${NEST_ECHOES_MIN}–${NEST_ECHOES_MAX} Echoes / run`
                      : `${TACET_FIELD_ECHOES_MIN}–${TACET_FIELD_ECHOES_MAX} Echoes / claim`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onViewPossibleEchoes({
                        sourceLabel: activeSelection.sourceLabel,
                        sonataIds: activeSelection.sonataIds,
                        echoes: activePoolEchoes,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    <Eye size={13} className="text-cyan-400" />
                    <span>View Possible Echoes</span>
                  </button>
                </div>
              </div>

              {isNestMode ? (
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 tabular-nums">
                    <span>
                      {category === 'nightmare-nest'
                        ? 'Spawns all Nightmare Cost 1 & Cost 3 Echoes for each listed set.'
                        : 'Spawns the regional regular Cost 1 & Cost 3 Echoes for this nest.'}
                    </span>
                    <span>
                      {activePoolCounts.cost3} Cost 3 · {activePoolCounts.cost1}{' '}
                      Cost 1 ({activePoolCounts.total} total)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeSelection.sonataIds.map((sonataId) => {
                      const sonata = sonataMap.get(sonataId);
                      return (
                        <SonataBadge
                          key={sonataId}
                          sonata={sonata}
                          fallbackName={sonataId}
                          onClick={
                            sonata ? () => onInspectSonata(sonata) : undefined
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {activeSelection.sonataIds.map((sonataId) => {
                    const sonata = sonataMap.get(sonataId);
                    let cost1Count = 0;
                    let cost3Count = 0;
                    for (const echo of activePoolEchoes) {
                      if (!echo.sonataIds.includes(sonataId)) continue;
                      if (echo.cost === 1) cost1Count += 1;
                      else if (echo.cost === 3) cost3Count += 1;
                    }
                    const setCount = activeSelection.sonataIds.length;
                    const dropShare =
                      setCount === 1
                        ? '100%'
                        : `${(100 / setCount).toFixed(setCount === 2 ? 0 : 1)}%`;

                    return (
                      <div key={sonataId} className="space-y-2 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <SonataBadge
                              sonata={sonata}
                              fallbackName={sonataId}
                              onClick={
                                sonata
                                  ? () => onInspectSonata(sonata)
                                  : undefined
                              }
                            />
                            <span className="text-xs text-amber-300 tabular-nums">
                              {dropShare} drop share
                            </span>
                          </div>
                          <span className="text-xs text-zinc-400 tabular-nums">
                            {cost3Count} Cost 3 · {cost1Count} Cost 1
                          </span>
                        </div>
                        {sonata ? (
                          <div className="space-y-1 text-xs text-zinc-400">
                            <p>
                              <span className="text-zinc-300">2-Pc:</span>{' '}
                              {sonata.twoPieceEffect}
                            </p>
                            {sonata.threePieceEffect ? (
                              <p>
                                <span className="text-zinc-300">3-Pc:</span>{' '}
                                {sonata.threePieceEffect}
                              </p>
                            ) : null}
                            <p>
                              <span className="text-zinc-300">5-Pc:</span>{' '}
                              {sonata.fivePieceEffect}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
              No Echo pools available for this category.
            </div>
          )}
        </div>

        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-[#111114] lg:col-span-4">
          <div className="space-y-3 p-4">
            <span className={Type.label}>
              {isNestMode ? 'Run Nest Simulation' : 'Claim Field Rewards'}
            </span>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!activeSelection}
                onClick={() => {
                  if (!activeSelection) return;
                  onRunSimulation({
                    sourceKind: category,
                    sourceId: activeSelection.sourceId,
                    sourceLabel: activeSelection.sourceLabel,
                    sonataIds: activeSelection.sonataIds,
                    echoSlugs: activeSelection.echoSlugs,
                    claims: 1,
                  });
                }}
                className="rounded-md bg-amber-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40 tabular-nums"
              >
                {isNestMode ? 'Clear ×1' : 'Claim ×1'}
              </button>
              <button
                type="button"
                disabled={!activeSelection}
                onClick={() => {
                  if (!activeSelection) return;
                  onRunSimulation({
                    sourceKind: category,
                    sourceId: activeSelection.sourceId,
                    sourceLabel: activeSelection.sourceLabel,
                    sonataIds: activeSelection.sonataIds,
                    echoSlugs: activeSelection.echoSlugs,
                    claims: 2,
                  });
                }}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-amber-400/60 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 tabular-nums"
              >
                {isNestMode ? 'Clear ×2' : 'Claim ×2'}
              </button>
            </div>
          </div>

          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className={Type.label}>Lifetime Telemetry</span>
              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetTelemetry();
                      setConfirmReset(false);
                    }}
                    className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-zinc-700 px-2 py-0.5 text-[11px] text-zinc-400 hover:text-zinc-200"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!hasTelemetry}
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 transition-colors hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowCounterClockwise size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[11px] text-zinc-400">Total Runs</dt>
                <dd className={cn(Type.monoStat, 'mt-0.5')}>
                  {totalRuns.toLocaleString('en-US')}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-zinc-400">Waveplates Spent</dt>
                <dd className={cn(Type.monoStat, 'mt-0.5')}>
                  {tacetState.totalWaveplatesSpent.toLocaleString('en-US')}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-zinc-400">Echoes Rolled</dt>
                <dd className={cn(Type.monoStat, 'mt-0.5')}>
                  {tacetState.totalEchoesRolled.toLocaleString('en-US')}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-zinc-400">Kept Rate</dt>
                <dd className={cn(Type.monoStat, 'mt-0.5')}>{keptRate}%</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
