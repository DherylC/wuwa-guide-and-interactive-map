import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  PencilSimple,
  Plus,
  ShareNetwork,
  Trash,
} from '@phosphor-icons/react';
import {
  EchoBadge,
  EchoCostBadge,
  EchoPatternBadge,
  SonataBadge,
  StatBadge,
  WeaponItemBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { db } from '../../db/schema.ts';
import { copyTextToClipboard } from '../../lib/clipboard.ts';
import { encodeBuildShare } from '../../lib/shareCodec.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, Resonator, SonataSet, Weapon } from '../../types/game.ts';
import type { UserBuild } from '../../types/user.ts';
import { BuildEditor } from './BuildEditor.tsx';

interface BuildsTabProps {
  resonator: Resonator;
  weapons: Weapon[];
  sonataSets: SonataSet[];
  echoes: Echo[];
}

export function BuildsTab({
  resonator,
  weapons,
  sonataSets,
  echoes,
}: BuildsTabProps) {
  const savedBuilds = useLiveQuery(
    () => db.userBuilds.where('resonatorId').equals(resonator.id).toArray(),
    [resonator.id]
  );

  const [editingBuild, setEditingBuild] = useState<UserBuild | null>(null);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const weaponMap = new Map(weapons.map((w) => [w.id, w]));
  const sonataMap = new Map(sonataSets.map((s) => [s.id, s]));
  const echoMap = new Map(echoes.map((e) => [e.id, e]));

  const handleCopyShare = async (build: UserBuild) => {
    const token = encodeBuildShare(build);
    const url = `${window.location.origin}/resonators/${resonator.slug}?share=${token}`;
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedId(build.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <h2 className={Type.sectionHeading}>Your Custom Builds</h2>
          {!creating && !editingBuild ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-amber-300"
            >
              <Plus size={14} weight="bold" />
              <span>New Custom Build</span>
            </button>
          ) : null}
        </div>

        {creating || editingBuild ? (
          <div className="woowa-modal-enter">
            <BuildEditor
              resonator={resonator}
              weapons={weapons}
              sonataSets={sonataSets}
              echoes={echoes}
              initialBuild={editingBuild}
              onCancel={() => {
                setCreating(false);
                setEditingBuild(null);
              }}
              onSave={async (build) => {
                await db.userBuilds.put(build);
                setCreating(false);
                setEditingBuild(null);
              }}
            />
          </div>
        ) : null}

        {(savedBuilds ?? []).length === 0 && !creating ? (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111114]/60 p-6 text-center">
            <p className={Type.bodyMuted}>
              No custom builds saved for {resonator.name} yet. Create one to track Echo slots, target stats, and share links.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {(savedBuilds ?? []).map((build) => {
              const weapon = weaponMap.get(build.weaponId);
              const sonata = sonataMap.get(build.sonataSetId);
              const mainEcho = build.echoSlots[0]?.echoId
                ? echoMap.get(build.echoSlots[0].echoId)
                : undefined;

              return (
                <div
                  key={build.id}
                  className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                    <div className="space-y-1.5">
                      <h3 className={Type.cardTitle}>{build.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <WeaponItemBadge
                          weapon={weapon}
                          fallbackName="No weapon"
                          refinement={weapon ? build.weaponRefinement : undefined}
                        />
                        {sonata ? <SonataBadge sonata={sonata} /> : null}
                        <EchoPatternBadge pattern={build.echoPattern} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyShare(build)}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
                      >
                        {copiedId === build.id ? (
                          <>
                            <Check size={13} className="text-emerald-400" />
                            <span>Copied URL</span>
                          </>
                        ) : (
                          <>
                            <ShareNetwork size={13} />
                            <span>Share</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreating(false);
                          setEditingBuild(build);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
                      >
                        <PencilSimple size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${build.name}`}
                        onClick={() => void db.userBuilds.delete(build.id)}
                        className="inline-flex items-center rounded border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                    {mainEcho ? <EchoBadge echo={mainEcho} /> : null}
                    {build.echoSlots.map((slot) => (
                      <span
                        key={slot.slotIndex}
                        className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-[11px]"
                      >
                        <EchoCostBadge cost={slot.cost} />
                        <StatBadge statName={slot.mainStat} className="border-0 bg-transparent px-0 py-0" />
                      </span>
                    ))}
                  </div>

                  {build.notes ? (
                    <p className={Type.bodyMuted}>
                      <FormattedGameText text={build.notes} />
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
