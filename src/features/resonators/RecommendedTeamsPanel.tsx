import { useMemo, useState } from 'react';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import {
  EntityDetailModal,
  type EntityModalSeed,
} from '../../components/ui/EntityDetailModal.tsx';
import { ResonatorCornerBadge } from '../../components/ui/ResonatorCornerBadge.tsx';
import { useCharacterBuild } from '../../hooks/useCatalogData.ts';
import { useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { CharacterTeamSlotOption } from '../../types/builds.ts';
import type { Resonator, Weapon } from '../../types/game.ts';

interface RecommendedTeamsPanelProps {
  resonator: Resonator;
  allResonators: Resonator[];
}

const EMPTY_WEAPON_MAP = new Map<string, Weapon>();

export function RecommendedTeamsPanel({
  resonator,
  allResonators,
}: RecommendedTeamsPanelProps) {
  const { guide, loading } = useCharacterBuild(resonator.id);
  const icons = useIconCatalog();
  const [selectedEntity, setSelectedEntity] = useState<EntityModalSeed | null>(
    null
  );

  const resonatorById = useMemo(
    () => new Map(allResonators.map((r) => [r.id, r])),
    [allResonators]
  );

  if (loading) {
    return null;
  }

  const hasContent =
    guide &&
    (guide.teams.length > 0 ||
      guide.synergies.length > 0 ||
      guide.rotationSections.length > 0);

  if (!hasContent) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111114]/60 p-6 text-center">
        <p className={Type.bodyMuted}>
          No recommended team or rotation data is available for {resonator.name} yet.
        </p>
      </div>
    );
  }

  const renderMemberCard = (
    opt: CharacterTeamSlotOption,
    key: string,
    cardClassName?: string
  ) => {
    const member = opt.resonatorId
      ? resonatorById.get(opt.resonatorId)
      : undefined;

    if (member) {
      return (
        <EntityBoxCard
          key={key}
          name={member.name}
          imageUrl={member.iconUrl}
          rarity={member.rarity}
          topLeft={
            member.isBeta ? (
              <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1 py-0.5 font-mono text-[8px] font-semibold text-cyan-300">
                BETA
              </span>
            ) : undefined
          }
          topRight={<ResonatorCornerBadge resonator={member} icons={icons} />}
          onClick={() => setSelectedEntity({ kind: 'resonator', id: member.id })}
          className={cardClassName}
        />
      );
    }

    return (
      <div
        key={key}
        className={cn(
          'flex min-h-[116px] flex-col items-center justify-center rounded-md border border-dashed border-zinc-800 bg-[#111114] p-2 text-center',
          cardClassName
        )}
      >
        <span className="break-words text-xs font-medium text-zinc-300">
          {opt.name}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {guide.teams.length > 0 ? (
        <section className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <h2 className={Type.sectionHeading}>Recommended Teams</h2>
            <span className={Type.monoSmall}>{guide.teams.length} teams</span>
          </div>

          <div className="space-y-4">
            {guide.teams.map((team) => (
              <article
                key={team.id}
                className="space-y-4 rounded-md border border-zinc-800 bg-[#09090b] p-4"
              >
                <h3 className={Type.cardTitle}>{team.name}</h3>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {team.slots.map((slot, sIdx) => (
                    <div key={sIdx} className="space-y-2">
                      <span className="block text-xs font-medium text-zinc-400">
                        Slot {sIdx + 1}
                      </span>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2">
                        {slot.options.map((opt, oIdx) =>
                          renderMemberCard(
                            opt,
                            `${team.id}-s${sIdx}-o${oIdx}-${opt.resonatorId ?? opt.name}`
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {team.comment ? (
                  <p className="border-t border-zinc-800/80 pt-3 text-xs leading-relaxed text-zinc-400">
                    {team.comment}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {guide.synergies.length > 0 ? (
        <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-4 sm:p-5">
          <h2 className={Type.sectionHeading}>Teammate Synergies</h2>
          <div className="space-y-3">
            {guide.synergies.map((syn, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-md border border-zinc-800 bg-[#09090b] p-3.5"
              >
                {syn.options.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {syn.options.map((opt, oIdx) =>
                      renderMemberCard(
                        opt,
                        `syn-${idx}-o${oIdx}-${opt.resonatorId ?? opt.name}`,
                        'w-24 sm:w-28'
                      )
                    )}
                  </div>
                ) : null}
                {syn.comment ? (
                  <p className="text-xs leading-relaxed text-zinc-300">
                    {syn.comment}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {guide.rotationSections.length > 0 ? (
        <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-4 sm:p-5">
          <h2 className={Type.sectionHeading}>Rotation & Gameplay Guide</h2>
          <div className="space-y-3">
            {guide.rotationSections.map((sec, idx) => (
              <div
                key={`${sec.heading}-${idx}`}
                className="space-y-1.5 rounded-md border border-zinc-800 bg-[#09090b] p-3.5"
              >
                <h3 className={Type.cardTitle}>{sec.heading}</h3>
                <div className="space-y-1.5 text-xs leading-relaxed text-zinc-300">
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className={Type.monoSmall}>
            Team & rotation reference synced from Prydwen.gg.
          </p>
        </section>
      ) : null}

      <EntityDetailModal
        seed={selectedEntity}
        resonatorById={resonatorById}
        weaponById={EMPTY_WEAPON_MAP}
        icons={icons}
        onClose={() => setSelectedEntity(null)}
      />
    </div>
  );
}
