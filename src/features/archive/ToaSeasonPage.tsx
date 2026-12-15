import { useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { BetaHiddenNotice } from '../../components/ui/BetaHiddenNotice.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { useEnemyModal } from '../../components/ui/EnemyModalContext.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveToaSeasonBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

export function ToaSeasonPage() {
  const { seasonId = '' } = useParams<{ seasonId: string }>();
  const navigate = useNavigate();
  const { openEnemyModal } = useEnemyModal();
  const { showBeta } = useBetaMode();
  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const allSeasons = archive?.endgame.toaSeasons ?? [];
  const currentEntry = allSeasons.find((s) => s.id === seasonId);
  const isBetaBlocked = Boolean(currentEntry?.isBeta && !showBeta);

  const { data, loading, error } = useArchiveBundle<ArchiveToaSeasonBundle>(
    seasonId && !isBetaBlocked ? `/data/v1/archive/toa/${seasonId}.json` : null
  );

  useDocumentMeta(
    data && !isBetaBlocked ? `${data.name} — Tower of Adversity — WooWa` : 'Tower of Adversity — WooWa',
    'Complete Tower of Adversity floor buffs, clear targets, and enemy stats.'
  );

  if (isBetaBlocked) {
    return (
      <BetaHiddenNotice
        title="Beta ToA Season Hidden"
        description="This Tower of Adversity season belongs to unreleased Beta data and is hidden while Beta Content is turned off in Settings."
        backTo="/archive?tab=endgame"
        backLabel="Back to Archive"
      />
    );
  }

  const seasons = filterBetaVisible(allSeasons, showBeta);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <ArchiveBackHeader
        title={data?.name ?? `Tower of Adversity #${seasonId}`}
        badge={`${data?.areas.length ?? 0} Zones`}
      />

      {seasons.length > 0 ? (
        <div className="max-w-xs">
          <CustomSelect
            label="Switch Cycle"
            value={seasonId}
            onChange={(nextId) => navigate(`/archive/toa/${nextId}`)}
            options={seasons
              .slice()
              .reverse()
              .map((s) => ({
                value: s.id,
                label: s.name,
                hint: `${s.areas} Zones`,
              }))}
          />
        </div>
      ) : null}

      {loading ? <p className={Type.bodyMuted}>Loading ToA season details…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-8">
          {data.areas.map((area) => (
            <section
              key={area.areaNum}
              className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h2 className={Type.sectionHeading}>{area.areaName}</h2>
                <span className={Type.monoSmall}>{area.floors.length} Floors</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {area.floors.map((floor, fIdx) => {
                  const isLastFull =
                    area.floors.length > 1 && fIdx === area.floors.length - 1;
                  return (
                    <div
                      key={`${floor.floor}-${floor.difficulty}-${fIdx}`}
                      className={cn(
                        'flex flex-col justify-between gap-3 rounded-md border border-zinc-800 bg-[#09090b] p-4',
                        isLastFull && 'md:col-span-2 lg:col-span-3'
                      )}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                          <span className={Type.cardTitle}>Floor {floor.floor}</span>
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-zinc-400">
                            {floor.cost > 0 ? <span>Vigor {floor.cost}</span> : null}
                            {floor.targets.map((t, tIdx) => (
                              <span
                                key={tIdx}
                                className="rounded border border-zinc-800 bg-[#111114] px-2 py-0.5 text-[11px] text-amber-300"
                              >
                                {t.score}s
                              </span>
                            ))}
                          </div>
                        </div>

                        {floor.buffs.length > 0 ? (
                          <div className="space-y-1.5">
                            {floor.buffs.map((b, bIdx) => (
                              <div
                                key={bIdx}
                                className="flex items-start gap-2 rounded border border-zinc-800/70 bg-[#111114] px-3 py-2 text-xs text-zinc-300"
                              >
                                {b.iconUrl ? (
                                  <img
                                    src={b.iconUrl}
                                    alt=""
                                    width={16}
                                    height={16}
                                    draggable={false}
                                    onContextMenu={(e) => e.preventDefault()}
                                    className="pointer-events-none mt-0.5 h-4 w-4 shrink-0 object-contain"
                                  />
                                ) : null}
                                <FormattedGameText text={b.desc} />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      {floor.monsters.length > 0 ? (
                        <div
                          className={cn(
                            'grid gap-2',
                            isLastFull
                              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                              : 'grid-cols-1'
                          )}
                        >
                          {floor.monsters.map((m, mIdx) => (
                            <button
                              key={`${m.id}-${mIdx}`}
                              type="button"
                              onClick={() =>
                                openEnemyModal({
                                  ...m,
                                  context: `${data?.name ?? 'Tower of Adversity'} · ${area.areaName} · Floor ${floor.floor}`,
                                })
                              }
                              className="flex w-full items-center gap-3 rounded border border-zinc-800 bg-[#111114] p-2.5 text-left text-xs transition-colors hover:border-amber-500/50 hover:bg-[#18181c]"
                            >
                              <AssetImage
                                src={m.iconUrl}
                                alt={m.name}
                                fallbackText={m.name}
                                width={40}
                                height={40}
                                className="h-10 w-10 shrink-0 rounded border border-zinc-800 bg-zinc-950 object-cover"
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="break-words font-medium text-zinc-100">{m.name}</span>
                                  {m.attributes.map((a, aIdx) =>
                                    a.iconUrl ? (
                                      <img
                                        key={aIdx}
                                        src={a.iconUrl}
                                        alt={a.name}
                                        width={14}
                                        height={14}
                                        draggable={false}
                                        onContextMenu={(e) => e.preventDefault()}
                                        className="h-3.5 w-3.5 shrink-0 object-contain"
                                      />
                                    ) : null
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400 tabular-nums">
                                  {m.level ? <span className="text-amber-300">Lv.{m.level}</span> : null}
                                  {m.hp ? <span>HP {m.hp.toLocaleString()}</span> : null}
                                  {m.atk ? <span>ATK {m.atk.toLocaleString()}</span> : null}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
