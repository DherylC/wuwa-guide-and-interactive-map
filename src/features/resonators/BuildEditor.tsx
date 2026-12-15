import { type FormEvent, useMemo, useState } from 'react';
import { Heart } from '@phosphor-icons/react';
import { EchoCostBadge } from '../../components/ui/AttributeBadge.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo, Resonator, SonataSet, Weapon } from '../../types/game.ts';
import type { EchoSetupPattern, EchoSlotConfig, UserBuild } from '../../types/user.ts';

interface BuildEditorProps {
  resonator: Resonator;
  weapons: Weapon[];
  sonataSets: SonataSet[];
  echoes: Echo[];
  initialBuild?: UserBuild | null;
  onSave: (build: UserBuild) => Promise<void>;
  onCancel: () => void;
}

const SUBSTAT_CHOICES = [
  'Crit. Rate',
  'Crit. DMG',
  'ATK%',
  'Energy Regen',
  'Resonance Skill DMG',
  'Resonance Liberation DMG',
  'Basic Attack DMG',
  'Heavy Attack DMG',
  'HP%',
  'DEF%',
];

function createDefaultSlots(pattern: EchoSetupPattern, attribute: string): EchoSlotConfig[] {
  if (pattern === '4-4-1-1-1') {
    return [
      { slotIndex: 0, cost: 4, mainStat: 'Crit. Rate' },
      { slotIndex: 1, cost: 4, mainStat: 'Crit. DMG' },
      { slotIndex: 2, cost: 1, mainStat: 'ATK%' },
      { slotIndex: 3, cost: 1, mainStat: 'ATK%' },
      { slotIndex: 4, cost: 1, mainStat: 'ATK%' },
    ];
  }
  return [
    { slotIndex: 0, cost: 4, mainStat: 'Crit. Rate' },
    { slotIndex: 1, cost: 3, mainStat: `${attribute} DMG%` },
    { slotIndex: 2, cost: 3, mainStat: `${attribute} DMG%` },
    { slotIndex: 3, cost: 1, mainStat: 'ATK%' },
    { slotIndex: 4, cost: 1, mainStat: 'ATK%' },
  ];
}

export function BuildEditor({
  resonator,
  weapons,
  sonataSets,
  echoes,
  initialBuild,
  onSave,
  onCancel,
}: BuildEditorProps) {
  const icons = useIconCatalog();
  const matchingWeapons = useMemo(
    () =>
      weapons
        .filter((w) => w.weaponType === resonator.weaponType)
        .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name)),
    [weapons, resonator.weaponType]
  );

  const [name, setName] = useState(initialBuild?.name ?? `${resonator.name} Custom Build`);
  const [weaponId, setWeaponId] = useState(
    initialBuild?.weaponId || matchingWeapons[0]?.id || ''
  );
  const [refinement, setRefinement] = useState<number>(initialBuild?.weaponRefinement ?? 1);
  const [sonataSetId, setSonataSetId] = useState(
    initialBuild?.sonataSetId || sonataSets[0]?.id || ''
  );
  const [pattern, setPattern] = useState<EchoSetupPattern>(
    initialBuild?.echoPattern ?? '4-3-3-1-1'
  );
  const [echoSlots, setEchoSlots] = useState<EchoSlotConfig[]>(
    initialBuild?.echoSlots.length
      ? initialBuild.echoSlots
      : createDefaultSlots('4-3-3-1-1', resonator.attribute)
  );
  const [substats, setSubstats] = useState<string[]>(
    initialBuild?.substatPriority.length
      ? initialBuild.substatPriority
      : ['Crit. Rate', 'Crit. DMG', 'ATK%', 'Energy Regen']
  );
  const [targetAtk, setTargetAtk] = useState(initialBuild?.targetStats.atk ?? '2,100+');
  const [targetCr, setTargetCr] = useState(initialBuild?.targetStats.critRate ?? '70%');
  const [targetCd, setTargetCd] = useState(initialBuild?.targetStats.critDmg ?? '250%');
  const [targetEr, setTargetEr] = useState(initialBuild?.targetStats.energyRegen ?? '125%');
  const [notes, setNotes] = useState(initialBuild?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const cost4EchoOptions = useMemo(
    () =>
      echoes
        .filter((e) => e.cost === 4)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((e) => ({ value: e.id, label: e.name, iconUrl: e.iconUrl })),
    [echoes]
  );

  const handlePatternChange = (next: EchoSetupPattern) => {
    setPattern(next);
    setEchoSlots(createDefaultSlots(next, resonator.attribute));
  };

  const toggleSubstat = (stat: string) => {
    setSubstats((prev) =>
      prev.includes(stat) ? prev.filter((s) => s !== stat) : [...prev, stat].slice(0, 6)
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const now = new Date().toISOString();
    const record: UserBuild = {
      id: initialBuild?.id ?? crypto.randomUUID(),
      resonatorId: resonator.id,
      name: name.trim() || `${resonator.name} Build`,
      weaponId,
      weaponRefinement: (Math.min(5, Math.max(1, refinement)) as 1 | 2 | 3 | 4 | 5),
      sonataSetId,
      echoPattern: pattern,
      echoSlots,
      substatPriority: substats,
      targetStats: {
        atk: targetAtk,
        critRate: targetCr,
        critDmg: targetCd,
        energyRegen: targetEr,
      },
      notes: notes.trim(),
      createdAt: initialBuild?.createdAt ?? now,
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
          {initialBuild ? 'Edit Saved Build' : 'Create Custom Build'}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-zinc-400 hover:text-zinc-200"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="build-name" className={Type.label}>
            Build Name
          </label>
          <input
            id="build-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="h-9 rounded-md border border-zinc-800 bg-[#09090b] px-3 text-sm text-zinc-100 focus:border-amber-500/60 focus:outline-none"
          />
        </div>

        <CustomSelect
          label={`Weapon (${resonator.weaponType})`}
          value={weaponId}
          onChange={setWeaponId}
          options={matchingWeapons.map((w) => ({
            value: w.id,
            label: w.name,
            iconUrl: w.iconUrl,
            hint: `${w.rarity}★`,
          }))}
        />

        <CustomSlider
          label="Weapon Refinement"
          value={refinement}
          min={1}
          max={5}
          formatValue={(v) => `R${v}`}
          onChange={setRefinement}
        />

        <CustomSelect
          label="Primary Sonata Set"
          value={sonataSetId}
          onChange={setSonataSetId}
          options={sonataSets.map((s) => ({
            value: s.id,
            label: s.name,
            iconUrl: s.iconUrl,
          }))}
        />
      </div>

      <div className="space-y-3 border-t border-zinc-800 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={Type.label}>Echo Cost Pattern & Slots</span>
          <SegmentedControl
            ariaLabel="Echo cost setup"
            value={pattern}
            onChange={handlePatternChange}
            options={[
              { value: '4-3-3-1-1', label: '(4)(3)(3)(1)(1)' },
              { value: '4-4-1-1-1', label: '(4)(4)(1)(1)(1)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {echoSlots.map((slot, idx) => (
            <div
              key={slot.slotIndex}
              className="space-y-2 rounded-md border border-zinc-800 bg-[#09090b] p-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-zinc-400">
                  Slot {idx + 1} {idx === 0 ? '(Main)' : ''}
                </span>
                <EchoCostBadge cost={slot.cost} />
              </div>

              {idx === 0 ? (
                <CustomSelect
                  value={slot.echoId ?? ''}
                  onChange={(val) =>
                    setEchoSlots((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, echoId: val } : s))
                    )
                  }
                  placeholder="Active 4-Cost Echo"
                  options={cost4EchoOptions}
                />
              ) : null}

              <CustomSelect
                value={slot.mainStat}
                onChange={(val) =>
                  setEchoSlots((prev) =>
                    prev.map((s, i) => (i === idx ? { ...s, mainStat: val } : s))
                  )
                }
                options={
                  slot.cost === 4
                    ? ['Crit. Rate', 'Crit. DMG', 'ATK%', 'HP%', 'Healing Bonus'].map((v) => ({
                        value: v,
                        label: v,
                        iconUrl: resolveStatIcon(icons, v),
                      }))
                    : slot.cost === 3
                      ? [
                          `${resonator.attribute} DMG%`,
                          'Energy Regen%',
                          'ATK%',
                          'HP%',
                          'DEF%',
                        ].map((v) => ({
                          value: v,
                          label: v,
                          iconUrl: resolveStatIcon(icons, v),
                        }))
                      : ['ATK%', 'HP%', 'DEF%'].map((v) => ({
                          value: v,
                          label: v,
                          iconUrl: resolveStatIcon(icons, v),
                        }))
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-zinc-800 pt-4">
        <span className={Type.label}>Substat Priority (up to 6)</span>
        <div className="flex flex-wrap gap-1.5">
          {SUBSTAT_CHOICES.map((stat) => {
            const active = substats.includes(stat);
            const isHp = stat.toLowerCase() === 'hp' || stat.toLowerCase() === 'hp%';
            const icon = isHp ? undefined : resolveStatIcon(icons, stat);
            return (
              <button
                key={stat}
                type="button"
                onClick={() => toggleSubstat(stat)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors',
                  active
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-400 hover:text-zinc-200'
                )}
              >
                {isHp ? (
                  <Heart size={13} weight="bold" className="shrink-0 text-zinc-200" />
                ) : icon ? (
                  <img src={icon} alt="" width={13} height={13} draggable={false} onContextMenu={(e) => e.preventDefault()} className="pointer-events-none h-3.5 w-3.5 object-contain" />
                ) : null}
                <span>{stat}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-zinc-800 pt-4 sm:grid-cols-4">
        {[
          { id: 't-atk', label: 'Target ATK', val: targetAtk, set: setTargetAtk },
          { id: 't-cr', label: 'Target Crit Rate', val: targetCr, set: setTargetCr },
          { id: 't-cd', label: 'Target Crit DMG', val: targetCd, set: setTargetCd },
          { id: 't-er', label: 'Target ER', val: targetEr, set: setTargetEr },
        ].map((field) => (
          <div key={field.id} className="flex flex-col gap-1">
            <label htmlFor={field.id} className={Type.label}>
              {field.label}
            </label>
            <input
              id={field.id}
              type="text"
              value={field.val}
              onChange={(e) => field.set(e.target.value)}
              className="h-8 rounded border border-zinc-800 bg-[#09090b] px-2.5 font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="build-notes" className={Type.label}>
          Notes
        </label>
        <textarea
          id="build-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Weapon swap thresholds, ER breakpoints, or echo tuning notes…"
          className="rounded-md border border-zinc-800 bg-[#09090b] p-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
        />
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
          {saving ? 'Saving…' : 'Save Build'}
        </button>
      </div>
    </form>
  );
}
