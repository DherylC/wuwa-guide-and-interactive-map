import { useMemo, useState } from 'react';
import { ArrowsClockwise, ClockCounterClockwise, Wallet } from '@phosphor-icons/react';
import { CustomSelect, type SelectOption } from '../../components/ui/CustomSelect.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Type } from '../../styles/Type.ts';
import type {
  ConveneMode,
  ConvenePoolType,
  ConvenePullRecord,
} from '../../types/convene.ts';
import { BannerShowcase } from './BannerShowcase.tsx';
import { BudgetWalletModal } from './BudgetWalletModal.tsx';
import { ConveneEntityModal, type ConveneEntitySeed } from './ConveneEntityModal.tsx';
import { ConveneHistoryPanel } from './ConveneHistoryPanel.tsx';
import { ConveneInventoryPanel } from './ConveneInventoryPanel.tsx';
import { ConveneLedgerPanel } from './ConveneLedgerPanel.tsx';
import { ConveneRatesModal } from './ConveneRatesModal.tsx';
import { ConveneRevealOverlay } from './ConveneRevealOverlay.tsx';
import { CurrencyAmount } from './CurrencyBadge.tsx';
import {
  type BannerCategoryFilter,
  HistoricalBannerModal,
} from './HistoricalBannerModal.tsx';
import { PityTelemetryPanel } from './PityTelemetryPanel.tsx';
import { canAffordPulls, createEmptyPoolState } from './conveneEngine.ts';
import { POOL_LABELS } from './conveneHelpers.ts';
import { useConveneStore } from './useConveneStore.ts';

type LedgerTab = 'history' | 'inventory' | 'ledger';

interface ConvenePageProps {
  syncState?: {
    status: 'syncing' | 'ready' | 'error';
    error: string | null;
  };
  onResync?: () => Promise<void>;
}

export function ConvenePage({ syncState, onResync }: ConvenePageProps = {}) {
  const {
    ready,
    banners,
    state,
    history,
    inventory,
    resonatorById,
    weaponById,
    icons,
    runPulls,
    setMode,
    setSkipAnimation,
    setPoolTarget,
    updateWallet,
    convertCoralToTide,
    convertAstriteToTide,
    resetPool,
    resetHistory,
    resetInventory,
    resetAll,
  } = useConveneStore();

  const [selectedPool, setSelectedPool] =
    useState<ConvenePoolType>('featured-resonator');
  const [selectedBannerIds, setSelectedBannerIds] = useState<
    Partial<Record<ConvenePoolType, string>>
  >({});
  const [multiChoiceTargets, setMultiChoiceTargets] = useState<
    Record<string, string>
  >({});
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>('history');

  const [isPulling, setIsPulling] = useState(false);
  const [revealPulls, setRevealPulls] = useState<ConvenePullRecord[]>([]);
  const [revealBatchKey, setRevealBatchKey] = useState(0);
  const [revealOpen, setRevealOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [ratesInitialTab, setRatesInitialTab] = useState<'pool' | 'rates'>('pool');
  const [entitySeed, setEntitySeed] = useState<ConveneEntitySeed | null>(null);
  const [pullError, setPullError] = useState<string | null>(null);

  const poolBanners = useMemo(() => {
    return banners
      .filter((b) => b.poolType === selectedPool)
      .sort((a, b) => b.sortOrder - a.sortOrder);
  }, [banners, selectedPool]);

  const activeBanner = useMemo(() => {
    const chosenId = selectedBannerIds[selectedPool];
    if (chosenId) {
      const found = poolBanners.find((b) => b.id === chosenId);
      if (found) return found;
    }
    return poolBanners[0] ?? banners[0] ?? null;
  }, [poolBanners, selectedBannerIds, selectedPool, banners]);

  const bannerSelectOptions: SelectOption[] = useMemo(() => {
    return poolBanners.map((b) => {
      const featuredNames = b.featuredFiveStarIds
        .map((id) =>
          b.featuredFiveStarKind === 'resonator'
            ? resonatorById.get(id)?.name ?? id
            : weaponById.get(id)?.name ?? id
        )
        .slice(0, 2)
        .join(', ');
      const verTag =
        b.version === 'Permanent' || b.version === 'Beta'
          ? b.version
          : `v${b.version} P${b.phase}`;
      return {
        value: b.id,
        label: `${verTag} · ${b.title}`,
        hint: featuredNames,
      };
    });
  }, [poolBanners, resonatorById, weaponById]);

  const activePoolState = activeBanner
    ? state.pools[activeBanner.poolType] ?? createEmptyPoolState(activeBanner.poolType)
    : createEmptyPoolState(selectedPool);

  const activeTargetId = useMemo(() => {
    if (!activeBanner) return '';
    if (activeBanner.poolType === 'standard-weapon') {
      const savedTarget = activePoolState.selectedTargetId;
      if (savedTarget && activeBanner.featuredFiveStarIds.includes(savedTarget)) {
        return savedTarget;
      }
      return activeBanner.featuredFiveStarIds[0] ?? '';
    }
    const chosen = multiChoiceTargets[activeBanner.id];
    if (chosen && activeBanner.featuredFiveStarIds.includes(chosen)) {
      return chosen;
    }
    return activeBanner.featuredFiveStarIds[0] ?? '';
  }, [activeBanner, activePoolState.selectedTargetId, multiChoiceTargets]);

  const handleSelectTarget = (targetId: string) => {
    if (!activeBanner) return;
    if (activeBanner.poolType === 'standard-weapon') {
      void setPoolTarget('standard-weapon', targetId);
    } else {
      setMultiChoiceTargets((prev) => ({ ...prev, [activeBanner.id]: targetId }));
    }
  };

  const handleConvene = async (count: 1 | 10) => {
    if (!activeBanner || isPulling) return;
    setPullError(null);
    setIsPulling(true);
    try {
      const created = await runPulls(activeBanner, count, activeTargetId);
      setRevealBatchKey((k) => k + 1);
      setRevealPulls(created);
      setRevealOpen(true);
    } catch (err) {
      setPullError(err instanceof Error ? err.message : 'Convene failed.');
    } finally {
      setIsPulling(false);
    }
  };

  if (!ready || (!activeBanner && syncState?.status === 'syncing')) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
          {syncState?.status === 'syncing'
            ? 'Syncing Convene Simulator catalogs…'
            : 'Loading Convene Simulator catalogs…'}
        </div>
      </div>
    );
  }

  if (!activeBanner) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-[#111114] p-6 text-sm text-zinc-400">
          <span>
            No convene banners found in local cache. Open Settings and re-sync local cache.
          </span>
          {onResync ? (
            <button
              type="button"
              onClick={() => void onResync()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 motion-reduce:transition-none"
            >
              <ArrowsClockwise className="size-3.5" />
              Re-sync cache
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const afford1 =
    state.mode === 'sandbox' ||
    canAffordPulls(state.wallet, activeBanner.poolType, 1).canAfford;
  const afford10 =
    state.mode === 'sandbox' ||
    canAffordPulls(state.wallet, activeBanner.poolType, 10).canAfford;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <h1 className={Type.pageTitle}>Convene</h1>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl<ConveneMode>
            ariaLabel="Convene simulator mode"
            value={state.mode}
            onChange={(nextMode) => void setMode(nextMode)}
            options={[
              { value: 'sandbox', label: 'Sandbox' },
              { value: 'budget', label: 'Budget' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-800 bg-[#111114] px-2.5 py-1 text-xs">
            <CurrencyAmount
              kind="astrite"
              amount={state.wallet.astrites}
              size={16}
              interactive
              amountClassName="text-cyan-300"
            />
            <CurrencyAmount
              kind="radiantTides"
              amount={state.wallet.radiantTides}
              size={16}
              interactive
              amountClassName="text-zinc-200"
            />
            <CurrencyAmount
              kind="forgingTides"
              amount={state.wallet.forgingTides}
              size={16}
              interactive
              amountClassName="text-zinc-200"
            />
            <CurrencyAmount
              kind="lustrousTides"
              amount={state.wallet.lustrousTides}
              size={16}
              interactive
              amountClassName="text-zinc-200"
            />
            <CurrencyAmount
              kind="afterglowCoral"
              amount={state.wallet.afterglowCoral}
              size={16}
              interactive
              amountClassName="text-amber-300"
            />
          </div>

          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-500"
          >
            <Wallet size={14} />
            <span>Shop & Exchange</span>
          </button>
        </div>
      </div>

      {pullError ? (
        <div className="rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
          {pullError}
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <SegmentedControl<ConvenePoolType>
          ariaLabel="Convene pool type"
          value={selectedPool}
          onChange={(pool) => setSelectedPool(pool)}
          options={[
            { value: 'featured-resonator', label: POOL_LABELS['featured-resonator'] },
            { value: 'featured-weapon', label: POOL_LABELS['featured-weapon'] },
            { value: 'standard-resonator', label: POOL_LABELS['standard-resonator'] },
            { value: 'standard-weapon', label: POOL_LABELS['standard-weapon'] },
          ]}
        />

        <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
          {poolBanners.length > 1 ? (
            <CustomSelect
              value={activeBanner.id}
              options={bannerSelectOptions}
              onChange={(bannerId) =>
                setSelectedBannerIds((prev) => ({
                  ...prev,
                  [selectedPool]: bannerId,
                }))
              }
              className="min-w-[260px] flex-1 sm:w-80"
            />
          ) : null}

          <button
            type="button"
            onClick={() => setArchiveOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-500"
          >
            <ClockCounterClockwise size={15} className="text-amber-400" />
            <span>Historical Banners (1.0–Latest)</span>
          </button>
        </div>
      </div>

      <section className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <BannerShowcase
            banner={activeBanner}
            activeTargetId={activeTargetId}
            onSelectTarget={handleSelectTarget}
            onOpenPoolModal={() => {
              setRatesInitialTab('pool');
              setRatesOpen(true);
            }}
            onOpenRatesModal={() => {
              setRatesInitialTab('rates');
              setRatesOpen(true);
            }}
            resonatorById={resonatorById}
            weaponById={weaponById}
            icons={icons}
          />
        </div>

        <div className="lg:col-span-4">
          <PityTelemetryPanel
            banner={activeBanner}
            poolState={activePoolState}
            wallet={state.wallet}
            mode={state.mode}
            skipAnimation={state.skipAnimation}
            isPulling={isPulling}
            onToggleSkip={(skip) => void setSkipAnimation(skip)}
            onConvene={(count) => void handleConvene(count)}
            onOpenWallet={() => setWalletOpen(true)}
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-zinc-800 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={Type.sectionHeading}>Session Ledger</h2>
          <SegmentedControl<LedgerTab>
            ariaLabel="Session ledger tabs"
            value={ledgerTab}
            onChange={setLedgerTab}
            options={[
              { value: 'history', label: 'Pull History', count: history.length },
              {
                value: 'inventory',
                label: 'Simulated Inventory',
                count: inventory.length,
              },
              { value: 'ledger', label: 'Session Ledger' },
            ]}
          />
        </div>

        {ledgerTab === 'history' ? (
          <ConveneHistoryPanel
            history={history}
            resonatorById={resonatorById}
            weaponById={weaponById}
            icons={icons}
            onInspectEntity={setEntitySeed}
          />
        ) : ledgerTab === 'inventory' ? (
          <ConveneInventoryPanel
            inventory={inventory}
            onResetInventory={resetInventory}
            onInspectEntity={setEntitySeed}
            resonatorById={resonatorById}
            weaponById={weaponById}
            icons={icons}
          />
        ) : (
          <ConveneLedgerPanel state={state} />
        )}
      </section>

      {revealOpen && revealPulls.length > 0 ? (
        <ConveneRevealOverlay
          key={revealBatchKey}
          open={revealOpen}
          pulls={revealPulls}
          skipAnimation={state.skipAnimation}
          canConveneAgain1={afford1 && !isPulling}
          canConveneAgain10={afford10 && !isPulling}
          onConveneAgain={(count) => void handleConvene(count)}
          onInspectEntity={setEntitySeed}
          onClose={() => {
            setRevealOpen(false);
            setRevealPulls([]);
          }}
          resonatorById={resonatorById}
          weaponById={weaponById}
          icons={icons}
        />
      ) : null}

      <HistoricalBannerModal
        open={archiveOpen}
        initialCategory={
          (activeBanner.category === 'anniversary-resonator' ||
          activeBanner.category === 'anniversary-weapon'
            ? 'anniversary'
            : activeBanner.category === 'standard-resonator' ||
                activeBanner.category === 'standard-weapon'
              ? 'standard'
              : activeBanner.category) satisfies BannerCategoryFilter
        }
        banners={banners}
        activeBannerId={activeBanner.id}
        onSelectBanner={(banner) => {
          setSelectedPool(banner.poolType);
          setSelectedBannerIds((prev) => ({
            ...prev,
            [banner.poolType]: banner.id,
          }));
        }}
        onClose={() => setArchiveOpen(false)}
        resonatorById={resonatorById}
        weaponById={weaponById}
        icons={icons}
      />

      <BudgetWalletModal
        open={walletOpen}
        wallet={state.wallet}
        activePoolType={activeBanner.poolType}
        onUpdateWallet={updateWallet}
        onConvertCoralToTide={convertCoralToTide}
        onConvertAstriteToTide={convertAstriteToTide}
        onResetPool={resetPool}
        onResetHistory={resetHistory}
        onResetInventory={resetInventory}
        onResetAll={resetAll}
        onClose={() => setWalletOpen(false)}
      />

      <ConveneRatesModal
        open={ratesOpen}
        initialTab={ratesInitialTab}
        banner={activeBanner}
        resonatorById={resonatorById}
        weaponById={weaponById}
        icons={icons}
        onInspectEntity={setEntitySeed}
        onClose={() => setRatesOpen(false)}
      />

      <ConveneEntityModal
        seed={entitySeed}
        resonatorById={resonatorById}
        weaponById={weaponById}
        icons={icons}
        onClose={() => setEntitySeed(null)}
      />
    </div>
  );
}
