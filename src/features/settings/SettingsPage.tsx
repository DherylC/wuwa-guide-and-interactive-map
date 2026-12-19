import { type ChangeEvent, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowsClockwise,
  CheckCircle,
  DownloadSimple,
  Flask,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { exportUserBackup, importUserBackup } from '../../db/backup.ts';
import { db } from '../../db/schema.ts';
import type { SyncStatusState } from '../../db/sync.ts';
import { useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

interface SettingsPageProps {
  syncState: SyncStatusState;
  onResync: () => Promise<void>;
}

export function SettingsPage({ syncState, onResync }: SettingsPageProps) {
  useDocumentMeta(
    'Settings & Backup — WooWa',
    'Inspect synced Encore game data cache and export or restore your local IndexedDB Convene history and Solaris-3 map pins.'
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showBeta, setShowBeta } = useBetaMode();
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err';
    message: string;
  } | null>(null);

  const catalogCounts = useLiveQuery(async () => {
    const [resonators, weapons, echoes, monsters, items, archive] = await Promise.all([
      db.resonators.toArray(),
      db.weapons.toArray(),
      db.echoes.toArray(),
      db.monsters.toArray(),
      db.items.toArray(),
      db.archive.get('current'),
    ]);

    const betaResonators = resonators.filter((r) => r.isBeta).length;
    const betaWeapons = weapons.filter((w) => w.isBeta).length;
    const betaEchoes = echoes.filter((e) => e.isBeta).length;
    const betaMonsters = monsters.filter((m) => m.isBeta).length;
    const betaItems = items.filter((i) => i.isBeta).length;
    const betaEndgame = archive
      ? archive.endgame.toaSeasons.filter((s) => s.isBeta).length +
        archive.endgame.whiwaSeasons.filter((s) => s.isBeta).length +
        archive.endgame.fotgCycles.filter((f) => f.isBeta).length +
        archive.endgame.dpMatrixCycles.filter((d) => d.isBeta).length
      : 0;

    return {
      visibleResonators: resonators.length - (showBeta ? 0 : betaResonators),
      visibleWeapons: weapons.length - (showBeta ? 0 : betaWeapons),
      visibleEchoes: echoes.length - (showBeta ? 0 : betaEchoes),
      betaResonators,
      betaWeapons,
      betaEchoes,
      betaMonsters,
      betaItems,
      betaEndgame,
    };
  }, [showBeta]);

  const userCounts = useLiveQuery(async () => {
    const [collected, customPins, routes, convenePulls, keptEchoes] =
      await Promise.all([
        db.collectedPins.count(),
        db.customPins.count(),
        db.customRoutes.count(),
        db.conveneHistory.count(),
        db.tacetKeptEchoes.count(),
      ]);
    return { collected, customPins, routes, convenePulls, keptEchoes };
  }, []);

  const handleExport = async () => {
    try {
      const payload = await exportUserBackup();
      const convenePulls = payload.conveneHistory?.length ?? 0;
      const keptEchoes = payload.tacetKeptEchoes?.length ?? 0;
      const conveneSuffix =
        convenePulls > 0 ? `, ${convenePulls} convene pulls` : '';
      const echoSuffix = keptEchoes > 0 ? `, ${keptEchoes} kept echoes` : '';
      setFeedback({
        kind: 'ok',
        message: `Exported ${payload.collectedPins.length} collected pins, ${payload.customRoutes.length} routes${conveneSuffix}${echoSuffix}.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        message: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importUserBackup(text, importMode);
      const conveneSuffix =
        res.convenePulls > 0 ? `, ${res.convenePulls} convene pulls` : '';
      const echoSuffix =
        res.tacetKeptEchoes > 0 ? `, ${res.tacetKeptEchoes} kept echoes` : '';
      const customPinSuffix =
        res.customPins > 0 ? `, ${res.customPins} custom pins` : '';
      setFeedback({
        kind: 'ok',
        message: `Imported (${importMode}): ${res.collectedPins} collected pins${customPinSuffix}, ${res.customRoutes} routes${conveneSuffix}${echoSuffix}.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        message: err instanceof Error ? err.message : 'Failed to import backup.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className={Type.pageTitle}>Local Storage & Sync Settings</h1>
      </div>

      {feedback ? (
        <div
          className={cn(
            'flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm',
            feedback.kind === 'ok'
              ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-200'
              : 'border-rose-500/35 bg-rose-950/30 text-rose-200'
          )}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle size={18} className="mt-0.5 shrink-0 text-emerald-400" />
          ) : (
            <WarningCircle size={18} className="mt-0.5 shrink-0 text-rose-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <section className="rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Flask size={17} className="shrink-0 text-cyan-300" />
              <h2 className={Type.sectionHeading}>Beta Content</h2>
              <span
                className={cn(
                  'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                  showBeta
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                    : 'border-zinc-700 bg-[#09090b] text-zinc-400'
                )}
              >
                {showBeta ? 'ON' : 'OFF'}
              </span>
            </div>
            <p className={Type.bodyMuted}>
              All Release + Beta entries are already cached locally in a single sync. Toggle this to reveal or hide unreleased Beta Resonators, weapons, items, and archive cycles without re-fetching.
            </p>
            {catalogCounts ? (
              <p className={cn(Type.monoSmall, 'pt-1 text-zinc-400')}>
                {showBeta ? 'Showing' : 'Hidden'}: {catalogCounts.betaResonators} Resonators ·{' '}
                {catalogCounts.betaWeapons} Weapons · {catalogCounts.betaItems} Items ·{' '}
                {catalogCounts.betaEndgame} Endgame Cycles
              </p>
            ) : null}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showBeta}
            aria-label="Toggle Beta Content visibility"
            onClick={() => setShowBeta(!showBeta)}
            className={cn(
              'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400',
              showBeta
                ? 'border-cyan-400/70 bg-cyan-500/30'
                : 'border-zinc-700 bg-[#09090b]'
            )}
          >
            <span
              className={cn(
                'inline-block h-5 w-5 rounded-full transition-transform duration-200 motion-reduce:transition-none',
                showBeta
                  ? 'translate-x-6 bg-cyan-300'
                  : 'translate-x-1 bg-zinc-500'
              )}
            />
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <h2 className={Type.sectionHeading}>Game Data Cache (Overwritable)</h2>
          <button
            type="button"
            disabled={syncState.status === 'syncing'}
            onClick={() => void onResync()}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:border-zinc-500 disabled:opacity-50"
          >
            <ArrowsClockwise
              size={14}
              className={syncState.status === 'syncing' ? 'animate-spin' : undefined}
            />
            <span>Re-sync Local Cache</span>
          </button>
        </div>

        <dl className="grid grid-cols-2 divide-x divide-y divide-zinc-800 sm:grid-cols-4 sm:divide-y-0">
          <div className="p-4">
            <dt className={Type.label}>Patch / Source</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>
              {syncState.manifest?.gameVersion ?? '—'}
            </dd>
          </div>
          <div className="p-4">
            <dt className={Type.label}>Content Hash</dt>
            <dd className={cn(Type.monoStat, 'mt-1 text-cyan-300')}>
              {syncState.manifest?.contentHash ?? '—'}
            </dd>
          </div>
          <div className="p-4">
            <dt className={Type.label}>Active Entities</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>
              {catalogCounts
                ? `${catalogCounts.visibleResonators}R / ${catalogCounts.visibleWeapons}W / ${catalogCounts.visibleEchoes}E`
                : syncState.manifest
                  ? `${syncState.manifest.counts.resonators}R / ${syncState.manifest.counts.weapons}W / ${syncState.manifest.counts.echoes}E`
                  : '—'}
            </dd>
          </div>
          <div className="p-4">
            <dt className={Type.label}>Last Synced</dt>
            <dd className={cn(Type.monoSmall, 'mt-1')}>
              {syncState.manifest?.syncedAt
                ? new Date(syncState.manifest.syncedAt).toLocaleDateString()
                : '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className={Type.sectionHeading}>User Data Backup (Persistent Across Updates)</h2>
        </div>

        <dl
          className={cn(
            'grid grid-cols-2 divide-x divide-y divide-zinc-800 border-b border-zinc-800 sm:divide-y-0',
            (userCounts?.customPins ?? 0) > 0 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
          )}
        >
          <div className="p-4">
            <dt className={Type.label}>Collected Pins</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>{userCounts?.collected ?? 0}</dd>
          </div>
          <div className="p-4">
            <dt className={Type.label}>Convene Pulls</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>{userCounts?.convenePulls ?? 0}</dd>
          </div>
          <div className="p-4">
            <dt className={Type.label}>Kept Echoes</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>{userCounts?.keptEchoes ?? 0}</dd>
          </div>
          {(userCounts?.customPins ?? 0) > 0 ? (
            <div className="p-4">
              <dt className={Type.label}>Custom Pins</dt>
              <dd className={cn(Type.monoStat, 'mt-1')}>{userCounts?.customPins ?? 0}</dd>
            </div>
          ) : null}
          <div
            className={cn(
              'p-4',
              (userCounts?.customPins ?? 0) > 0 ? 'col-span-2 sm:col-span-1' : ''
            )}
          >
            <dt className={Type.label}>Farming Routes</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>{userCounts?.routes ?? 0}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className={Type.label}>Import Mode</span>
            <SegmentedControl
              ariaLabel="Backup import mode"
              value={importMode}
              onChange={setImportMode}
              options={[
                { value: 'merge', label: 'Merge' },
                { value: 'replace', label: 'Replace' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3.5 py-2 text-xs font-medium text-zinc-950 hover:bg-amber-300"
            >
              <DownloadSimple size={15} weight="bold" />
              <span>Export Backup (.json)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-100 hover:border-zinc-500"
            >
              <UploadSimple size={15} />
              <span>Import Backup (.json)</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
