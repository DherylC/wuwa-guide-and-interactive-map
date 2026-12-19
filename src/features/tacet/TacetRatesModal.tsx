import { Info, X } from '@phosphor-icons/react';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import {
  FIXED_SECONDARY_STAT_BY_COST,
  formatStatValue,
  NEST_ECHOES_MAX,
  NEST_ECHOES_MIN,
  PRIMARY_MAIN_STAT_POOLS,
  SUBSTAT_ROLL_POOL,
  SUBSTAT_TIER_WEIGHTS_4,
  SUBSTAT_TIER_WEIGHTS_8,
  TACET_FIELD_COST3_CHANCE,
  TACET_FIELD_ECHOES_MAX,
  TACET_FIELD_ECHOES_MIN,
} from './tacetEngine.ts';

interface TacetRatesModalProps {
  open: boolean;
  onClose: () => void;
}

export function TacetRatesModal({ open, onClose }: TacetRatesModalProps) {
  const { zIndex, handleClose } = useModalLayer(
    open,
    'tacet-rates-modal',
    onClose
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Drop rates and Echo RNG details"
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="flex items-center gap-2">
            <Info size={17} className="text-cyan-400" />
            <h2 className={Type.sectionHeading}>Drop Rates & Echo RNG</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close drop rates"
            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <section className="space-y-2.5">
            <h3 className={Type.label}>Drop Quantities & Sonata Distribution</h3>
            <div className="divide-y divide-zinc-800 rounded-md border border-zinc-800 bg-[#0d0d10] text-xs">
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="text-zinc-300">Tacet Field Claim</span>
                <span className="text-right text-zinc-100 tabular-nums">
                  {TACET_FIELD_ECHOES_MIN}–{TACET_FIELD_ECHOES_MAX} Echoes per
                  claim · {Math.round(TACET_FIELD_COST3_CHANCE * 100)}% Cost 3 /{' '}
                  {Math.round((1 - TACET_FIELD_COST3_CHANCE) * 100)}% Cost 1 ·
                  Uniform Sonata Set
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="text-zinc-300">Custom Single Sonata</span>
                <span className="text-right text-zinc-100 tabular-nums">
                  {TACET_FIELD_ECHOES_MIN}–{TACET_FIELD_ECHOES_MAX} Echoes per
                  claim · 100% selected Sonata Set
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="text-zinc-300">Nightmare Nest</span>
                <span className="text-right text-zinc-100 tabular-nums">
                  {NEST_ECHOES_MIN}–{NEST_ECHOES_MAX} Nightmare Echoes per run ·
                  Cost 1 &amp; Cost 3 · Diverse Nightmare sets
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="text-zinc-300">TD Nest</span>
                <span className="text-right text-zinc-100 tabular-nums">
                  {NEST_ECHOES_MIN}–{NEST_ECHOES_MAX} Regular Echoes per run ·
                  Cost 1 &amp; Cost 3 · Diverse regular sets
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                <span className="text-zinc-300">4-Cost Boss Drop</span>
                <span className="text-right text-zinc-100 tabular-nums">
                  1 Echo per drop · Uniform 1/N Sonata Set (100% / 50% / 33.3%)
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className={Type.label}>
              Primary Main Stat Pools (5★ Max Lv. 25)
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {([4, 3, 1] as const).map((cost) => {
                const pool = PRIMARY_MAIN_STAT_POOLS[cost];
                const fixed = FIXED_SECONDARY_STAT_BY_COST[cost];
                const share = (100 / pool.length).toFixed(2);
                return (
                  <div
                    key={cost}
                    className="divide-y divide-zinc-800 rounded-md border border-zinc-800 bg-[#0d0d10]"
                  >
                    <div className="flex items-center justify-between px-3 py-2 text-xs">
                      <span className="font-medium text-zinc-100">
                        Cost {cost}
                      </span>
                      <span className="text-zinc-400 tabular-nums">
                        {share}% each
                      </span>
                    </div>
                    <div className="px-3 py-2 text-[11px] text-zinc-400 tabular-nums">
                      Fixed: {fixed.stat} +{fixed.value}
                    </div>
                    <ul className="divide-y divide-zinc-800/70 text-xs">
                      {pool.map((item) => (
                        <li
                          key={item.stat}
                          className="flex items-center justify-between px-3 py-1.5"
                        >
                          <span className="text-zinc-300">{item.stat}</span>
                          <span className="text-zinc-100 tabular-nums">
                            {formatStatValue(item.numericValue, item.isPercent)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className={Type.label}>
              Substat Selection & Tier Weights (5 Unique Substats)
            </h3>
            <p className={cn(Type.bodyMuted, 'text-xs')}>
              5 distinct substats are sampled uniformly without replacement from
              the 13-stat pool (substats may match the primary main stat; flat
              and percentage variants are separate). Each rolled substat draws
              from skewed discrete tiers:
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border border-zinc-800 bg-[#0d0d10] px-3 py-2 text-xs tabular-nums">
                <div className="font-medium text-zinc-200">
                  8-Tier Substats (11 stats)
                </div>
                <div className="mt-1 text-zinc-400">
                  {SUBSTAT_TIER_WEIGHTS_8.map((w) => `${w}%`).join(' · ')}
                </div>
              </div>
              <div className="rounded-md border border-zinc-800 bg-[#0d0d10] px-3 py-2 text-xs tabular-nums">
                <div className="font-medium text-zinc-200">
                  4-Tier Flat ATK / DEF
                </div>
                <div className="mt-1 text-zinc-400">
                  {SUBSTAT_TIER_WEIGHTS_4.map((w) => `${w}%`).join(' · ')}
                </div>
              </div>
            </div>

            <div className="divide-y divide-zinc-800 rounded-md border border-zinc-800 bg-[#0d0d10] text-xs">
              {SUBSTAT_ROLL_POOL.map((sub) => (
                <div
                  key={sub.stat}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
                >
                  <span className="font-medium text-zinc-200">{sub.stat}</span>
                  <span className="text-zinc-400 tabular-nums">
                    {sub.tiers
                      .map((val) => formatStatValue(val, sub.isPercent))
                      .join(' / ')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex shrink-0 justify-end border-t border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
