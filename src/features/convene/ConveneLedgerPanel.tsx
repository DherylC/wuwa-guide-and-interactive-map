import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConvenePoolType, ConveneStateRecord } from '../../types/convene.ts';
import { CurrencyAmount } from './CurrencyBadge.tsx';
import { POOL_LABELS } from './conveneHelpers.ts';

interface ConveneLedgerPanelProps {
  state: ConveneStateRecord;
}

const POOL_ORDER: ConvenePoolType[] = [
  'featured-resonator',
  'featured-weapon',
  'standard-resonator',
  'standard-weapon',
];

export function ConveneLedgerPanel({ state }: ConveneLedgerPanelProps) {
  const { wallet, pools } = state;
  const totalPulls = POOL_ORDER.reduce(
    (sum, key) => sum + (pools[key]?.totalPulls ?? 0),
    0
  );

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="border-b border-zinc-800 px-4 py-3">
          <h3 className={Type.cardTitle}>Cumulative Session Ledger</h3>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-y divide-zinc-800 sm:grid-cols-4 lg:grid-cols-7 lg:divide-y-0">
          <div className="p-3.5">
            <dt className={Type.label}>Total Pulls</dt>
            <dd className={cn(Type.monoStat, 'mt-1')}>
              {totalPulls.toLocaleString()}
            </dd>
          </div>
          <div className="p-3.5">
            <dt className={Type.label}>Astrite Used</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="astrite"
                amount={wallet.spentAstrites}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-cyan-300"
              />
            </dd>
          </div>
          <div className="p-3.5">
            <dt className={Type.label}>Radiant Spent</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="radiantTides"
                amount={wallet.spentRadiantTides}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-zinc-100"
              />
            </dd>
          </div>
          <div className="p-3.5">
            <dt className={Type.label}>Forging Spent</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="forgingTides"
                amount={wallet.spentForgingTides}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-zinc-100"
              />
            </dd>
          </div>
          <div className="p-3.5">
            <dt className={Type.label}>Lustrous Spent</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="lustrousTides"
                amount={wallet.spentLustrousTides}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-zinc-100"
              />
            </dd>
          </div>
          <div className="p-3.5">
            <dt className={Type.label}>Afterglow Earned</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="afterglowCoral"
                amount={wallet.earnedAfterglowCoral}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-amber-300"
              />
            </dd>
          </div>
          <div className="col-span-2 p-3.5 sm:col-span-1">
            <dt className={Type.label}>Oscillated Earned</dt>
            <dd className="mt-1">
              <CurrencyAmount
                kind="oscillatedCoral"
                amount={wallet.earnedOscillatedCoral}
                size={16}
                interactive
                amountClassName="text-sm font-medium text-purple-300"
              />
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="border-b border-zinc-800 px-4 py-3">
          <h3 className={Type.cardTitle}>Pool Breakdown</h3>
        </div>
        <div className="grid divide-y divide-zinc-800 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          {POOL_ORDER.map((poolKey) => {
            const p = pools[poolKey];
            const total5050 = p.won5050Count + p.lost5050Count;
            const winRate =
              total5050 > 0
                ? `${Math.round((p.won5050Count / total5050) * 100)}%`
                : '—';
            const avgPity =
              p.fiveStarCount > 0
                ? ((p.totalPulls - p.pity5) / p.fiveStarCount).toFixed(1)
                : '—';

            return (
              <div key={poolKey} className="space-y-2.5 p-4 text-xs">
                <p className="font-medium text-zinc-100">
                  {POOL_LABELS[poolKey]}
                </p>
                <div className="space-y-1 text-zinc-400">
                  <div className="flex justify-between">
                    <span>Total Pulls</span>
                    <span className="font-mono text-zinc-100 tabular-nums">
                      {p.totalPulls.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>5★ / 4★ Count</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      <span className="text-amber-300">{p.fiveStarCount}</span>
                      {' / '}
                      <span className="text-purple-300">{p.fourStarCount}</span>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current 5★ Pity</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {p.pity5} / 80
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Avg 5★ Pity</span>
                    <span className="font-mono text-zinc-100 tabular-nums">
                      {avgPity}
                    </span>
                  </div>
                  {poolKey === 'featured-resonator' ? (
                    <div className="flex justify-between">
                      <span>50/50 Win Rate</span>
                      <span className="font-mono text-zinc-100 tabular-nums">
                        {winRate} ({p.won5050Count}/{total5050})
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
