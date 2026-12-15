import { useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { BetaHiddenNotice } from '../../components/ui/BetaHiddenNotice.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveDpMatrixBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

export function DpMatrixPage() {
  const { season = '' } = useParams<{ season: string }>();
  const navigate = useNavigate();
  const { showBeta } = useBetaMode();
  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const allCycles = archive?.endgame.dpMatrixCycles ?? [];
  const currentEntry = allCycles.find((c) => String(c.season) === season);
  const isBetaBlocked = Boolean(currentEntry?.isBeta && !showBeta);

  const resonators = useLiveQuery(() => db.resonators.toArray(), []) ?? [];
  const slugById = new Map(
    filterBetaVisible(resonators, showBeta).map((r) => [r.id, r.slug])
  );
  const { data, loading, error } = useArchiveBundle<ArchiveDpMatrixBundle>(
    season && !isBetaBlocked ? `/data/v1/archive/dpmatrix/${season}.json` : null
  );

  useDocumentMeta(
    data && !isBetaBlocked ? `${data.name} — DP Matrix — WooWa` : 'DP Matrix — WooWa',
    'DP Matrix cycle buffs, waves, and enhanced trial Resonators.'
  );

  if (isBetaBlocked) {
    return (
      <BetaHiddenNotice
        title="Beta DP Matrix Cycle Hidden"
        description="This Doubled Pawns Matrix cycle belongs to unreleased Beta data and is hidden while Beta Content is turned off in Settings."
        backTo="/archive?tab=endgame"
        backLabel="Back to Archive"
      />
    );
  }

  const cycles = filterBetaVisible(allCycles, showBeta);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <ArchiveBackHeader
        title={data ? `${data.seasonName} · ${data.name}` : `DP Matrix #${season}`}
        badge={data?.endVersion ? `Through v${data.endVersion}` : undefined}
      />

      {cycles.length > 0 ? (
        <div className="max-w-xs">
          <CustomSelect
            label="Switch Cycle"
            value={season}
            onChange={(nextId) => navigate(`/archive/dpmatrix/${nextId}`)}
            options={cycles
              .slice()
              .reverse()
              .map((c) => ({
                value: String(c.season),
                label: c.name,
              }))}
          />
        </div>
      ) : null}

      {loading ? <p className={Type.bodyMuted}>Loading DP Matrix cycle…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-8">
          {data.levels.map((lv) => (
            <section
              key={lv.id}
              className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h2 className={Type.sectionHeading}>{lv.name}</h2>
                <span className={Type.monoSmall}>
                  Team Limit {lv.teamLimit} · {lv.waves.length} Waves
                </span>
              </div>

              {lv.buffs.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {lv.buffs.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-start gap-3 rounded-md border border-zinc-800 bg-[#09090b] p-3"
                    >
                      {b.iconUrl ? (
                        <img
                          src={b.iconUrl}
                          alt=""
                          width={24}
                          height={24}
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="pointer-events-none mt-0.5 h-6 w-6 shrink-0 object-contain"
                        />
                      ) : null}
                      <div className="space-y-1 text-xs">
                        <div className="font-medium text-zinc-100">{b.name}</div>
                        <p className="text-zinc-400">
                          <FormattedGameText text={b.desc} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {lv.waves.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {lv.waves.map((w, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 rounded border border-zinc-800 bg-[#09090b] px-2.5 py-2 text-xs"
                    >
                      {w.iconUrl ? (
                        <AssetImage
                          src={w.iconUrl}
                          alt={`Wave ${w.wave}`}
                          fallbackText={`W${w.wave}`}
                          width={32}
                          height={32}
                          className="h-8 w-8 shrink-0 rounded object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 font-mono text-[11px]">
                        <div className="text-zinc-200">
                          R{w.round} · W{w.wave}
                        </div>
                        <div className="text-amber-300">Lv.{w.monsterLevel}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ))}

          {data.roles.length > 0 ? (
            <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={Type.sectionHeading}>Enhanced Resonators ({data.roles.length})</h2>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
                {data.roles.map((r) => {
                  const slug = slugById.get(r.id);
                  return (
                    <EntityBoxCard
                      key={r.id}
                      name={r.name}
                      imageUrl={r.iconUrl}
                      rarity={r.rarity}
                      to={slug ? `/resonators/${slug}` : undefined}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
