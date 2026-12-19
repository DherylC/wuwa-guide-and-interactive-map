import { FastForward, Sparkle, Wallet } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type {
  ConveneBannerRecord,
  ConveneMode,
  ConvenePoolState,
  ConveneWalletState,
} from '../../types/convene.ts';
import { CurrencyAmount } from './CurrencyBadge.tsx';
import {
  HARD_PITY_4,
  HARD_PITY_5,
  SOFT_PITY_START_5,
  canAffordPulls,
  getFiveStarRate,
  getPoolTideKey,
} from './conveneEngine.ts';

interface PityTelemetryPanelProps {
  banner: ConveneBannerRecord;
  poolState: ConvenePoolState;
  wallet: ConveneWalletState;
  mode: ConveneMode;
  skipAnimation: boolean;
  isPulling: boolean;
  onToggleSkip: (skip: boolean) => void;
  onConvene: (count: 1 | 10) => void;
  onOpenWallet: () => void;
}

export function PityTelemetryPanel({
  banner,
  poolState,
  wallet,
  mode,
  skipAnimation,
  isPulling,
  onToggleSkip,
  onConvene,
  onOpenWallet,
}: PityTelemetryPanelProps) {
  const nextPull5 = poolState.pity5 + 1;
  const nextRate5Pct = (getFiveStarRate(nextPull5) * 100).toFixed(2);
  const inSoftPity = nextPull5 >= SOFT_PITY_START_5;
  const pity5Pct = Math.min(100, (poolState.pity5 / HARD_PITY_5) * 100);
  const pity4Pct = Math.min(100, (poolState.pity4 / HARD_PITY_4) * 100);

  const tideKey = getPoolTideKey(banner.poolType);
  const afford1 = canAffordPulls(wallet, banner.poolType, 1);
  const afford10 = canAffordPulls(wallet, banner.poolType, 10);

  const disable1 = isPulling || (mode === 'budget' && !afford1.canAfford);
  const disable10 = isPulling || (mode === 'budget' && !afford10.canAfford);

  const total5050 = poolState.won5050Count + poolState.lost5050Count;
  const winRatePct =
    total5050 > 0 ? `${Math.round((poolState.won5050Count / total5050) * 100)}%` : '—';
  const avgPity =
    poolState.fiveStarCount > 0
      ? (
          (poolState.totalPulls - poolState.pity5) /
          poolState.fiveStarCount
        ).toFixed(1)
      : '—';

  const statusPill =
    banner.poolType === 'featured-weapon' || banner.poolType === 'standard-weapon'
      ? {
          label: '100% Target',
          cls: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
        }
      : banner.poolType === 'standard-resonator'
        ? {
            label: 'Standard 5★',
            cls: 'border-zinc-700 bg-[#09090b] text-zinc-300',
          }
        : poolState.guaranteed5
          ? {
              label: 'Guaranteed Featured',
              cls: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
            }
          : {
              label: '50/50 Active',
              cls: 'border-zinc-700 bg-[#09090b] text-zinc-300',
            };

  return (
    <aside className="flex flex-col justify-between rounded-lg border border-zinc-800 bg-[#111114]">
      <div className="divide-y divide-zinc-800">
        <div className="flex items-center justify-between gap-2 px-4 py-3.5">
          <h2 className={Type.sectionHeading}>Pity Telemetry</h2>
          <span
            className={cn(
              'rounded border px-2 py-0.5 font-mono text-[11px] font-medium',
              statusPill.cls
            )}
          >
            {statusPill.label}
          </span>
        </div>

        <div className="space-y-4 px-4 py-4">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className={Type.label}>5★ Pity Counter</span>
              <div className="flex items-baseline gap-2">
                {inSoftPity ? (
                  <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    SOFT PITY
                  </span>
                ) : null}
                <span className={Type.monoLarge}>
                  {poolState.pity5}
                  <span className="text-sm font-normal text-zinc-500"> / {HARD_PITY_5}</span>
                </span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className={cn(
                  'h-full transition-all duration-200 motion-reduce:transition-none',
                  inSoftPity ? 'bg-amber-400' : 'bg-cyan-400'
                )}
                style={{ width: `${pity5Pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Next pull 5★ rate</span>
              <span className="font-mono font-medium text-amber-300 tabular-nums">
                {nextRate5Pct}%
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className={Type.label}>4★ Pity Counter</span>
              <span className={Type.monoStat}>
                {poolState.pity4}
                <span className="text-xs font-normal text-zinc-500"> / {HARD_PITY_4}</span>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full bg-purple-400 transition-all duration-200 motion-reduce:transition-none"
                style={{ width: `${pity4Pct}%` }}
              />
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 divide-x divide-y divide-zinc-800">
          <div className="px-4 py-3">
            <dt className={Type.label}>Pool Pulls</dt>
            <dd className={cn(Type.monoStat, 'mt-0.5')}>
              {poolState.totalPulls.toLocaleString()}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className={Type.label}>5★ Pulled</dt>
            <dd className={cn(Type.monoStat, 'mt-0.5 text-amber-300')}>
              {poolState.fiveStarCount}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className={Type.label}>Avg 5★ Pity</dt>
            <dd className={cn(Type.monoStat, 'mt-0.5')}>{avgPity}</dd>
          </div>
          <div className="px-4 py-3">
            <dt className={Type.label}>50/50 Win Rate</dt>
            <dd className={cn(Type.monoStat, 'mt-0.5')}>{winRatePct}</dd>
          </div>
        </dl>
      </div>

      <div className="space-y-3 border-t border-zinc-800 p-4">
        {mode === 'budget' ? (
          <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-zinc-200">
                <CurrencyAmount kind={tideKey} amount={wallet[tideKey]} size={15} />
                <span className="text-zinc-600">+</span>
                <CurrencyAmount
                  kind="astrite"
                  amount={wallet.astrites}
                  size={15}
                  amountClassName="text-cyan-300"
                />
              </div>
              {!afford10.canAfford ? (
                <p className="text-rose-300">
                  Need {afford10.deficitPulls} more pull{afford10.deficitPulls === 1 ? '' : 's'} for ×10
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onOpenWallet}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-zinc-700 bg-[#111114] px-2 py-1 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <Wallet size={13} />
              <span>Shop</span>
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={disable1}
            onClick={() => onConvene(1)}
            className="flex flex-col items-center justify-center gap-1 rounded-md border border-zinc-700 bg-[#09090b] px-3 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Convene ×1</span>
            <CurrencyAmount
              kind={tideKey}
              amount={1}
              prefix="×"
              size={14}
              iconPosition="right"
              amountClassName="text-[11px] text-zinc-400"
            />
          </button>

          <button
            type="button"
            disabled={disable10}
            onClick={() => onConvene(10)}
            className="flex flex-col items-center justify-center gap-1 rounded-md bg-amber-400 px-3 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkle size={15} weight="bold" />
              <span>Convene ×10</span>
            </span>
            <CurrencyAmount
              kind={tideKey}
              amount={10}
              prefix="×"
              size={14}
              iconPosition="right"
              amountClassName="text-[11px] font-semibold text-zinc-900"
            />
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={skipAnimation}
          aria-label="Skip Signal Reveal"
          onClick={() => onToggleSkip(!skipAnimation)}
          className="flex w-full items-center justify-between gap-2 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 transition-colors hover:border-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
            <FastForward size={14} className="text-zinc-400" />
            <span>Skip Signal Reveal</span>
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
              skipAnimation
                ? 'border-amber-400/70 bg-amber-500/25'
                : 'border-zinc-700 bg-[#111114]'
            )}
          >
            <span
              className={cn(
                'inline-block h-4 w-4 rounded-full transition-transform duration-200 motion-reduce:transition-none',
                skipAnimation
                  ? 'translate-x-6 bg-amber-300'
                  : 'translate-x-1 bg-zinc-500'
              )}
            />
          </span>
        </button>
      </div>
    </aside>
  );
}
