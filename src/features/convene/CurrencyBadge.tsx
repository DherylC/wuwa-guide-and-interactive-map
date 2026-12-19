import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { useItemModal } from '../../components/ui/ItemModalContext.tsx';
import { cn } from '../../lib/cn.ts';
import type { Rarity } from '../../types/game.ts';

export type CurrencyKind =
  | 'astrite'
  | 'radiantTides'
  | 'forgingTides'
  | 'lustrousTides'
  | 'afterglowCoral'
  | 'oscillatedCoral';

export interface CurrencyMeta {
  kind: CurrencyKind;
  itemId: string;
  name: string;
  rarity: Rarity;
  iconUrl: string;
}

export const CURRENCY_META: Record<CurrencyKind, CurrencyMeta> = {
  astrite: {
    kind: 'astrite',
    itemId: '3',
    name: 'Astrite',
    rarity: 5,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_zcpq_UI.webp',
  },
  radiantTides: {
    kind: 'radiantTides',
    itemId: '50002',
    name: 'Radiant Tide',
    rarity: 5,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_jzmy_UI.webp',
  },
  forgingTides: {
    kind: 'forgingTides',
    itemId: '50005',
    name: 'Forging Tide',
    rarity: 5,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_jzmy_01_UI.webp',
  },
  lustrousTides: {
    kind: 'lustrousTides',
    itemId: '50001',
    name: 'Lustrous Tide',
    rarity: 5,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_qpmy_UI.webp',
  },
  afterglowCoral: {
    kind: 'afterglowCoral',
    itemId: '50004',
    name: 'Afterglow Coral',
    rarity: 5,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_ybsh_UI.webp',
  },
  oscillatedCoral: {
    kind: 'oscillatedCoral',
    itemId: '50003',
    name: 'Oscillated Coral',
    rarity: 4,
    iconUrl:
      'https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconA/T_IconA_czsh_UI.webp',
  },
};

interface TooltipCoords {
  left: number;
  top: number;
  placement: 'above' | 'below';
}

function usePortalTooltip() {
  const triggerRef = useRef<HTMLElement | null>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const show = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const placement = rect.top < 44 ? 'below' : 'above';
    setCoords({
      left: rect.left + rect.width / 2,
      top: placement === 'above' ? rect.top - 6 : rect.bottom + 6,
      placement,
    });
  };

  const hide = () => setCoords(null);

  useEffect(() => {
    if (!coords) return;
    const onScroll = () => setCoords(null);
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [coords]);

  const renderTooltip = (label: string): ReactNode => {
    if (!coords || typeof document === 'undefined') return null;
    return createPortal(
      <span
        role="tooltip"
        style={{
          left: coords.left,
          top: coords.top,
          transform:
            coords.placement === 'above'
              ? 'translate(-50%, -100%)'
              : 'translate(-50%, 0)',
        }}
        className="pointer-events-none fixed z-[9999] w-max max-w-[220px] rounded border border-zinc-700 bg-[#09090b]/95 px-2 py-1 font-sans text-[11px] font-medium leading-tight text-zinc-100"
      >
        {label}
      </span>,
      document.body
    );
  };

  return { triggerRef, show, hide, renderTooltip };
}

interface CurrencyIconProps {
  kind: CurrencyKind;
  size?: number;
  className?: string;
  interactive?: boolean;
}

export function CurrencyIcon({
  kind,
  size = 18,
  className,
  interactive = false,
}: CurrencyIconProps) {
  const meta = CURRENCY_META[kind];
  const { openItemModal } = useItemModal();
  const { triggerRef, show, hide, renderTooltip } = usePortalTooltip();

  const img = (
    <AssetImage
      src={meta.iconUrl}
      alt={meta.name}
      fallbackText={meta.name}
      width={size}
      height={size}
      fit="contain"
      className="shrink-0 object-contain"
    />
  );

  const styleObj = { width: size, height: size };

  if (interactive) {
    return (
      <>
        <button
          ref={(el) => {
            triggerRef.current = el;
          }}
          type="button"
          aria-label={meta.name}
          onMouseEnter={show}
          onMouseLeave={hide}
          onFocus={show}
          onBlur={hide}
          onClick={(e) => {
            e.stopPropagation();
            hide();
            openItemModal({
              itemId: meta.itemId,
              name: meta.name,
              iconUrl: meta.iconUrl,
              rarity: meta.rarity,
            });
          }}
          style={styleObj}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded transition-transform hover:scale-105',
            className
          )}
        >
          {img}
        </button>
        {renderTooltip(meta.name)}
      </>
    );
  }

  return (
    <>
      <span
        ref={(el) => {
          triggerRef.current = el;
        }}
        tabIndex={0}
        aria-label={meta.name}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        style={styleObj}
        className={cn(
          'inline-flex shrink-0 items-center justify-center',
          className
        )}
      >
        {img}
      </span>
      {renderTooltip(meta.name)}
    </>
  );
}

interface CurrencyAmountProps {
  kind: CurrencyKind;
  amount: number | string;
  size?: number;
  prefix?: string;
  iconPosition?: 'left' | 'right';
  interactive?: boolean;
  className?: string;
  amountClassName?: string;
}

export function CurrencyAmount({
  kind,
  amount,
  size = 16,
  prefix = '',
  iconPosition = 'left',
  interactive = false,
  className,
  amountClassName,
}: CurrencyAmountProps) {
  const meta = CURRENCY_META[kind];
  const { openItemModal } = useItemModal();
  const { triggerRef, show, hide, renderTooltip } = usePortalTooltip();

  const formatted =
    typeof amount === 'number' ? amount.toLocaleString() : amount;

  const inner = (
    <>
      {iconPosition === 'left' ? (
        <AssetImage
          src={meta.iconUrl}
          alt={meta.name}
          fallbackText={meta.name}
          width={size}
          height={size}
          fit="contain"
          className="shrink-0 object-contain"
        />
      ) : null}
      <span className={cn('font-mono tabular-nums', amountClassName)}>
        {prefix}
        {formatted}
      </span>
      {iconPosition === 'right' ? (
        <AssetImage
          src={meta.iconUrl}
          alt={meta.name}
          fallbackText={meta.name}
          width={size}
          height={size}
          fit="contain"
          className="shrink-0 object-contain"
        />
      ) : null}
    </>
  );

  if (interactive) {
    return (
      <>
        <button
          ref={(el) => {
            triggerRef.current = el;
          }}
          type="button"
          aria-label={`${meta.name}: ${prefix}${formatted}`}
          onMouseEnter={show}
          onMouseLeave={hide}
          onFocus={show}
          onBlur={hide}
          onClick={(e) => {
            e.stopPropagation();
            hide();
            openItemModal({
              itemId: meta.itemId,
              name: meta.name,
              iconUrl: meta.iconUrl,
              rarity: meta.rarity,
            });
          }}
          className={cn(
            'inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-zinc-800/70',
            className
          )}
        >
          {inner}
        </button>
        {renderTooltip(meta.name)}
      </>
    );
  }

  return (
    <>
      <span
        ref={(el) => {
          triggerRef.current = el;
        }}
        aria-label={`${meta.name}: ${prefix}${formatted}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className={cn('inline-flex items-center gap-1', className)}
      >
        {inner}
      </span>
      {renderTooltip(meta.name)}
    </>
  );
}
