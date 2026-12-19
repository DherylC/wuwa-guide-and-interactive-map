import { useMemo, useState } from 'react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { CustomSelect, type SelectOption } from '../../components/ui/CustomSelect.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConvenePoolType, ConvenePullRecord } from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import type { ConveneEntitySeed } from './ConveneEntityModal.tsx';
import { CurrencyAmount } from './CurrencyBadge.tsx';
import { POOL_LABELS, getEntityMeta } from './conveneHelpers.ts';

interface ConveneHistoryPanelProps {
  history: ConvenePullRecord[];
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
  onInspectEntity: (seed: ConveneEntitySeed) => void;
}

const PAGE_SIZE = 100;

const POOL_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All Pools' },
  { value: 'featured-resonator', label: POOL_LABELS['featured-resonator'] },
  { value: 'featured-weapon', label: POOL_LABELS['featured-weapon'] },
  { value: 'standard-resonator', label: POOL_LABELS['standard-resonator'] },
  { value: 'standard-weapon', label: POOL_LABELS['standard-weapon'] },
];

function parsePoolFilter(val: string): 'all' | ConvenePoolType {
  if (
    val === 'featured-resonator' ||
    val === 'featured-weapon' ||
    val === 'standard-resonator' ||
    val === 'standard-weapon'
  ) {
    return val;
  }
  return 'all';
}

function parseRarityFilter(val: string): 'all' | '5' | '4' | '3' {
  if (val === '5' || val === '4' || val === '3') return val;
  return 'all';
}

const RARITY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All Rarities' },
  { value: '5', label: '5★ Only' },
  { value: '4', label: '4★ Only' },
  { value: '3', label: '3★ Only' },
];

function renderOutcomeBadge(pull: ConvenePullRecord) {
  if (pull.rarity === 5) {
    if (pull.won5050 === true) {
      return (
        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
          Won 50/50
        </span>
      );
    }
    if (pull.won5050 === false) {
      return (
        <span className="rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
          Lost 50/50
        </span>
      );
    }
    if (pull.wasGuaranteed) {
      return (
        <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
          Guaranteed
        </span>
      );
    }
    return <span className="text-zinc-400">Standard</span>;
  }
  if (pull.rarity === 4 && pull.wasFeatured) {
    return (
      <span className="rounded border border-purple-500/40 bg-purple-500/10 px-1.5 py-0.5 font-mono text-[10px] text-purple-200">
        Featured
      </span>
    );
  }
  return <span className="text-zinc-500">—</span>;
}

export function ConveneHistoryPanel({
  history,
  resonatorById,
  weaponById,
  icons,
  onInspectEntity,
}: ConveneHistoryPanelProps) {
  const [poolFilter, setPoolFilter] = useState<'all' | ConvenePoolType>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | '5' | '4' | '3'>('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (poolFilter !== 'all' && item.poolType !== poolFilter) return false;
      if (rarityFilter !== 'all' && String(item.rarity) !== rarityFilter) return false;
      return true;
    });
  }, [history, poolFilter, rarityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 md:max-w-lg">
        <CustomSelect
          label="Pool"
          value={poolFilter}
          options={POOL_OPTIONS}
          onChange={(val) => {
            setPoolFilter(parsePoolFilter(val));
            setPage(1);
          }}
        />
        <CustomSelect
          label="Rarity"
          value={rarityFilter}
          options={RARITY_OPTIONS}
          onChange={(val) => {
            setRarityFilter(parseRarityFilter(val));
            setPage(1);
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] px-4 py-8 text-center text-sm text-zinc-400">
          No convene records yet. Run a ×1 or ×10 Convene above to record pull history.
        </div>
      ) : (
        <div className="space-y-3">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="pulls"
          />

          <div className="flex flex-col divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-[#111114] sm:hidden">
            {pageItems.map((pull) => {
              const meta = getEntityMeta(
                pull.itemKind,
                pull.itemId,
                resonatorById,
                weaponById,
                icons
              );
              const tier = TIER_STYLES[rarityToTier(pull.rarity)];
              return (
                <div
                  key={pull.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-[#09090b]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onInspectEntity({ kind: pull.itemKind, id: pull.itemId })
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className={cn('h-9 w-1 shrink-0 rounded-full', tier.bar)} />
                    <AssetImage
                      src={meta.iconUrl}
                      alt={meta.name}
                      fallbackText={meta.name}
                      width={36}
                      height={36}
                      fit="contain"
                      className="h-9 w-9 shrink-0 rounded bg-[#09090b]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn('truncate text-xs font-medium', tier.text)}>
                        {pull.rarity}★ {meta.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                        #{pull.pullNumber} · {pull.bannerTitle}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {pull.rarity >= 4 ? (
                      <span className="font-mono text-[11px] text-zinc-300 tabular-nums">
                        P{pull.pityUsed}
                      </span>
                    ) : null}
                    {pull.afterglowCoral > 0 ? (
                      <CurrencyAmount
                        kind="afterglowCoral"
                        amount={pull.afterglowCoral}
                        prefix="+"
                        size={13}
                        iconPosition="right"
                        interactive
                        amountClassName="text-[10px] text-amber-300"
                      />
                    ) : pull.oscillatedCoral > 0 ? (
                      <CurrencyAmount
                        kind="oscillatedCoral"
                        amount={pull.oscillatedCoral}
                        prefix="+"
                        size={13}
                        iconPosition="right"
                        interactive
                        amountClassName="text-[10px] text-purple-300"
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto rounded-lg border border-zinc-800 bg-[#111114] sm:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-zinc-800 bg-[#0d0d10] text-zinc-400">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">#</th>
                  <th className="px-3.5 py-2.5 font-medium">Item</th>
                  <th className="px-3.5 py-2.5 font-medium">Pool & Banner</th>
                  <th className="px-3.5 py-2.5 font-medium">Pity</th>
                  <th className="px-3.5 py-2.5 font-medium">Outcome</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Coral</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {pageItems.map((pull) => {
                  const meta = getEntityMeta(
                    pull.itemKind,
                    pull.itemId,
                    resonatorById,
                    weaponById,
                    icons
                  );
                  const tier = TIER_STYLES[rarityToTier(pull.rarity)];
                  return (
                    <tr
                      key={pull.id}
                      onClick={() =>
                        onInspectEntity({ kind: pull.itemKind, id: pull.itemId })
                      }
                      className="cursor-pointer transition-colors hover:bg-[#09090b]/80"
                    >
                      <td className="px-3.5 py-2.5 font-mono text-zinc-500 tabular-nums">
                        {pull.pullNumber}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <AssetImage
                            src={meta.iconUrl}
                            alt={meta.name}
                            fallbackText={meta.name}
                            width={28}
                            height={28}
                            fit="contain"
                            className="h-7 w-7 shrink-0 rounded bg-[#09090b]"
                          />
                          <div className="min-w-0">
                            <p className={cn('font-medium', tier.text)}>
                              {pull.rarity}★ {meta.name}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                              {meta.typeIconUrl ? (
                                <img
                                  src={meta.typeIconUrl}
                                  alt=""
                                  width={12}
                                  height={12}
                                  className="h-3 w-3 shrink-0 object-contain"
                                />
                              ) : null}
                              <span>{meta.typeLabel}</span>
                              <span>·</span>
                              <span className="capitalize">{pull.itemKind}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="text-zinc-200">{pull.bannerTitle}</p>
                        <p className={Type.monoSmall}>
                          {POOL_LABELS[pull.poolType]} ·{' '}
                          {pull.bannerVersion === 'Permanent' ||
                          pull.bannerVersion === 'Beta'
                            ? pull.bannerVersion
                            : `v${pull.bannerVersion}`}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-zinc-200 tabular-nums">
                        {pull.rarity >= 4 ? pull.pityUsed : '—'}
                      </td>
                      <td className="px-3.5 py-2.5">{renderOutcomeBadge(pull)}</td>
                      <td className="px-3.5 py-2.5 text-right">
                        {pull.afterglowCoral > 0 ? (
                          <CurrencyAmount
                            kind="afterglowCoral"
                            amount={pull.afterglowCoral}
                            prefix="+"
                            size={14}
                            iconPosition="right"
                            interactive
                            amountClassName="text-xs text-amber-300"
                          />
                        ) : pull.oscillatedCoral > 0 ? (
                          <CurrencyAmount
                            kind="oscillatedCoral"
                            amount={pull.oscillatedCoral}
                            prefix="+"
                            size={14}
                            iconPosition="right"
                            interactive
                            amountClassName="text-xs text-purple-300"
                          />
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="pulls"
          />
        </div>
      )}
    </div>
  );
}
