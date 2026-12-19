import type { IconCatalog, Resonator } from '../../types/game.ts';

interface ResonatorCornerBadgeProps {
  resonator: Resonator;
  icons?: IconCatalog | undefined;
}

export function ResonatorCornerBadge({
  resonator,
  icons,
}: ResonatorCornerBadgeProps) {
  const elemIcon =
    resonator.elementIconUrl || icons?.attributes[resonator.attribute];
  const weaponIcon =
    resonator.weaponIconUrl || icons?.weaponTypes[resonator.weaponType];

  if (!elemIcon && !weaponIcon) return null;

  return (
    <div className="flex items-center gap-0.5 rounded-full border border-zinc-800/90 bg-[#09090b]/85 px-1 py-0.5 sm:gap-1 sm:px-1.5">
      {elemIcon ? (
        <img
          src={elemIcon}
          alt={resonator.attribute}
          width={20}
          height={20}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="h-3.5 w-3.5 object-contain sm:h-4.5 sm:w-4.5"
        />
      ) : null}
      {weaponIcon ? (
        <img
          src={weaponIcon}
          alt={resonator.weaponType}
          width={18}
          height={18}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="h-3.5 w-3.5 object-contain brightness-125 sm:h-4 sm:w-4"
        />
      ) : null}
    </div>
  );
}
