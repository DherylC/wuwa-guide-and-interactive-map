import { useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { BetaHiddenNotice } from '../../components/ui/BetaHiddenNotice.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { useEnemyModal } from '../../components/ui/EnemyModalContext.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { MaterialItemCard } from '../../components/ui/MaterialItemCard.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveWhiwaSeasonBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

export function WhiwaSeasonPage() {
  const { seasonId = '' } = useParams<{ seasonId: string }>();
  const navigate = useNavigate();
  const { openEnemyModal } = useEnemyModal();
  const { showBeta } = useBetaMode();
  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const allSeasons = archive?.endgame.whiwaSeasons ?? [];
  const currentEntry = allSeasons.find((s) => String(s.season) === seasonId);
  const isBetaBlocked = Boolean(currentEntry?.isBeta && !showBeta);

  const { data, loading, error } = useArchiveBundle<ArchiveWhiwaSeasonBundle>(
    seasonId && !isBetaBlocked ? `/data/v1/archive/whiwa/${seasonId}.json` : null
  );

  useDocumentMeta(
    data && !isBetaBlocked ? `${data.name} — Whimpering Wastes — WooWa` : 'Whimpering Wastes — WooWa',
    'Whimpering Wastes seasonal tokens, score targets, stage rules, and enemy rosters.'
  );

  if (isBetaBlocked) {
    return (
      <BetaHiddenNotice
        title="Beta WhiWa Season Hidden"
        description="This Whimpering Wastes season belongs to unreleased Beta data and is hidden while Beta Content is turned off in Settings."
        backTo="/archive?tab=endgame"
        backLabel="Back to Archive"
      />
    );
  }

  const seasons = filterBetaVisible(allSeasons, showBeta);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <ArchiveBackHeader
        title={data ? `Whimpering Wastes · ${data.name}` : `Whimpering Wastes #${seasonId}`}
        badge={`${data?.levels.length ?? 0} Stages`}
      />

      {seasons.length > 0 ? (
        <div className="max-w-xs">
          <CustomSelect
            label="Switch Season"
            value={seasonId}
            onChange={(nextId) => navigate(`/archive/whiwa/${nextId}`)}
            options={seasons
              .slice()
              .reverse()
              .map((s) => ({
                value: String(s.season),
                label: s.name,
              }))}
          />
        </div>
      ) : null}

      {loading ? <p className={Type.bodyMuted}>Loading Whimpering Wastes season…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-8">
          {data.buffItems.length > 0 ? (
            <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={Type.sectionHeading}>Seasonal Tokens</h2>
              <div className="flex flex-wrap gap-2.5">
                {data.buffItems.map((token) => (
                  <MaterialItemCard
                    key={token.id}
                    itemId={token.itemId}
                    name={token.name}
                    iconUrl={token.iconUrl}
                    rarity={token.rarity}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-4">
            <h2 className={Type.sectionHeading}>Stages & Combat Zones</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.levels.map((lv, lIdx) => {
                const isLastFull =
                  data.levels.length > 1 && lIdx === data.levels.length - 1;
                return (
                  <article
                    key={lv.id}
                    className={cn(
                      'flex flex-col justify-between gap-4 rounded-lg border border-zinc-800 bg-[#111114] p-5',
                      isLastFull && 'md:col-span-2 lg:col-span-3'
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                        <div className="flex items-center gap-2">
                          <h3 className={Type.cardTitle}>{lv.title}</h3>
                          {lv.endless ? (
                            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                              Endless
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-zinc-400">
                          {lv.targetScores.map((score, i) => (
                            <span
                              key={i}
                              className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-[11px]"
                            >
                              <strong className="text-amber-300">{lv.scoreStages[i] ?? ''}</strong>:{' '}
                              {score.toLocaleString()}
                            </span>
                          ))}
                        </div>
                      </div>

                      {lv.desc ? (
                        <p className="text-xs leading-relaxed text-zinc-300">
                          <FormattedGameText text={lv.desc} />
                        </p>
                      ) : null}
                    </div>

                    {lv.stages.length > 0 ? (
                      <div
                        className={cn(
                          'grid gap-3',
                          isLastFull ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                        )}
                      >
                        {lv.stages.map((st, idx) => (
                          <div
                            key={`${st.instId}-${idx}`}
                            className="space-y-2.5 rounded-md border border-zinc-800 bg-[#09090b] p-3.5"
                          >
                            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-1.5">
                              <span className={Type.label}>Half {idx + 1}</span>
                            </div>
                            {st.dungeonDesc ? (
                              <p className="text-xs text-zinc-300">
                                <FormattedGameText text={st.dungeonDesc} />
                              </p>
                            ) : null}
                            <div className="flex flex-wrap gap-2">
                              {st.monsters.map((m, mIdx) => (
                                <button
                                  key={`${m.id}-${mIdx}`}
                                  type="button"
                                  onClick={() =>
                                    openEnemyModal({
                                      id: m.id,
                                      name: m.name,
                                      iconUrl: m.iconUrl,
                                      attributeName: m.attributeName,
                                      attributeIconUrl: m.attributeIconUrl,
                                      context: `${data.name} · ${lv.title} · Half ${idx + 1}`,
                                    })
                                  }
                                  className="flex items-center gap-2 rounded border border-zinc-800 bg-[#111114] px-2 py-1 text-xs transition-colors hover:border-amber-500/50 hover:bg-[#18181c]"
                                >
                                  <AssetImage
                                    src={m.iconUrl}
                                    alt={m.name}
                                    fallbackText={m.name}
                                    width={24}
                                    height={24}
                                    className="h-6 w-6 shrink-0 rounded-sm object-cover"
                                  />
                                  <span className="text-zinc-200">{m.name}</span>
                                  {m.attributeIconUrl ? (
                                    <img
                                      src={m.attributeIconUrl}
                                      alt={m.attributeName}
                                      width={14}
                                      height={14}
                                      draggable={false}
                                      onContextMenu={(e) => e.preventDefault()}
                                      className="h-3.5 w-3.5 object-contain"
                                    />
                                  ) : null}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
