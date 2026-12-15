import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  PencilSimple,
  Plus,
  ShareNetwork,
  Trash,
} from '@phosphor-icons/react';
import { db } from '../../db/schema.ts';
import { copyTextToClipboard } from '../../lib/clipboard.ts';
import { encodeRotationShare } from '../../lib/shareCodec.ts';
import { Type } from '../../styles/Type.ts';
import type { Resonator } from '../../types/game.ts';
import type { RotationStep, UserRotation } from '../../types/user.ts';
import { RotationEditor } from './RotationEditor.tsx';

interface RotationsTabProps {
  resonator: Resonator;
  allResonators: Resonator[];
}

function findActionSkillIcon(
  res: Resonator | undefined,
  action: string
): string | undefined {
  if (!res) return undefined;
  const lower = action.toLowerCase();
  if (lower.includes('lib')) {
    return res.forteSkills.find((s) => s.category === 'Resonance Liberation')?.iconUrl;
  }
  if (lower.includes('skill') || lower === 'e') {
    return res.forteSkills.find((s) => s.category === 'Resonance Skill')?.iconUrl;
  }
  if (lower.includes('forte') || lower.includes('heavy') || lower.includes('basic')) {
    return res.forteSkills.find((s) => s.category === 'Forte Circuit')?.iconUrl;
  }
  if (lower.includes('intro')) {
    return res.forteSkills.find((s) => s.category === 'Intro Skill')?.iconUrl;
  }
  if (lower.includes('outro') || lower.includes('swap')) {
    return res.forteSkills.find((s) => s.category === 'Outro Skill')?.iconUrl;
  }
  return undefined;
}

function TimelineList({
  steps,
  resonatorByName,
}: {
  steps: Array<Omit<RotationStep, 'id' | 'resonatorId'> & { id?: string }>;
  resonatorByName: Map<string, Resonator>;
}) {
  return (
    <ol className="relative space-y-2.5 pl-5 before:absolute before:top-2 before:bottom-2 before:left-1.5 before:w-px before:bg-zinc-800">
      {steps.map((step, index) => {
        const res = resonatorByName.get(step.resonatorName.toLowerCase());
        const actionIcon = findActionSkillIcon(res, step.action);
        return (
          <li
            key={step.id ?? `${step.resonatorName}-${index}`}
            className="relative flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-800/90 bg-[#09090b] px-3.5 py-2.5 text-xs"
          >
            <span className="absolute top-1/2 -left-[18px] h-2 w-2 -translate-y-1/2 rounded-full border border-zinc-950 bg-amber-400" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-zinc-500">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-medium text-zinc-100">
                {res?.iconUrl ? (
                  <img
                    src={res.iconUrl}
                    alt=""
                    width={16}
                    height={16}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="pointer-events-none h-4 w-4 shrink-0 rounded-sm object-cover"
                  />
                ) : null}
                <span>{step.resonatorName}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[11px] text-cyan-300">
                {actionIcon ? (
                  <img
                    src={actionIcon}
                    alt=""
                    width={13}
                    height={13}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
                  />
                ) : null}
                <span>{step.action}</span>
              </span>
              <span className="text-zinc-200">{step.label}</span>
            </div>
            <div className="flex items-center gap-3">
              {step.timingNote ? (
                <span className="text-[11px] text-zinc-400">{step.timingNote}</span>
              ) : null}
              {typeof step.concertoDelta === 'number' && step.concertoDelta > 0 ? (
                <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                  +{step.concertoDelta} Concerto
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function RotationsTab({
  resonator,
  allResonators,
}: RotationsTabProps) {
  const savedRotations = useLiveQuery(
    () => db.userRotations.where('resonatorId').equals(resonator.id).toArray(),
    [resonator.id]
  );

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<UserRotation | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resonatorMap = new Map(allResonators.map((r) => [r.id, r]));
  const resonatorByName = new Map(allResonators.map((r) => [r.name.toLowerCase(), r]));

  const handleCopyShare = async (rot: UserRotation) => {
    const token = encodeRotationShare(rot);
    const url = `${window.location.origin}/resonators/${resonator.slug}?share=${token}`;
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedId(rot.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <h2 className={Type.sectionHeading}>Your Custom Rotations</h2>
          {!creating && !editing ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-amber-300"
            >
              <Plus size={14} weight="bold" />
              <span>New Rotation</span>
            </button>
          ) : null}
        </div>

        {creating || editing ? (
          <div className="woowa-modal-enter">
            <RotationEditor
              resonator={resonator}
              allResonators={allResonators}
              initialRotation={editing}
              onCancel={() => {
                setCreating(false);
                setEditing(null);
              }}
              onSave={async (rot) => {
                await db.userRotations.put(rot);
                setCreating(false);
                setEditing(null);
              }}
            />
          </div>
        ) : null}

        {(savedRotations ?? []).length === 0 && !creating ? (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111114]/60 p-6 text-center">
            <p className={Type.bodyMuted}>
              No custom rotations saved for {resonator.name} yet. Build a 3-Resonator Concerto sequence and share it by URL.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {(savedRotations ?? []).map((rot) => {
              const teamNames = rot.teamResonatorIds
                .map((id) => resonatorMap.get(id)?.name)
                .filter((n): n is string => Boolean(n));

              return (
                <article
                  key={rot.id}
                  className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                    <div className="space-y-1">
                      <h3 className={Type.cardTitle}>{rot.name}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        <span>{teamNames.join(' · ') || resonator.name}</span>
                        {rot.cycleDurationSeconds ? (
                          <span className="font-mono text-amber-300">
                            ~{rot.cycleDurationSeconds}s
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyShare(rot)}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
                      >
                        {copiedId === rot.id ? (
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
                          setEditing(rot);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
                      >
                        <PencilSimple size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${rot.name}`}
                        onClick={() => void db.userRotations.delete(rot.id)}
                        className="inline-flex items-center rounded border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                  </div>

                  <TimelineList steps={rot.steps} resonatorByName={resonatorByName} />
                  {rot.notes ? <p className={Type.bodyMuted}>{rot.notes}</p> : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
