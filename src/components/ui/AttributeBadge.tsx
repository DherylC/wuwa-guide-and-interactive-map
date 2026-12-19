import { Heart, Star } from '@phosphor-icons/react';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { ATTRIBUTE_META, TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import type { Attribute, Echo, Rarity, SonataSet, Weapon, WeaponType } from '../../types/game.ts';
import type { EchoSetupPattern } from '../../types/user.ts';

interface AttributeBadgeProps {
  attribute: Attribute;
  iconUrl?: string;
  className?: string;
}

export function AttributeBadge({ attribute, iconUrl, className }: AttributeBadgeProps) {
  const catalog = useIconCatalog();
  const meta = ATTRIBUTE_META[attribute];
  const resolvedIcon = iconUrl || catalog?.attributes[attribute];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium',
        meta.bgClass,
        meta.borderClass,
        meta.textClass,
        className
      )}
    >
      {resolvedIcon ? (
        <img
          src={resolvedIcon}
          alt=""
          width={14}
          height={14}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
        />
      ) : (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: meta.dotColor }}
        />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

interface WeaponTypeBadgeProps {
  weaponType: WeaponType;
  iconUrl?: string;
  className?: string;
}

export function WeaponTypeBadge({ weaponType, iconUrl, className }: WeaponTypeBadgeProps) {
  const catalog = useIconCatalog();
  const resolvedIcon = iconUrl || catalog?.weaponTypes[weaponType];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-200',
        className
      )}
    >
      {resolvedIcon ? (
        <img
          src={resolvedIcon}
          alt=""
          width={14}
          height={14}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain brightness-125"
        />
      ) : null}
      <span>{weaponType}</span>
    </span>
  );
}

interface RarityBadgeProps {
  rarity: Rarity;
  size?: number;
  className?: string;
}

const RARITY_COLOR_CLASS: Record<Rarity, string> = {
  5: 'text-amber-400',
  4: 'text-purple-400',
  3: 'text-sky-400',
  2: 'text-emerald-400',
  1: 'text-zinc-400',
};

export function RarityBadge({ rarity, size = 12, className }: RarityBadgeProps) {
  return (
    <span
      aria-label={`${rarity} star`}
      className={cn(
        'inline-flex items-center gap-0.5',
        RARITY_COLOR_CLASS[rarity],
        className
      )}
    >
      {Array.from({ length: rarity }, (_, idx) => (
        <Star key={idx} size={size} weight="fill" />
      ))}
    </span>
  );
}

interface SonataBadgeProps {
  sonata?: Pick<SonataSet, 'name' | 'iconUrl'>;
  fallbackName?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function SonataBadge({
  sonata,
  fallbackName,
  active,
  onClick,
  className,
}: SonataBadgeProps) {
  const label = sonata?.name ?? fallbackName ?? 'Sonata';
  const inner = (
    <>
      {sonata?.iconUrl ? (
        <img
          src={sonata.iconUrl}
          alt=""
          width={14}
          height={14}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
        />
      ) : null}
      <span>{label}</span>
    </>
  );

  const classes = cn(
    'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs transition-colors',
    active
      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
      : 'border-zinc-800 bg-[#09090b] text-zinc-200',
    onClick && 'cursor-pointer hover:border-zinc-500',
    className
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {inner}
      </button>
    );
  }
  return <span className={classes}>{inner}</span>;
}

interface StatBadgeProps {
  statName: string;
  value?: string;
  iconUrl?: string;
  className?: string;
}

export function StatBadge({ statName, value, iconUrl, className }: StatBadgeProps) {
  const catalog = useIconCatalog();
  const lower = statName.trim().toLowerCase();
  const isHp = lower === 'hp' || lower === 'hp%';
  const resolvedIcon = isHp ? undefined : iconUrl || resolveStatIcon(catalog, statName);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-200',
        className
      )}
    >
      {isHp ? (
        <Heart size={14} weight="bold" className="shrink-0 text-zinc-200" />
      ) : resolvedIcon ? (
        <img
          src={resolvedIcon}
          alt=""
          width={14}
          height={14}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-3.5 w-3.5 shrink-0 object-contain"
        />
      ) : null}
      <span>{statName}</span>
      {value ? (
        <span className="font-mono text-amber-300 tabular-nums">{value}</span>
      ) : null}
    </span>
  );
}

interface EchoCostBadgeProps {
  cost: 1 | 3 | 4;
  size?: 'sm' | 'md';
  className?: string;
}

export function EchoCostBadge({ cost, size = 'sm', className }: EchoCostBadgeProps) {
  return (
    <span
      aria-label={`Cost ${cost}`}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-amber-500/50 bg-[#09090b]/90 font-mono font-semibold text-amber-300 tabular-nums',
        size === 'sm' ? 'h-5 w-5 text-[11px]' : 'h-6 w-6 text-xs',
        className
      )}
    >
      {cost}
    </span>
  );
}

interface EchoPatternBadgeProps {
  pattern: EchoSetupPattern;
  className?: string;
}

export function EchoPatternBadge({ pattern, className }: EchoPatternBadgeProps) {
  const costs: Array<1 | 3 | 4> =
    pattern === '4-4-1-1-1' ? [4, 4, 1, 1, 1] : [4, 3, 3, 1, 1];
  return (
    <span
      aria-label={`Echo pattern ${pattern}`}
      className={cn('inline-flex items-center gap-1', className)}
    >
      {costs.map((c, idx) => (
        <EchoCostBadge key={idx} cost={c} size="sm" />
      ))}
    </span>
  );
}

interface EchoBadgeProps {
  echo?: Pick<Echo, 'name' | 'iconUrl' | 'cost'>;
  fallbackName?: string;
  className?: string;
}

export function EchoBadge({ echo, fallbackName, className }: EchoBadgeProps) {
  const label = echo?.name ?? fallbackName ?? 'Echo';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-200',
        className
      )}
    >
      {echo?.iconUrl ? (
        <img
          src={echo.iconUrl}
          alt=""
          width={18}
          height={18}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-4.5 w-4.5 shrink-0 rounded-sm object-cover"
        />
      ) : null}
      <span>{label}</span>
      {echo?.cost ? <EchoCostBadge cost={echo.cost} size="sm" className="h-4 w-4 text-[10px]" /> : null}
    </span>
  );
}

interface WeaponItemBadgeProps {
  weapon?: Pick<Weapon, 'name' | 'iconUrl' | 'rarity'>;
  fallbackName?: string;
  refinement?: number;
  onClick?: () => void;
  className?: string;
}

export function WeaponItemBadge({
  weapon,
  fallbackName,
  refinement,
  onClick,
  className,
}: WeaponItemBadgeProps) {
  const label = weapon?.name ?? fallbackName ?? 'Weapon';
  const tierStyle = weapon ? TIER_STYLES[rarityToTier(weapon.rarity)] : null;

  const content = (
    <>
      {weapon?.iconUrl ? (
        <img
          src={weapon.iconUrl}
          alt=""
          width={18}
          height={18}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-4.5 w-4.5 shrink-0 object-contain"
        />
      ) : null}
      <span className={cn('font-medium', tierStyle?.text ?? 'text-zinc-100')}>
        {label}
      </span>
      {refinement ? (
        <span className="font-mono text-[11px] text-zinc-300">R{refinement}</span>
      ) : null}
    </>
  );

  const classes = cn(
    'inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-200 transition-colors',
    onClick && cn('cursor-pointer', tierStyle?.borderHover ?? 'hover:border-zinc-500'),
    className
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }

  return <span className={classes}>{content}</span>;
}

interface SkillNameBadgeProps {
  name: string;
  iconUrl?: string;
  className?: string;
}

export function SkillNameBadge({ name, iconUrl, className }: SkillNameBadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs font-medium text-zinc-200', className)}>
      {iconUrl ? (
        <img
          src={iconUrl}
          alt=""
          width={18}
          height={18}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none h-4.5 w-4.5 shrink-0 object-contain"
        />
      ) : null}
      <span>{name}</span>
    </span>
  );
}
