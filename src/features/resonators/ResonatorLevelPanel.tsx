import { useState } from 'react';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { MaterialItemCard } from '../../components/ui/MaterialItemCard.tsx';
import { StatRowsGrid } from '../../components/ui/StatRowsGrid.tsx';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import {
  LEVEL_STOPS,
  computeLevelCosts,
  resolveResonatorStatsAtLevel,
} from '../../lib/levelExp.ts';
import { Type } from '../../styles/Type.ts';
import type { Resonator, ResonatorStatNode } from '../../types/game.ts';

interface ResonatorLevelPanelProps {
  resonator: Resonator;
}

function resolveSimpleNode(node: ResonatorStatNode): { statName: string; statValue: string } {
  if (node.statName && node.statValue) {
    return { statName: node.statName, statValue: node.statValue };
  }
  const byMatch = node.description.match(/^(.*?)\s+increased\s+by\s+([+-]?\d+(?:\.\d+)?%?)/i);
  if (byMatch) {
    return { statName: byMatch[1].trim(), statValue: byMatch[2].trim() };
  }
  return {
    statName: node.title.replace(/[+:]+$/, '').trim() || 'Bonus Stat',
    statValue: '',
  };
}

export function ResonatorLevelPanel({ resonator }: ResonatorLevelPanelProps) {
  const [level, setLevel] = useState(90);
  const icons = useIconCatalog();

  const statAtLevel = resolveResonatorStatsAtLevel(resonator, level);

  const costs = computeLevelCosts('resonator', level, resonator.rarity, resonator.ascensions);

  const statRows = [
    { statName: 'HP', value: statAtLevel.hp.toLocaleString() },
    { statName: 'ATK', value: statAtLevel.atk.toLocaleString() },
    { statName: 'DEF', value: statAtLevel.def.toLocaleString() },
    { statName: 'Energy Regen', value: `${resonator.baseStats.energyRegen}%` },
    { statName: 'Crit. Rate', value: `${resonator.baseStats.critRate}%` },
    { statName: 'Crit. DMG', value: `${resonator.baseStats.critDmg}%` },
    ...(resonator.baseStats.tuneBreakBoost
      ? [
          {
            statName: 'Tune Break Boost',
            value: String(resonator.baseStats.tuneBreakBoost),
          },
        ]
      : []),
  ];

  return (
    <section className="space-y-5 rounded-lg border border-zinc-800 bg-[#111114] p-5">
      <div className="space-y-4">
        <CustomSlider
          label="Resonator Level"
          value={level}
          min={1}
          max={90}
          step={1}
          quickStops={LEVEL_STOPS}
          formatValue={(v) => `Lv. ${v}`}
          onChange={setLevel}
        />

        <StatRowsGrid rows={statRows} />
      </div>

      {level > 1 ? (
        <div className="space-y-2.5 border-t border-zinc-800 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={Type.label}>Materials (Lv. 1 → Lv. {level})</span>
            <span className={Type.monoSmall}>
              {costs.totalExp.toLocaleString()} EXP ·{' '}
              {costs.totalShellCredits.toLocaleString()} Shell Credits
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {costs.premiumUnitCount > 0 ? (
              <MaterialItemCard
                name="Premium Resonance Potion"
                iconUrl={icons?.expPotionIcon}
                rarity={4}
                count={costs.premiumUnitCount}
              />
            ) : null}

            {costs.totalShellCredits > 0 ? (
              <MaterialItemCard
                itemId="2"
                name="Shell Credit"
                iconUrl={icons?.shellCreditIcon}
                rarity={3}
                count={costs.totalShellCredits}
              />
            ) : null}

            {costs.materials.map((mat) => (
              <MaterialItemCard
                key={mat.itemId}
                itemId={mat.itemId}
                name={mat.name}
                iconUrl={mat.iconUrl}
                rarity={mat.rarity}
                count={mat.count}
              />
            ))}
          </div>
        </div>
      ) : null}

      {resonator.statNodes && resonator.statNodes.length > 0 ? (
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <span className={Type.label}>
            Forte Stat Bonus Nodes ({resonator.statNodes.length})
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {resonator.statNodes.map((node) => {
              const { statName, statValue } = resolveSimpleNode(node);
              const statIcon = node.iconUrl || resolveStatIcon(icons, statName);
              return (
                <div
                  key={node.id}
                  title={node.description}
                  className="flex items-center gap-2 rounded-md border border-zinc-800 bg-[#09090b] px-2.5 py-1.5 text-xs"
                >
                  {statIcon ? (
                    <img
                      src={statIcon}
                      alt=""
                      width={16}
                      height={16}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="pointer-events-none h-4 w-4 shrink-0 object-contain"
                    />
                  ) : null}
                  <span className="break-words text-zinc-200">
                    {statValue ? (
                      <>
                        <strong className="font-mono font-semibold text-amber-300 tabular-nums">
                          {statValue}
                        </strong>{' '}
                        {statName}
                      </>
                    ) : (
                      statName
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
