import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { TIER_STYLES, type TierColorKey, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import type { Rarity } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';

interface EntityBoxCardProps {
  name: string;
  imageUrl?: string;
  imageFit?: 'cover' | 'contain';
  rarity?: Rarity;
  tier?: TierColorKey;
  to?: string;
  onClick?: () => void;
  /** Warms the destination's detail bundle on hover/focus so navigation renders instantly. */
  onPrefetch?: () => void;
  selected?: boolean;
  topRight?: ReactNode;
  topLeft?: ReactNode;
  bottomRight?: ReactNode;
  sublabel?: ReactNode;
  className?: string;
}

export function EntityBoxCard({
  name,
  imageUrl,
  imageFit = 'cover',
  rarity = 4,
  tier,
  to,
  onClick,
  onPrefetch,
  selected = false,
  topRight,
  topLeft,
  bottomRight,
  sublabel,
  className,
}: EntityBoxCardProps) {
  const resolvedTier = tier ?? rarityToTier(rarity);
  const style = TIER_STYLES[resolvedTier];

  const cardClasses = cn(
    'group relative flex h-full flex-col overflow-hidden rounded-md border bg-[#111114] text-left transition-colors',
    selected ? style.selectedCard : cn('border-zinc-800', style.borderHover),
    className
  );

  const hasSplitInteraction = Boolean(bottomRight && onClick && !to);

  const body = (
    <>
      <div
        className="asset-wrapper relative aspect-square w-full shrink-0 overflow-hidden bg-zinc-950/90"
        onContextMenu={(e) => e.preventDefault()}
      >
        <AssetImage
          src={imageUrl}
          alt={name}
          fallbackText={name}
          width={180}
          height={180}
          fit={imageFit}
          className={cn(
            'h-full w-full transition-transform duration-200 ease-out group-hover:scale-105 motion-reduce:transition-none',
            imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
          )}
        />
        {topLeft ? (
          <div className="pointer-events-none absolute top-1 left-1 z-10 sm:top-1.5 sm:left-1.5">
            {topLeft}
          </div>
        ) : null}
        {topRight ? (
          <div className="pointer-events-none absolute top-1 right-1 z-10 sm:top-1.5 sm:right-1.5">
            {topRight}
          </div>
        ) : null}
        {bottomRight ? (
          <div className="absolute right-1 bottom-1 z-20 sm:right-1.5 sm:bottom-1.5">
            {bottomRight}
          </div>
        ) : null}
      </div>

      <div className="flex min-h-[2.125rem] flex-1 flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-center sm:min-h-[2.75rem] sm:px-2 sm:py-1.5">
        <span
          className={cn(
            'break-words text-[11px] font-medium leading-tight text-zinc-100 transition-colors sm:text-xs',
            style.textHover
          )}
        >
          {name}
        </span>
        {sublabel}
      </div>

      <div className={cn('h-[2.5px] w-full shrink-0 sm:h-[3px]', style.bar)} />
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={cardClasses}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
      >
        {body}
      </Link>
    );
  }

  if (hasSplitInteraction) {
    return (
      <div className={cardClasses}>
        <button
          type="button"
          onClick={onClick}
          onPointerEnter={onPrefetch}
          onFocus={onPrefetch}
          aria-label={name}
          className="absolute inset-0 z-10 cursor-pointer"
        />
        {body}
      </div>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
        className={cardClasses}
      >
        {body}
      </button>
    );
  }

  return <div className={cardClasses}>{body}</div>;
}
