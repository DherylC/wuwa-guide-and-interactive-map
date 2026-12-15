import { TIER_STYLES, type TierColorKey, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import type { Rarity } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import { useItemModal } from './ItemModalContext.tsx';

interface MaterialItemCardProps {
  itemId?: string;
  name: string;
  iconUrl?: string;
  rarity?: Rarity;
  tier?: TierColorKey;
  count?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function MaterialItemCard({
  itemId,
  name,
  iconUrl,
  rarity = 3,
  tier,
  count,
  size = 'md',
  className,
}: MaterialItemCardProps) {
  const { openItemModal } = useItemModal();
  const resolvedTier = tier ?? rarityToTier(rarity);
  const style = TIER_STYLES[resolvedTier];

  return (
    <button
      type="button"
      aria-label={typeof count === 'number' ? `${name} x${count}` : name}
      onClick={() => openItemModal({ itemId, name, iconUrl, rarity })}
      className={cn(
        'group relative flex shrink-0 flex-col rounded-md border border-zinc-800 bg-[#131317] text-left transition-colors',
        style.borderHover,
        size === 'sm'
          ? 'h-[58px] w-[58px]'
          : 'h-[76px] w-[76px] sm:h-[82px] sm:w-[82px]',
        className
      )}
    >
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 w-max max-w-[220px] -translate-x-1/2 break-words rounded border border-zinc-700 bg-[#09090b]/95 px-2 py-1 font-sans text-[11px] font-medium leading-tight text-zinc-100 opacity-0 transition-opacity duration-100 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
      >
        {name}
      </span>

      <span className="flex h-full w-full flex-col overflow-hidden rounded-[5px]">
        <span
          onContextMenu={(e) => e.preventDefault()}
          className={cn(
            'asset-wrapper relative flex w-full flex-1 items-center justify-center overflow-hidden',
            size === 'sm' ? 'p-1.5 pb-3' : 'p-2 pb-3.5'
          )}
        >
          <AssetImage
            src={iconUrl}
            alt={name}
            fallbackText={name}
            width={size === 'sm' ? 40 : 56}
            height={size === 'sm' ? 40 : 56}
            className="h-full w-full object-contain transition-transform duration-200 ease-out group-hover:scale-105"
          />
          {typeof count === 'number' ? (
            <span
              className={cn(
                'pointer-events-none absolute right-1 bottom-0.5 font-sans font-semibold leading-none text-zinc-100 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
                size === 'sm' ? 'text-[10px]' : 'right-1.5 bottom-1 text-xs'
              )}
            >
              x{count}
            </span>
          ) : null}
        </span>

        <span className={cn('block h-[3px] w-full shrink-0', style.bar)} />
      </span>
    </button>
  );
}
