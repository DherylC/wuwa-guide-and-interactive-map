import { useId, useState } from 'react';
import { ArrowRight, Trash, X } from '@phosphor-icons/react';
import { CustomSlider } from '../../components/ui/CustomSlider.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { useItemModal } from '../../components/ui/ItemModalContext.tsx';
import { Type } from '../../styles/Type.ts';
import type {
  ConvenePoolType,
  ConveneTideKey,
  ConveneWalletState,
} from '../../types/convene.ts';
import { CURRENCY_META, CurrencyAmount, CurrencyIcon } from './CurrencyBadge.tsx';
import {
  ExchangePickerModal,
  type ExchangePickerMode,
  type ExchangeSource,
} from './ExchangePickerModal.tsx';
import {
  AFTERGLOW_CORAL_PER_TIDE,
  ASTRITE_PER_TIDE,
} from './conveneEngine.ts';
import { POOL_LABELS } from './conveneHelpers.ts';
import { useModalLayer } from './useModalLayer.ts';

interface BudgetWalletModalProps {
  open: boolean;
  wallet: ConveneWalletState;
  activePoolType: ConvenePoolType;
  onUpdateWallet: (partial: Partial<ConveneWalletState>) => Promise<void>;
  onConvertCoralToTide: (tideKey: ConveneTideKey, count: number) => Promise<void>;
  onConvertAstriteToTide: (tideKey: ConveneTideKey, count: number) => Promise<void>;
  onResetPool: (poolType: ConvenePoolType) => Promise<void>;
  onResetHistory: () => Promise<void>;
  onResetInventory: () => Promise<void>;
  onResetAll: () => Promise<void>;
  onClose: () => void;
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function BudgetWalletModal({
  open,
  wallet,
  activePoolType,
  onUpdateWallet,
  onConvertCoralToTide,
  onConvertAstriteToTide,
  onResetPool,
  onResetHistory,
  onResetInventory,
  onResetAll,
  onClose,
}: BudgetWalletModalProps) {
  const { zIndex, handleClose } = useModalLayer(open, 'convene-wallet', onClose);
  const { openItemModal } = useItemModal();
  const astriteId = useId();
  const radiantId = useId();
  const forgingId = useId();
  const lustrousId = useId();

  const [sourceKind, setSourceKind] = useState<ExchangeSource>('astrite');
  const [targetTide, setTargetTide] = useState<ConveneTideKey>('radiantTides');
  const [pickerMode, setPickerMode] = useState<ExchangePickerMode>(null);
  const [rawAmount, setRawAmount] = useState(1);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  if (!open) return null;

  const unitCost =
    sourceKind === 'astrite' ? ASTRITE_PER_TIDE : AFTERGLOW_CORAL_PER_TIDE;
  const sourceBalance =
    sourceKind === 'astrite' ? wallet.astrites : wallet.afterglowCoral;
  const maxAffordable = Math.floor(sourceBalance / unitCost);
  const effectiveAmount =
    maxAffordable > 0 ? Math.min(Math.max(1, rawAmount), maxAffordable) : 1;
  const totalPrice = effectiveAmount * unitCost;

  const sourceMeta = CURRENCY_META[sourceKind];
  const targetMeta = CURRENCY_META[targetTide];

  const handlePurchase = () => {
    if (maxAffordable < 1) return;
    if (sourceKind === 'astrite') {
      void onConvertAstriteToTide(targetTide, effectiveAmount);
    } else {
      void onConvertCoralToTide(targetTide, effectiveAmount);
    }
  };

  const balanceFields: Array<{
    id: string;
    kind: 'astrite' | ConveneTideKey;
    label: string;
    value: number;
    quickDelta: number;
    onChange: (next: number) => void;
  }> = [
    {
      id: astriteId,
      kind: 'astrite',
      label: 'Astrite',
      value: wallet.astrites,
      quickDelta: 1600,
      onChange: (next) => void onUpdateWallet({ astrites: next }),
    },
    {
      id: radiantId,
      kind: 'radiantTides',
      label: 'Radiant Tide',
      value: wallet.radiantTides,
      quickDelta: 10,
      onChange: (next) => void onUpdateWallet({ radiantTides: next }),
    },
    {
      id: forgingId,
      kind: 'forgingTides',
      label: 'Forging Tide',
      value: wallet.forgingTides,
      quickDelta: 10,
      onChange: (next) => void onUpdateWallet({ forgingTides: next }),
    },
    {
      id: lustrousId,
      kind: 'lustrousTides',
      label: 'Lustrous Tide',
      value: wallet.lustrousTides,
      quickDelta: 10,
      onChange: (next) => void onUpdateWallet({ lustrousTides: next }),
    },
  ];

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shop, Exchange and Reset"
        style={{ zIndex }}
        className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <div className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
            <h2 className={Type.sectionHeading}>Shop & Exchange</h2>
            <button
              type="button"
              aria-label="Close shop"
              onClick={handleClose}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
            >
              <X size={17} />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5">
            <section className="space-y-3">
              <h3 className={Type.cardTitle}>Set Balance</h3>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {balanceFields.map((field) => (
                  <div key={field.id} className="flex flex-col gap-1.5">
                    <label
                      htmlFor={field.id}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                    >
                      <CurrencyIcon kind={field.kind} size={16} />
                      <span className="truncate">{field.label}</span>
                    </label>
                    <input
                      id={field.id}
                      type="text"
                      inputMode="numeric"
                      value={field.value}
                      onChange={(e) =>
                        field.onChange(parseNumericInput(e.target.value))
                      }
                      className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] px-2.5 font-mono text-sm text-zinc-100 tabular-nums focus:border-amber-500/60 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => field.onChange(field.value + field.quickDelta)}
                      className="h-8 rounded-md border border-zinc-800 bg-[#09090b] font-mono text-xs font-medium text-cyan-300 transition-colors hover:border-zinc-600"
                    >
                      +{field.quickDelta}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3 border-t border-zinc-800 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={Type.cardTitle}>Exchange</h3>
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <CurrencyAmount
                    kind="afterglowCoral"
                    amount={wallet.afterglowCoral}
                    size={15}
                    interactive
                  />
                  <CurrencyAmount
                    kind="oscillatedCoral"
                    amount={wallet.oscillatedCoral}
                    size={15}
                    interactive
                  />
                </div>
              </div>

              <div className="grid gap-4 rounded-lg border border-zinc-800 bg-[#09090b] p-4 sm:grid-cols-[auto_auto_auto_1fr] sm:items-center">
                <div className="flex items-stretch justify-center gap-3 sm:contents">
                  <div className="flex w-28 flex-col items-center gap-2 sm:w-32">
                    <EntityBoxCard
                      name={sourceMeta.name}
                      imageUrl={sourceMeta.iconUrl}
                      imageFit="contain"
                      rarity={sourceMeta.rarity}
                      onClick={() =>
                        openItemModal({
                          itemId: sourceMeta.itemId,
                          name: sourceMeta.name,
                          iconUrl: sourceMeta.iconUrl,
                          rarity: sourceMeta.rarity,
                        })
                      }
                      bottomRight={
                        <span className="pointer-events-none rounded border border-zinc-800 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100 tabular-nums">
                          ×{unitCost}
                        </span>
                      }
                      className="w-full"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerMode('source')}
                      className="w-full shrink-0 rounded-md border border-zinc-700 bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500"
                    >
                      Change item
                    </button>
                  </div>

                  <div className="flex items-center justify-center text-zinc-500">
                    <ArrowRight size={20} weight="bold" />
                  </div>

                  <div className="flex w-28 flex-col items-center gap-2 sm:w-32">
                    <EntityBoxCard
                      name={targetMeta.name}
                      imageUrl={targetMeta.iconUrl}
                      imageFit="contain"
                      rarity={targetMeta.rarity}
                      onClick={() =>
                        openItemModal({
                          itemId: targetMeta.itemId,
                          name: targetMeta.name,
                          iconUrl: targetMeta.iconUrl,
                          rarity: targetMeta.rarity,
                        })
                      }
                      bottomRight={
                        <span className="pointer-events-none rounded border border-zinc-800 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100 tabular-nums">
                          ×1
                        </span>
                      }
                      className="w-full"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerMode('target')}
                      className="w-full shrink-0 rounded-md border border-zinc-700 bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500"
                    >
                      Change item
                    </button>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 sm:pl-2">
                  <CustomSlider
                    label="Amount"
                    value={effectiveAmount}
                    min={1}
                    max={Math.max(1, maxAffordable)}
                    step={1}
                    onChange={setRawAmount}
                  />

                  <div className="flex items-center justify-between gap-2 border-t border-zinc-800 pt-3 text-xs">
                    <span className="text-zinc-400">Price</span>
                    <div className="flex items-center gap-2">
                      {maxAffordable < 1 ? (
                        <span className="font-mono text-rose-300">
                          Need {unitCost}
                        </span>
                      ) : null}
                      <CurrencyAmount
                        kind={sourceKind}
                        amount={totalPrice}
                        size={16}
                        iconPosition="right"
                        amountClassName="text-sm font-semibold text-zinc-100"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={maxAffordable < 1}
                    onClick={handlePurchase}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-amber-400 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Purchase {effectiveAmount}</span>
                    <CurrencyIcon kind={targetTide} size={18} />
                  </button>
                </div>
              </div>
            </section>

            <section className="space-y-3 border-t border-zinc-800 pt-4">
              <h3 className={Type.cardTitle}>Reset Simulator Data</h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onResetPool(activePoolType)}
                  className="rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                >
                  Reset {POOL_LABELS[activePoolType]} Pity
                </button>
                <button
                  type="button"
                  onClick={() => void onResetHistory()}
                  className="rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                >
                  Clear History
                </button>
                <button
                  type="button"
                  onClick={() => void onResetInventory()}
                  className="rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                >
                  Reset Inventory
                </button>

                {confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => {
                      void onResetAll();
                      setConfirmResetAll(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-500 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
                  >
                    <Trash size={13} />
                    <span>Confirm Wipe All</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400"
                  >
                    <Trash size={13} />
                    <span>Reset Everything</span>
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      <ExchangePickerModal
        mode={pickerMode}
        wallet={wallet}
        sourceKind={sourceKind}
        targetTide={targetTide}
        onSelectSource={(next) => {
          setSourceKind(next);
          setRawAmount(1);
        }}
        onSelectTarget={setTargetTide}
        onClose={() => setPickerMode(null)}
      />
    </>
  );
}
