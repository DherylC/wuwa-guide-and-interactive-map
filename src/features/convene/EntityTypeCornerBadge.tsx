import type { ConveneEntityMeta } from './conveneHelpers.ts';

export function EntityTypeCornerBadge({ meta }: { meta: ConveneEntityMeta }) {
  if (meta.kind === 'resonator') {
    if (!meta.attributeIconUrl && !meta.weaponIconUrl) return null;
    return (
      <div className="flex items-center gap-0.5 rounded-full border border-zinc-800/90 bg-[#09090b]/85 px-1 py-0.5 sm:gap-1 sm:px-1.5">
        {meta.attributeIconUrl ? (
          <img
            src={meta.attributeIconUrl}
            alt={meta.typeLabel}
            width={22}
            height={22}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="h-3.5 w-3.5 object-contain sm:h-5.5 sm:w-5.5"
          />
        ) : null}
        {meta.weaponIconUrl ? (
          <img
            src={meta.weaponIconUrl}
            alt=""
            width={20}
            height={20}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="h-3.5 w-3.5 object-contain brightness-125 sm:h-5 sm:w-5"
          />
        ) : null}
      </div>
    );
  }

  if (!meta.weaponIconUrl) return null;
  return (
    <img
      src={meta.weaponIconUrl}
      alt={meta.typeLabel}
      width={22}
      height={22}
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      className="h-4.5 w-4.5 rounded-full bg-[#09090b]/80 p-0.5 object-contain brightness-125 sm:h-5.5 sm:w-5.5"
    />
  );
}
