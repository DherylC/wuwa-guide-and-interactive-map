import { useMemo, useState } from 'react';
import { CaretDown, Heart } from '@phosphor-icons/react';
import {
  EchoBadge,
  EchoPatternBadge,
  SonataBadge,
  WeaponItemBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { useEchoModal } from '../../components/ui/EchoModalContext.tsx';
import {
  EntityDetailModal,
  type EntityModalSeed,
} from '../../components/ui/EntityDetailModal.tsx';
import { SonataSetModal } from '../../components/ui/SonataSetModal.tsx';
import { useCharacterBuild } from '../../hooks/useCatalogData.ts';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, Resonator, SonataSet, Weapon } from '../../types/game.ts';

interface RecommendedBuildPanelProps {
  resonator: Resonator;
  weapons: Weapon[];
  sonataSets: SonataSet[];
  echoes: Echo[];
}

const EMPTY_RESONATOR_MAP = new Map<string, Resonator>();

function parsePercentageBar(raw: string): number {
  const num = Number.parseFloat(raw.replace('%', ''));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(100, num);
}

export function RecommendedBuildPanel({
  resonator,
  weapons,
  sonataSets,
  echoes,
}: RecommendedBuildPanelProps) {
  const { openEchoModal } = useEchoModal();
  const { guide, loading } = useCharacterBuild(resonator.id);
  const icons = useIconCatalog();

  const [expandedComments, setExpandedComments] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<EntityModalSeed | null>(
    null
  );
  const [selectedSonata, setSelectedSonata] = useState<SonataSet | null>(null);

  const weaponMap = useMemo(
    () => new Map(weapons.map((w) => [w.id, w])),
    [weapons]
  );
  const sonataMap = useMemo(
    () => new Map(sonataSets.map((s) => [s.id, s])),
    [sonataSets]
  );
  const echoMap = useMemo(
    () => new Map(echoes.map((e) => [e.id, e])),
    [echoes]
  );

  if (loading) {
    return null;
  }

  if (!guide) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111114]/60 p-6 text-center">
        <p className={Type.bodyMuted}>
          No build reference data is available for {resonator.name} yet.
        </p>
      </div>
    );
  }

  const topEchoStat = guide.echoStats[0];

  return (
    <section className="space-y-5 rounded-lg border border-zinc-800 bg-[#111114] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={Type.sectionHeading}>Recommended Build</h2>
          {guide.updatedVersion ? (
            <span className="rounded border border-zinc-700 bg-[#09090b] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
              v{guide.updatedVersion}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setExpandedComments((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-[#09090b] px-2.5 py-1.5 text-xs text-zinc-300 hover:border-zinc-500"
        >
          <span>{expandedComments ? 'Hide Notes' : 'Show Notes'}</span>
          <CaretDown
            size={12}
            className={cn(
              'transition-transform',
              expandedComments && 'rotate-180'
            )}
          />
        </button>
      </div>

      {guide.weapons.length > 0 ? (
        <div className="space-y-2.5">
          <h3 className={Type.cardTitle}>Weapons & Relative Damage (%)</h3>
          <div className="divide-y divide-zinc-800 rounded-md border border-zinc-800 bg-[#09090b]">
            {guide.weapons.map((rec, idx) => {
              const weapon = rec.weaponId ? weaponMap.get(rec.weaponId) : undefined;
              const barPct = parsePercentageBar(rec.percentage);
              const isF2p = weapon ? weapon.rarity <= 4 : false;
              return (
                <div key={`${rec.weaponName}-${idx}`} className="space-y-1.5 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        #{idx + 1}
                      </span>
                      <WeaponItemBadge
                        weapon={weapon}
                        fallbackName={rec.weaponName}
                        refinement={rec.refinement}
                        onClick={
                          weapon
                            ? () =>
                                setSelectedEntity({ kind: 'weapon', id: weapon.id })
                            : undefined
                        }
                      />
                      {rec.isSignature ? (
                        <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                          Signature / Baseline
                        </span>
                      ) : isF2p ? (
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          4★ Alt / F2P
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2.5">
                      {rec.percentage ? (
                        <span
                          className={cn(
                            'font-mono text-xs font-semibold tabular-nums',
                            idx === 0 ? 'text-amber-300' : 'text-zinc-200'
                          )}
                        >
                          {rec.percentage}
                        </span>
                      ) : null}
                      {rec.percentageAlt ? (
                        <span className={Type.monoSmall}>({rec.percentageAlt})</span>
                      ) : null}
                    </div>
                  </div>

                  {barPct > 0 ? (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className={cn(
                          'h-full',
                          idx === 0 ? 'bg-amber-400' : 'bg-cyan-400/80'
                        )}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  ) : null}

                  {expandedComments && rec.comment ? (
                    <p className="pt-1 text-xs leading-relaxed text-zinc-400">
                      {rec.comment}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {guide.echoSets.length > 0 ? (
        <div className="space-y-2.5">
          <h3 className={Type.cardTitle}>Echo Sets & Main Echo</h3>
          <div className="space-y-2">
            {guide.echoSets.map((setRec, idx) => {
              const mainEcho = setRec.mainEchoId
                ? echoMap.get(setRec.mainEchoId)
                : undefined;
              return (
                <div
                  key={`${setRec.sonataSetNames.join('+')}-${idx}`}
                  className="space-y-2 rounded-md border border-zinc-800 bg-[#09090b] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-zinc-700 bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                        {setRec.type}
                      </span>
                      {setRec.sonataSetNames.map((name, sIdx) => {
                        const sid = setRec.sonataSetIds[sIdx];
                        const sonata = sid ? sonataMap.get(sid) : undefined;
                        return (
                          <SonataBadge
                            key={`${name}-${sIdx}`}
                            sonata={sonata}
                            fallbackName={name}
                            onClick={
                              sonata ? () => setSelectedSonata(sonata) : undefined
                            }
                          />
                        );
                      })}
                      {mainEcho ? (
                        <button
                          type="button"
                          onClick={() => openEchoModal(mainEcho)}
                          className="cursor-pointer transition-opacity hover:opacity-85"
                        >
                          <EchoBadge echo={mainEcho} />
                        </button>
                      ) : setRec.mainEchoName ? (
                        <EchoBadge fallbackName={setRec.mainEchoName} />
                      ) : null}
                    </div>
                    {setRec.percentage ? (
                      <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                        {setRec.percentage}
                      </span>
                    ) : null}
                  </div>
                  {expandedComments && setRec.comment ? (
                    <p className="text-xs leading-relaxed text-zinc-400">
                      {setRec.comment}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {topEchoStat ? (
          <div className="space-y-2.5 rounded-md border border-zinc-800 bg-[#09090b] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className={Type.cardTitle}>Main Stats & Substats</h3>
              <EchoPatternBadge pattern={topEchoStat.pattern} />
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">4-Cost</dt>
                <dd className="text-right font-medium text-zinc-100">
                  {topEchoStat.cost4}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">3-Cost</dt>
                <dd className="text-right font-medium text-zinc-100">
                  {topEchoStat.cost3}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">1-Cost</dt>
                <dd className="text-right font-medium text-zinc-100">
                  {topEchoStat.cost1}
                </dd>
              </div>
            </dl>
            {topEchoStat.substatPriority.length > 0 ? (
              <div className="space-y-1 border-t border-zinc-800 pt-2">
                <span className={Type.label}>Substat Priority</span>
                <p className="text-xs text-amber-200">
                  {topEchoStat.substatPriority.join(' > ')}
                </p>
              </div>
            ) : null}
            {expandedComments && topEchoStat.comment ? (
              <p className="text-xs leading-relaxed text-zinc-400">
                {topEchoStat.comment}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-3 rounded-md border border-zinc-800 bg-[#09090b] p-3.5">
          {guide.endgameStats.length > 0 ? (
            <div className="space-y-2">
              <h3 className={Type.cardTitle}>Endgame Target Stats</h3>
              <dl className="space-y-1.5 text-xs">
                {guide.endgameStats.map((stat) => {
                  const lowerLabel = stat.label.trim().toLowerCase();
                  const isHp = lowerLabel === 'hp' || lowerLabel === 'hp%';
                  const statIcon = isHp
                    ? undefined
                    : resolveStatIcon(icons, stat.label);
                  return (
                    <div
                      key={stat.label}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <dt className="inline-flex items-center gap-1.5 text-zinc-300">
                        {isHp ? (
                          <Heart
                            size={14}
                            weight="bold"
                            className="shrink-0 text-zinc-200"
                          />
                        ) : statIcon ? (
                          <img
                            src={statIcon}
                            alt=""
                            width={14}
                            height={14}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
                          />
                        ) : null}
                        <span>{stat.label}</span>
                      </dt>
                      <dd className="font-mono font-medium text-amber-300 tabular-nums">
                        {stat.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ) : null}

          {guide.skillPriority ? (
            <div
              className={cn(
                'space-y-1.5',
                guide.endgameStats.length > 0 && 'border-t border-zinc-800 pt-2.5'
              )}
            >
              <h3 className={Type.cardTitle}>Skill Priority</h3>
              <p className="text-xs text-cyan-200">
                {guide.skillPriority.order.join(' → ')}
              </p>
              {expandedComments && guide.skillPriority.comment ? (
                <p className="text-xs text-zinc-400">
                  {guide.skillPriority.comment}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <p className={Type.monoSmall}>
        Community reference data synced from Prydwen.gg
        {guide.updatedAt ? ` · Updated ${guide.updatedAt}` : ''}.
      </p>

      <EntityDetailModal
        seed={selectedEntity}
        resonatorById={EMPTY_RESONATOR_MAP}
        weaponById={weaponMap}
        icons={icons}
        onClose={() => setSelectedEntity(null)}
      />

      <SonataSetModal
        sonata={selectedSonata}
        echoes={echoes}
        onClose={() => setSelectedSonata(null)}
      />
    </section>
  );
}
