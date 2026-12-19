import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowSquareOut, X } from '@phosphor-icons/react';
import { useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import {
  LEVEL_STOPS,
  computeLevelCosts,
  resolveWeaponStatsAtLevel,
} from '../../lib/levelExp.ts';
import { Type } from '../../styles/Type.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import {
  AttributeBadge,
  RarityBadge,
  StatBadge,
  WeaponTypeBadge,
} from './AttributeBadge.tsx';
import { CustomSlider } from './CustomSlider.tsx';
import { FormattedGameText } from './FormattedGameText.tsx';
import { MaterialItemCard } from './MaterialItemCard.tsx';
import { StatRowsGrid } from './StatRowsGrid.tsx';

export interface EntityModalSeed {
  kind: 'resonator' | 'weapon';
  id: string;
}

interface EntityDetailModalProps {
  seed: EntityModalSeed | null;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons?: IconCatalog | undefined;
  onClose: () => void;
}

export function EntityDetailModal({
  seed,
  resonatorById,
  weaponById,
  icons: iconsProp,
  onClose,
}: EntityDetailModalProps) {
  const catalogIcons = useIconCatalog();
  const icons = iconsProp ?? catalogIcons;

  const open = seed !== null;
  const { zIndex, handleClose, dismissForNavigation } = useModalLayer(
    open,
    'entity-detail',
    onClose
  );
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [weaponLevel, setWeaponLevel] = useState<number>(90);

  useEffect(() => {
    setWeaponLevel(90);
    if (seed && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [seed]);

  const resonator =
    seed?.kind === 'resonator' ? resonatorById.get(seed.id) : undefined;
  const weapon = seed?.kind === 'weapon' ? weaponById.get(seed.id) : undefined;

  const activeLevelStats = useMemo(
    () => (weapon ? resolveWeaponStatsAtLevel(weapon, weaponLevel) : null),
    [weapon, weaponLevel]
  );

  const levelCosts = useMemo(
    () =>
      weapon
        ? computeLevelCosts('weapon', weaponLevel, weapon.rarity, weapon.ascensions)
        : null,
    [weapon, weaponLevel]
  );

  if (!seed) return null;

  const displayName = resonator?.name ?? weapon?.name ?? seed.id;
  const displayRarity = resonator?.rarity ?? weapon?.rarity ?? 3;
  const headerIcon = resonator?.iconUrl ?? weapon?.iconUrl ?? '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={displayName}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 p-5">
          <div className="flex items-start gap-3.5">
            <AssetImage
              src={headerIcon}
              alt={displayName}
              fallbackText={displayName}
              width={64}
              height={64}
              fit={seed.kind === 'weapon' ? 'contain' : 'cover'}
              className="h-16 w-16 shrink-0 rounded-md border border-zinc-800 bg-[#09090b] p-1"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={Type.sectionHeading}>{displayName}</h2>
                {resonator?.isBeta || weapon?.isBeta ? (
                  <span className="rounded border border-cyan-500/50 bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                    BETA
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RarityBadge rarity={displayRarity} size={13} />
                {resonator ? (
                  <>
                    <AttributeBadge
                      attribute={resonator.attribute}
                      iconUrl={
                        resonator.elementIconUrl ||
                        icons?.attributes[resonator.attribute]
                      }
                    />
                    <WeaponTypeBadge
                      weaponType={resonator.weaponType}
                      iconUrl={
                        resonator.weaponIconUrl ||
                        icons?.weaponTypes[resonator.weaponType]
                      }
                    />
                  </>
                ) : weapon ? (
                  <WeaponTypeBadge
                    weaponType={weapon.weaponType}
                    iconUrl={
                      weapon.weaponIconUrl ||
                      icons?.weaponTypes[weapon.weaponType]
                    }
                  />
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close details"
            onClick={handleClose}
            className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        <div
          ref={contentRef}
          className="space-y-4 overflow-y-auto overscroll-contain p-5 text-xs"
        >
          {resonator ? (
            <>
              <div className="space-y-1.5">
                <span className={Type.label}>Lv. 90 Base Stats</span>
                <div className="flex flex-wrap gap-2">
                  <StatBadge
                    statName="HP"
                    value={resonator.baseStats.hp.toLocaleString()}
                  />
                  <StatBadge
                    statName="ATK"
                    value={resonator.baseStats.atk.toLocaleString()}
                  />
                  <StatBadge
                    statName="DEF"
                    value={resonator.baseStats.def.toLocaleString()}
                  />
                </div>
              </div>

              {resonator.description ? (
                <div className="space-y-1 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Overview</span>
                  <p className="leading-relaxed text-zinc-300">
                    <FormattedGameText text={resonator.description} />
                  </p>
                </div>
              ) : null}
            </>
          ) : weapon && activeLevelStats && levelCosts ? (
            <>
              <div className="space-y-3 border-b border-zinc-800 pb-4">
                <CustomSlider
                  label="Weapon Level"
                  value={weaponLevel}
                  min={1}
                  max={90}
                  step={1}
                  quickStops={LEVEL_STOPS}
                  formatValue={(v) => `Lv. ${v}`}
                  onChange={setWeaponLevel}
                />

                <StatRowsGrid
                  rows={[
                    { statName: 'ATK', value: String(activeLevelStats.baseAtk) },
                    {
                      statName: weapon.substatName,
                      value: activeLevelStats.substatValue,
                      iconUrl: weapon.substatIconUrl,
                    },
                  ]}
                />
              </div>

              <div className="space-y-1.5 border-b border-zinc-800 pb-4">
                <h3 className={Type.cardTitle}>{weapon.passiveName}</h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  <FormattedGameText text={weapon.passiveDescription} />
                </p>
              </div>

              {weaponLevel > 1 ? (
                <div
                  className={cn(
                    'space-y-2.5',
                    weapon.description ? 'border-b border-zinc-800 pb-4' : ''
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={Type.label}>
                      Materials (Lv. 1 → Lv. {weaponLevel})
                    </span>
                    <span className={Type.monoSmall}>
                      {levelCosts.totalExp.toLocaleString()} EXP ·{' '}
                      {levelCosts.totalShellCredits.toLocaleString()} SC
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {levelCosts.premiumUnitCount > 0 ? (
                      <MaterialItemCard
                        name="Premium Energy Core"
                        iconUrl={icons?.energyCoreIcon}
                        rarity={4}
                        count={levelCosts.premiumUnitCount}
                      />
                    ) : null}
                    {levelCosts.totalShellCredits > 0 ? (
                      <MaterialItemCard
                        itemId="2"
                        name="Shell Credit"
                        iconUrl={icons?.shellCreditIcon}
                        rarity={3}
                        count={levelCosts.totalShellCredits}
                      />
                    ) : null}
                    {levelCosts.materials.map((mat) => (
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

              {weapon.description ? (
                <p className={cn(Type.bodyMuted, 'break-words')}>
                  {weapon.description}
                </p>
              ) : null}
            </>
          ) : (
            <p className={Type.bodyMuted}>
              Catalog metadata is not available for this entry.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
          {resonator ? (
            <Link
              to={`/resonators/${resonator.slug}`}
              onClick={dismissForNavigation}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
            >
              <span>View Resonator Page</span>
              <ArrowSquareOut size={13} />
            </Link>
          ) : weapon ? (
            <Link
              to="/compendium?tab=weapons"
              onClick={dismissForNavigation}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
            >
              <span>View in Weapons Compendium</span>
              <ArrowSquareOut size={13} />
            </Link>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
