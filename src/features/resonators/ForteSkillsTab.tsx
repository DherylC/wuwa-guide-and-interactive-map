import { useMemo, useState } from 'react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { MaterialItemCard } from '../../components/ui/MaterialItemCard.tsx';
import { useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type {
  ForteSkill,
  Resonator,
  ResonatorDossierBundle,
} from '../../types/game.ts';
import { ComboInputInline } from './ComboInputInline.tsx';
import { ResonatorDossierTab } from './ResonatorDossierTab.tsx';

function buildLocalSkillDefinitions(skills: ForteSkill[]): Record<string, string> {
  const defs: Record<string, string> = {};
  for (const skill of skills) {
    if (!skill.description) continue;
    const sections = skill.description.split(/\n(?=###\s+)/);
    for (const sec of sections) {
      const match = sec.match(/^###\s+([^\n]+)\n+([\s\S]+)$/);
      if (match) {
        const heading = match[1].trim().toLowerCase();
        const body = match[2].trim();
        if (heading && body && !defs[heading]) {
          defs[heading] = body;
        }
      }
    }
  }
  return defs;
}

interface ForteSkillsTabProps {
  resonator: Resonator;
  dossier?: ResonatorDossierBundle | null;
  dossierLoading?: boolean;
}

function ForteSkillCard({
  skill,
  shellCreditIcon,
  forteImages,
  localDefinitions,
}: {
  skill: ForteSkill;
  shellCreditIcon?: string;
  forteImages?: string[];
  localDefinitions?: Record<string, string>;
}) {
  const [skillLevel, setSkillLevel] = useState(10);

  // Materials for upgrading into this specific skill level (or Lv. 2 when inspecting Lv. 1)
  const targetCostLevel = skillLevel === 1 ? 2 : skillLevel;
  const levelCost = skill.upgradeCosts?.find((u) => u.level === targetCostLevel);
  const hasScaling = skill.multipliers.length > 0 || (skill.upgradeCosts?.length ?? 0) > 0;
  const showFortePngs =
    skill.category === 'Forte Circuit' && forteImages && forteImages.length > 0;

  return (
    <article className="overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
      <header className="flex items-center gap-3 border-b border-zinc-800 bg-[#0d0d10] px-5 py-3.5">
        {skill.iconUrl ? (
          <AssetImage
            src={skill.iconUrl}
            alt={skill.name}
            fallbackText={skill.name}
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
          />
        ) : null}
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h3 className="font-display text-base font-semibold text-zinc-100">{skill.name}</h3>
          <span className="text-xs text-zinc-400">{skill.category}</span>
        </div>
      </header>

      <div
        className={cn(
          'grid grid-cols-1 gap-6 p-5',
          hasScaling ? 'lg:grid-cols-12' : ''
        )}
      >
        {/* Left Column: Formatted Description */}
        <div className={cn('space-y-4', hasScaling ? 'lg:col-span-6' : '')}>
          <div className="text-xs sm:text-[13px] text-zinc-300">
            <FormattedGameText
              text={skill.description}
              localDefinitions={localDefinitions}
            />
          </div>
        </div>

        {/* Right Column: Independent Slider, Multipliers (percentages), then Materials directly below */}
        {hasScaling ? (
          <div className="space-y-4 border-t border-zinc-800 pt-4 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <CustomSlider
              label="Skill Level"
              value={skillLevel}
              min={1}
              max={10}
              formatValue={(v) => String(v)}
              onChange={setSkillLevel}
            />

            {skill.multipliers.length > 0 ? (
              <div className="divide-y divide-zinc-800/60 overflow-hidden rounded-md border border-zinc-800/80 bg-[#09090b]">
                {skill.multipliers.map((row) => {
                  const val =
                    row.values[Math.min(skillLevel - 1, row.values.length - 1)] ??
                    row.values[0] ??
                    '—';
                  return (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 px-3 py-2 text-xs even:bg-zinc-900/45"
                    >
                      <span className="min-w-0 break-words text-zinc-300">{row.label}</span>
                      <span className="shrink-0 font-mono font-semibold text-zinc-100 tabular-nums">
                        {val}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {levelCost && (levelCost.materials.length > 0 || levelCost.shellCredits > 0) ? (
              <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                <span className={Type.label}>
                  Materials ({skillLevel === 1 ? 'Lv. 1 → Lv. 2' : `Lv. ${skillLevel - 1} → Lv. ${skillLevel}`})
                </span>
                <div className="flex flex-wrap gap-2">
                  {levelCost.shellCredits > 0 ? (
                    <MaterialItemCard
                      itemId="2"
                      name="Shell Credit"
                      iconUrl={shellCreditIcon}
                      rarity={3}
                      count={levelCost.shellCredits}
                    />
                  ) : null}
                  {levelCost.materials.map((m) => (
                    <MaterialItemCard
                      key={m.itemId}
                      itemId={m.itemId}
                      name={m.name}
                      iconUrl={m.iconUrl}
                      rarity={m.rarity}
                      count={m.count}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Full-Width Forte Diagrams */}
        {showFortePngs ? (
          <div className={cn('space-y-2.5 border-t border-zinc-800 pt-4', hasScaling ? 'lg:col-span-12' : '')}>
            <span className={Type.label}>Forte Mechanics Diagrams</span>
            <div className="space-y-3">
              {forteImages.map((imgUrl) => (
                <div
                  key={imgUrl}
                  className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b] p-3"
                >
                  <AssetImage
                    src={imgUrl}
                    alt={`${skill.name} diagram`}
                    fallbackText={skill.name}
                    className="w-full h-auto max-h-[380px] object-contain"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function ForteSkillsTab({ resonator, dossier, dossierLoading }: ForteSkillsTabProps) {
  const icons = useIconCatalog();
  const localTermDefs = useMemo(
    () => buildLocalSkillDefinitions(resonator.forteSkills),
    [resonator.forteSkills]
  );

  return (
    <div className="space-y-8">
      {/* Combat Overview, Skill Branches & Forte Input Flow (from Encore Dossier) */}
      {dossier &&
      (dossier.skillBranches.length > 0 ||
        dossier.comboInputs.length > 0 ||
        dossier.forteImages.length > 0) ? (
        <section className="space-y-4 rounded-lg border border-zinc-800 bg-[#111114] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <h2 className={Type.sectionHeading}>Combat Mechanics & Key Inputs</h2>
            {dossier.combatSummary.length > 0 ? (
              <span className="text-xs text-zinc-400">Encore Forte Breakdown</span>
            ) : null}
          </div>

          {dossier.combatSummary.length > 0 ? (
            <div className="space-y-1.5 text-xs text-zinc-300">
              {dossier.combatSummary.map((line, i) => (
                <p key={i} className="leading-relaxed">
                  <FormattedGameText text={line} localDefinitions={localTermDefs} />
                </p>
              ))}
            </div>
          ) : null}

          {dossier.skillBranches.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {dossier.skillBranches.map((br) => (
                <div
                  key={br.id}
                  className="flex items-start gap-3 rounded-md border border-zinc-800 bg-[#09090b] p-3.5"
                >
                  {br.iconUrl ? (
                    <img
                      src={br.iconUrl}
                      alt=""
                      width={24}
                      height={24}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="pointer-events-none mt-0.5 h-6 w-6 shrink-0 object-contain"
                    />
                  ) : null}
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-100">{br.name}</span>
                      {br.isDefault ? (
                        <span className="rounded border border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <p className="text-zinc-400">
                      <FormattedGameText
                        text={br.description}
                        localDefinitions={localTermDefs}
                      />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {dossier.forteGuideSteps.length > 0 ? (
            <ul className="space-y-1.5 rounded-md border border-zinc-800/80 bg-[#09090b] p-3.5 text-xs text-zinc-300">
              {dossier.forteGuideSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                  <span>
                    <FormattedGameText text={step} localDefinitions={localTermDefs} />
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {dossier.comboInputs.length > 0 ? (
            <div className="space-y-2">
              <span className={Type.label}>Combo Inputs</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dossier.comboInputs.map((combo) => (
                  <div
                    key={combo.id}
                    className="rounded-md border border-zinc-800 bg-[#09090b] p-3"
                  >
                    <ComboInputInline
                      combo={combo}
                      localDefinitions={localTermDefs}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Per-skill cards with independent level sliders */}
      <section className="space-y-4">
        <h2 className={Type.sectionHeading}>Forte & Combat Skills</h2>

        {resonator.forteSkills.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
            <p className={Type.bodyMuted}>
              No Forte skill multipliers found for this Resonator in the local cache.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {resonator.forteSkills.map((skill) => (
              <ForteSkillCard
                key={skill.id}
                skill={skill}
                shellCreditIcon={icons?.shellCreditIcon}
                forteImages={dossier?.forteImages}
                localDefinitions={localTermDefs}
              />
            ))}
          </div>
        )}
      </section>

      {resonator.inherentSkills.length > 0 ? (
        <section className="space-y-3">
          <h2 className={Type.sectionHeading}>Inherent Skills</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {resonator.inherentSkills.map((inherent) => (
              <div
                key={inherent.id}
                className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-4"
              >
                {inherent.iconUrl ? (
                  <AssetImage
                    src={inherent.iconUrl}
                    alt={inherent.name}
                    fallbackText={inherent.name}
                    width={24}
                    height={24}
                    className="mt-0.5 h-6 w-6 shrink-0 object-contain"
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={Type.cardTitle}>{inherent.name}</h3>
                    <span className={Type.monoSmall}>{inherent.unlockRank}</span>
                  </div>
                  <div className="text-xs leading-relaxed text-zinc-400">
                    <FormattedGameText
                      text={inherent.description}
                      localDefinitions={localTermDefs}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* All Resonance Chains lit up cleanly without selector */}
      {resonator.resonanceChains.length > 0 ? (
        <section className="space-y-4">
          <h2 className={Type.sectionHeading}>Resonance Chain</h2>

          <div className="divide-y divide-zinc-800 overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
            {resonator.resonanceChains.map((chain) => (
              <div key={chain.sequence} className="flex items-start gap-3.5 p-4">
                {chain.iconUrl ? (
                  <AssetImage
                    src={chain.iconUrl}
                    alt={chain.name}
                    fallbackText={`S${chain.sequence}`}
                    width={26}
                    height={26}
                    className="mt-0.5 h-6.5 w-6.5 shrink-0 object-contain"
                  />
                ) : (
                  <span className="mt-0.5 flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full border border-amber-500/50 bg-amber-500/15 font-mono text-xs font-semibold text-amber-300">
                    S{chain.sequence}
                  </span>
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-300">
                      S{chain.sequence}
                    </span>
                    <h3 className={Type.cardTitle}>{chain.name}</h3>
                  </div>
                  <div className="text-xs leading-relaxed text-zinc-300">
                    <FormattedGameText
                      text={chain.description}
                      localDefinitions={localTermDefs}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Character Lore, Stories, Evaluation Reports, Cherished Items & Outfits below Resonance Chain */}
      <section className="space-y-4 border-t border-zinc-800 pt-6">
        <h2 className={Type.sectionHeading}>Character Dossier & Lore</h2>
        <ResonatorDossierTab dossier={dossier} loading={dossierLoading} />
      </section>
    </div>
  );
}
