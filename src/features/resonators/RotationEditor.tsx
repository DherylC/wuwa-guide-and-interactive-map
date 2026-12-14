import { type FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { Type } from '../../styles/Type.ts';
import type { Resonator } from '../../types/game.ts';
import type {
  RotationActionType,
  RotationStep,
  UserRotation,
} from '../../types/user.ts';

interface RotationEditorProps {
  resonator: Resonator;
  allResonators: Resonator[];
  initialRotation?: UserRotation | null;
  onSave: (rotation: UserRotation) => Promise<void>;
  onCancel: () => void;
}

const ACTION_OPTIONS: RotationActionType[] = [
  'Intro',
  'Basic',
  'Heavy',
  'Skill',
  'Forte',
  'Liberation',
  'Echo',
  'Outro',
  'Swap',
];

export function RotationEditor({
  resonator,
  allResonators,
  initialRotation,
  onSave,
  onCancel,
}: RotationEditorProps) {
  const [name, setName] = useState(
    initialRotation?.name ?? `${resonator.name} Team Rotation`
  );
  const [mate1Id, setMate1Id] = useState(
    initialRotation?.teamResonatorIds[1] ?? ''
  );
  const [mate2Id, setMate2Id] = useState(
    initialRotation?.teamResonatorIds[2] ?? ''
  );
  const [cycleDuration, setCycleDuration] = useState<string>(
    initialRotation?.cycleDurationSeconds ? String(initialRotation.cycleDurationSeconds) : '24'
  );
  const [steps, setSteps] = useState<RotationStep[]>(
    initialRotation?.steps.length
      ? initialRotation.steps
      : [
          {
            id: crypto.randomUUID(),
            resonatorId: resonator.id,
            resonatorName: resonator.name,
            action: 'Intro',
            label: 'Intro -> Skill -> Liberation',
            concertoDelta: 50,
          },
        ]
  );
  const [notes, setNotes] = useState(initialRotation?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const resonatorOptions = allResonators
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r) => ({ value: r.id, label: r.name, hint: r.attribute, iconUrl: r.iconUrl }));

  const activeTeamIds = [resonator.id, mate1Id, mate2Id].filter(Boolean);
  const teamOptions = activeTeamIds
    .map((id) => allResonators.find((r) => r.id === id))
    .filter((r): r is Resonator => Boolean(r))
    .map((r) => ({ value: r.id, label: r.name }));

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        resonatorId: resonator.id,
        resonatorName: resonator.name,
        action: 'Skill',
        label: 'Resonance Skill',
        concertoDelta: 25,
      },
    ]);
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const now = new Date().toISOString();
    const parsedDuration = parseInt(cycleDuration, 10);
    const record: UserRotation = {
      id: initialRotation?.id ?? crypto.randomUUID(),
      resonatorId: resonator.id,
      name: name.trim() || `${resonator.name} Rotation`,
      teamResonatorIds: activeTeamIds,
      cycleDurationSeconds: Number.isFinite(parsedDuration) ? parsedDuration : undefined,
      steps,
      notes: notes.trim(),
      createdAt: initialRotation?.createdAt ?? now,
      updatedAt: now,
    };
    try {
      await onSave(record);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-5 rounded-lg border border-amber-500/30 bg-[#111114] p-5"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <h3 className={Type.sectionHeading}>
          {initialRotation ? 'Edit Saved Rotation' : 'Create Custom Rotation'}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-zinc-400 hover:text-zinc-200"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="rot-name" className={Type.label}>
            Rotation Title
          </label>
          <input
            id="rot-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="h-9 rounded-md border border-zinc-800 bg-[#09090b] px-3 text-sm text-zinc-100 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        <CustomSelect
          label="Slot 2 (Sub-DPS / Flex)"
          value={mate1Id}
          onChange={setMate1Id}
          placeholder="Select teammate…"
          options={resonatorOptions}
        />

        <CustomSelect
          label="Slot 3 (Support / Healer)"
          value={mate2Id}
          onChange={setMate2Id}
          placeholder="Select teammate…"
          options={resonatorOptions}
        />
      </div>

      <div className="space-y-3 border-t border-zinc-800 pt-4">
        <div className="flex items-center justify-between">
          <span className={Type.label}>Sequence Timeline</span>
          <button
            type="button"
            onClick={addStep}
            className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
          >
            <Plus size={13} />
            <span>Add Step</span>
          </button>
        </div>

        <div className="space-y-2">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className="grid grid-cols-1 gap-2 rounded-md border border-zinc-800 bg-[#09090b] p-3 lg:grid-cols-12 lg:items-center"
            >
              <div className="lg:col-span-3">
                <CustomSelect
                  value={step.resonatorId}
                  onChange={(id) => {
                    const found = allResonators.find((r) => r.id === id);
                    setSteps((prev) =>
                      prev.map((s) =>
                        s.id === step.id
                          ? { ...s, resonatorId: id, resonatorName: found?.name ?? s.resonatorName }
                          : s
                      )
                    );
                  }}
                  options={teamOptions.length > 0 ? teamOptions : [{ value: resonator.id, label: resonator.name }]}
                />
              </div>

              <div className="lg:col-span-2">
                <CustomSelect
                  value={step.action}
                  onChange={(action) =>
                    setSteps((prev) =>
                      prev.map((s) =>
                        s.id === step.id
                          ? { ...s, action: action as RotationActionType }
                          : s
                      )
                    )
                  }
                  options={ACTION_OPTIONS.map((a) => ({ value: a, label: a }))}
                />
              </div>

              <input
                type="text"
                aria-label={`Step ${idx + 1} action description`}
                value={step.label}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((s) => (s.id === step.id ? { ...s, label: e.target.value } : s))
                  )
                }
                placeholder="Skill sequence / combo…"
                className="h-9 rounded-md border border-zinc-800 bg-[#111114] px-2.5 text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none lg:col-span-4"
              />

              <input
                type="number"
                aria-label={`Step ${idx + 1} concerto energy`}
                value={step.concertoDelta ?? 0}
                min={0}
                max={100}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((s) =>
                      s.id === step.id
                        ? { ...s, concertoDelta: Number(e.target.value) || 0 }
                        : s
                    )
                  )
                }
                placeholder="+Concerto"
                className="h-9 rounded-md border border-zinc-800 bg-[#111114] px-2.5 font-mono text-xs text-cyan-300 focus:border-amber-500/60 focus:outline-none lg:col-span-2"
              />

              <div className="flex items-center justify-end gap-1 lg:col-span-1">
                <button
                  type="button"
                  aria-label="Move step up"
                  disabled={idx === 0}
                  onClick={() => moveStep(idx, -1)}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Move step down"
                  disabled={idx === steps.length - 1}
                  onClick={() => moveStep(idx, 1)}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Remove step"
                  disabled={steps.length <= 1}
                  onClick={() =>
                    setSteps((prev) => prev.filter((s) => s.id !== step.id))
                  }
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-rose-300 disabled:opacity-30"
                >
                  <Trash size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rot-duration" className={Type.label}>
            Cycle Duration (s)
          </label>
          <input
            id="rot-duration"
            type="number"
            value={cycleDuration}
            onChange={(e) => setCycleDuration(e.target.value)}
            className="h-9 rounded-md border border-zinc-800 bg-[#09090b] px-3 font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-3">
          <label htmlFor="rot-notes" className={Type.label}>
            Rotation Notes
          </label>
          <input
            id="rot-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Swap cancel windows, Concerto thresholds…"
            className="h-9 rounded-md border border-zinc-800 bg-[#09090b] px-3 text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-amber-400 px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-amber-300 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Rotation'}
        </button>
      </div>
    </form>
  );
}
