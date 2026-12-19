import { X } from '@phosphor-icons/react';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { Type } from '../../styles/Type.ts';
import type { ConveneTideKey, ConveneWalletState } from '../../types/convene.ts';
import { CURRENCY_META } from './CurrencyBadge.tsx';
import { AFTERGLOW_CORAL_PER_TIDE, ASTRITE_PER_TIDE } from './conveneEngine.ts';
import { useModalLayer } from './useModalLayer.ts';

export type ExchangeSource = 'astrite' | 'afterglowCoral';
export type ExchangePickerMode = 'source' | 'target' | null;

export const SOURCE_OPTIONS: ExchangeSource[] = ['astrite', 'afterglowCoral'];
export const TIDE_ORDER: ConveneTideKey[] = [
  'radiantTides',
  'forgingTides',
  'lustrousTides',
];

interface ExchangePickerModalProps {
  mode: ExchangePickerMode;
  wallet: ConveneWalletState;
  sourceKind: ExchangeSource;
  targetTide: ConveneTideKey;
  onSelectSource: (next: ExchangeSource) => void;
  onSelectTarget: (next: ConveneTideKey) => void;
  onClose: () => void;
}

export function ExchangePickerModal({
  mode,
  wallet,
  sourceKind,
  targetTide,
  onSelectSource,
  onSelectTarget,
  onClose,
}: ExchangePickerModalProps) {
  const open = mode !== null;
  const { zIndex, handleClose } = useModalLayer(
    open,
    'convene-shop-picker',
    onClose
  );

  if (!mode) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'source' ? 'Select Payment Currency' : 'Select Tide'}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter w-full max-w-md overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <h3 className={Type.sectionHeading}>
            {mode === 'source' ? 'Select Payment Item' : 'Select Exchange Target'}
          </h3>
          <button
            type="button"
            aria-label="Close item picker"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex flex-wrap items-stretch justify-center gap-3 p-4">
          {mode === 'source'
            ? SOURCE_OPTIONS.map((kind) => {
                const meta = CURRENCY_META[kind];
                const cost =
                  kind === 'astrite'
                    ? ASTRITE_PER_TIDE
                    : AFTERGLOW_CORAL_PER_TIDE;
                const bal =
                  kind === 'astrite' ? wallet.astrites : wallet.afterglowCoral;

                return (
                  <EntityBoxCard
                    key={kind}
                    name={meta.name}
                    imageUrl={meta.iconUrl}
                    imageFit="contain"
                    rarity={meta.rarity}
                    selected={sourceKind === kind}
                    onClick={() => {
                      onSelectSource(kind);
                      handleClose();
                    }}
                    bottomRight={
                      <span className="pointer-events-none rounded border border-zinc-800 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-100 tabular-nums">
                        ×{cost}
                      </span>
                    }
                    sublabel={
                      <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
                        Bal: {bal.toLocaleString()}
                      </span>
                    }
                    className="w-28 sm:w-32"
                  />
                );
              })
            : TIDE_ORDER.map((tideKey) => {
                const meta = CURRENCY_META[tideKey];
                const bal = wallet[tideKey];

                return (
                  <EntityBoxCard
                    key={tideKey}
                    name={meta.name}
                    imageUrl={meta.iconUrl}
                    imageFit="contain"
                    rarity={meta.rarity}
                    selected={targetTide === tideKey}
                    onClick={() => {
                      onSelectTarget(tideKey);
                      handleClose();
                    }}
                    bottomRight={
                      <span className="pointer-events-none rounded border border-zinc-800 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-100 tabular-nums">
                        ×1
                      </span>
                    }
                    sublabel={
                      <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
                        Bal: {bal.toLocaleString()}
                      </span>
                    }
                    className="w-28 sm:w-30"
                  />
                );
              })}
        </div>
      </div>
    </div>
  );
}
