import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FastForward, Sparkle, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { RarityBadge } from '../../components/ui/AttributeBadge.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConvenePullRecord } from '../../types/convene.ts';
import type { IconCatalog, Rarity, Resonator, Weapon } from '../../types/game.ts';
import type { ConveneEntitySeed } from './ConveneEntityModal.tsx';
import { CurrencyAmount } from './CurrencyBadge.tsx';
import { EntityTypeCornerBadge } from './EntityTypeCornerBadge.tsx';
import { getEntityMeta } from './conveneHelpers.ts';
import { useModalLayer } from './useModalLayer.ts';

interface ConveneRevealOverlayProps {
  open: boolean;
  pulls: ConvenePullRecord[];
  skipAnimation: boolean;
  canConveneAgain1: boolean;
  canConveneAgain10: boolean;
  onConveneAgain: (count: 1 | 10) => void;
  onInspectEntity: (seed: ConveneEntitySeed) => void;
  onClose: () => void;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
}

type RevealStage = 'flash' | 'spotlight' | 'summary';

function shouldSkipToSummary(skipAnimation: boolean): boolean {
  if (skipAnimation) return true;
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function formatFiveStarCopyTag(pull: ConvenePullRecord): string {
  if (pull.copyNumber === 1) return 'NEW';
  if (pull.itemKind === 'resonator') {
    const seq = pull.copyNumber - 1;
    return seq <= 6 ? `S${seq}` : `S6 +${seq - 6}`;
  }
  return pull.copyNumber <= 5 ? `R${pull.copyNumber}` : `R5 +${pull.copyNumber - 5}`;
}

export function ConveneRevealOverlay({
  open,
  pulls,
  skipAnimation,
  canConveneAgain1,
  canConveneAgain10,
  onConveneAgain,
  onInspectEntity,
  onClose,
  resonatorById,
  weaponById,
  icons,
}: ConveneRevealOverlayProps) {
  const { zIndex, handleClose } = useModalLayer(open, 'convene-reveal', onClose);

  const spotlightPulls = useMemo(
    () =>
      pulls.filter(
        (p) =>
          p.rarity === 5 ||
          (p.rarity === 4 && p.itemKind === 'resonator' && p.copyNumber === 1)
      ),
    [pulls]
  );

  const highestRarity: Rarity = useMemo(() => {
    if (pulls.some((p) => p.rarity === 5)) return 5;
    if (pulls.some((p) => p.rarity === 4)) return 4;
    return 3;
  }, [pulls]);

  const batchSignature = useMemo(
    () => pulls.map((p) => p.id).join('|'),
    [pulls]
  );

  const [stageState, setStageState] = useState<{
    sig: string;
    stage: RevealStage;
  }>(() => ({
    sig: batchSignature,
    stage: shouldSkipToSummary(skipAnimation) ? 'summary' : 'flash',
  }));
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  // Synchronous guard so any batch swap never renders a stale summary frame before effect runs.
  const stage: RevealStage =
    stageState.sig === batchSignature
      ? stageState.stage
      : shouldSkipToSummary(skipAnimation)
        ? 'summary'
        : 'flash';

  useEffect(() => {
    if (!open || pulls.length === 0) return;

    if (shouldSkipToSummary(skipAnimation)) {
      setStageState({ sig: batchSignature, stage: 'summary' });
      setSpotlightIndex(0);
      return;
    }

    setStageState({ sig: batchSignature, stage: 'flash' });
    setSpotlightIndex(0);
    const holdMs = highestRarity === 5 ? 1500 : highestRarity === 4 ? 850 : 420;
    const timer = window.setTimeout(() => {
      setStageState({
        sig: batchSignature,
        stage: spotlightPulls.length > 0 ? 'spotlight' : 'summary',
      });
    }, holdMs);

    return () => window.clearTimeout(timer);
  }, [open, batchSignature, pulls.length, skipAnimation, highestRarity, spotlightPulls.length]);

  if (!open || pulls.length === 0) return null;

  const activeSpotlight = spotlightPulls[spotlightIndex];
  const signalColorClass =
    highestRarity === 5
      ? 'border-amber-400 text-amber-300 bg-amber-500/20'
      : highestRarity === 4
        ? 'border-purple-400 text-purple-300 bg-purple-500/20'
        : 'border-sky-400 text-sky-300 bg-sky-500/15';

  const ringColorClass =
    highestRarity === 5 ? 'border-amber-400/75' : 'border-purple-400/70';

  const handleNextSpotlight = () => {
    if (spotlightIndex + 1 < spotlightPulls.length) {
      setSpotlightIndex((i) => i + 1);
    } else {
      setStageState({ sig: batchSignature, stage: 'summary' });
    }
  };

  const totalAfterglow = pulls.reduce((acc, p) => acc + p.afterglowCoral, 0);
  const totalOscillated = pulls.reduce((acc, p) => acc + p.oscillatedCoral, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Convene Signal Reveal"
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkle size={16} weight="bold" className="text-amber-400" />
            <h2 className={Type.sectionHeading}>
              {stage === 'flash'
                ? 'Incoming Signal'
                : stage === 'spotlight'
                  ? `Signal Reveal (${spotlightIndex + 1} / ${spotlightPulls.length})`
                  : `Convene Summary (${pulls.length}×)`}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {stage !== 'summary' ? (
              <button
                type="button"
                onClick={() => setStageState({ sig: batchSignature, stage: 'summary' })}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-[#09090b] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                <FastForward size={13} />
                <span>Skip</span>
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Close reveal"
              onClick={handleClose}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {stage === 'flash' ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-5">
              <div className="relative flex h-28 w-28 items-center justify-center">
                {highestRarity >= 4 ? (
                  <span
                    className={cn(
                      'pointer-events-none absolute inset-0 rounded-full border-2',
                      ringColorClass,
                      highestRarity === 5
                        ? 'woowa-signal-ring-5'
                        : 'woowa-signal-ring-4'
                    )}
                  />
                ) : null}
                {highestRarity === 5 ? (
                  <span
                    className={cn(
                      'pointer-events-none absolute inset-0 rounded-full border-2',
                      ringColorClass,
                      'woowa-signal-ring-5-delayed'
                    )}
                  />
                ) : null}
                <div
                  className={cn(
                    'relative flex h-24 w-24 items-center justify-center rounded-full border-2',
                    signalColorClass,
                    highestRarity === 5
                      ? 'woowa-signal-pulse-5'
                      : highestRarity === 4
                        ? 'woowa-signal-pulse-4'
                        : undefined
                  )}
                >
                  <Sparkle size={40} weight="fill" />
                </div>
              </div>
              <p
                className={cn(
                  'font-mono text-sm font-semibold tracking-wider',
                  highestRarity === 5
                    ? 'text-amber-300'
                    : highestRarity === 4
                      ? 'text-purple-300'
                      : 'text-sky-300'
                )}
              >
                {highestRarity}★ SIGNAL DETECTED
              </p>
            </div>
          ) : null}

          {stage === 'spotlight' && activeSpotlight ? (
            (() => {
              const meta = getEntityMeta(
                activeSpotlight.itemKind,
                activeSpotlight.itemId,
                resonatorById,
                weaponById,
                icons
              );
              const tier = TIER_STYLES[rarityToTier(activeSpotlight.rarity)];
              return (
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-stretch">
                  <div className="flex w-full items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-[#09090b] p-4 sm:w-1/2">
                    <AssetImage
                      src={meta.splashUrl || meta.iconUrl}
                      alt={meta.name}
                      fallbackText={meta.name}
                      fit="contain"
                      className="max-h-72 w-auto object-contain"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded border px-2 py-0.5 font-mono text-xs font-semibold',
                            tier.filterActive
                          )}
                        >
                          {activeSpotlight.rarity === 5
                            ? formatFiveStarCopyTag(activeSpotlight)
                            : 'NEW'}
                        </span>
                        {activeSpotlight.rarity === 5 ? (
                          <span className="rounded border border-zinc-700 bg-[#09090b] px-2 py-0.5 font-mono text-xs text-zinc-200">
                            Pity {activeSpotlight.pityUsed}
                          </span>
                        ) : null}
                        {activeSpotlight.won5050 === true ? (
                          <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs text-emerald-300">
                            50/50 Won
                          </span>
                        ) : activeSpotlight.won5050 === false ? (
                          <span className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 font-mono text-xs text-rose-300">
                            50/50 Lost (Next Guaranteed)
                          </span>
                        ) : activeSpotlight.wasGuaranteed &&
                          activeSpotlight.rarity === 5 ? (
                          <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-xs text-amber-300">
                            Guaranteed
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <RarityBadge rarity={activeSpotlight.rarity} size={16} />
                        <h3 className="font-display text-2xl font-semibold text-zinc-50">
                          {meta.name}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-zinc-300">
                          {meta.typeIconUrl ? (
                            <img
                              src={meta.typeIconUrl}
                              alt=""
                              width={16}
                              height={16}
                              className="h-4 w-4 shrink-0 object-contain"
                            />
                          ) : null}
                          <span>{meta.typeLabel}</span>
                          <span className="text-zinc-600">·</span>
                          <span className="capitalize">
                            {activeSpotlight.itemKind}
                          </span>
                        </div>
                      </div>

                      {activeSpotlight.afterglowCoral > 0 ? (
                        <div className="pt-1">
                          <CurrencyAmount
                            kind="afterglowCoral"
                            amount={activeSpotlight.afterglowCoral}
                            prefix="+"
                            size={16}
                            amountClassName="text-xs font-medium text-amber-300"
                          />
                        </div>
                      ) : null}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleNextSpotlight}
                        className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-300"
                      >
                        <span>
                          {spotlightIndex + 1 < spotlightPulls.length
                            ? 'Next Reveal'
                            : 'View Summary'}
                        </span>
                        <ArrowRight size={15} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : null}

          {stage === 'summary' ? (
            <>
              {pulls.length > 1 ? (
                <div className="flex flex-col divide-y divide-zinc-800 rounded-md border border-zinc-800 bg-[#09090b] sm:hidden">
                  {pulls.map((pull) => {
                    const meta = getEntityMeta(
                      pull.itemKind,
                      pull.itemId,
                      resonatorById,
                      weaponById,
                      icons
                    );
                    const tier = TIER_STYLES[rarityToTier(pull.rarity)];
                    const coralKind =
                      pull.afterglowCoral > 0
                        ? 'afterglowCoral'
                        : pull.oscillatedCoral > 0
                          ? 'oscillatedCoral'
                          : null;
                    const coralAmt =
                      pull.afterglowCoral > 0
                        ? pull.afterglowCoral
                        : pull.oscillatedCoral;

                    return (
                      <div
                        key={pull.id}
                        className={cn(
                          'group flex items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-[#111114]',
                          tier.borderHover
                        )}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onInspectEntity({
                              kind: pull.itemKind,
                              id: pull.itemId,
                            })
                          }
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span
                            className={cn('h-10 w-1 shrink-0 rounded-full', tier.bar)}
                          />
                          <AssetImage
                            src={meta.iconUrl}
                            alt={meta.name}
                            fallbackText={meta.name}
                            width={44}
                            height={44}
                            fit="contain"
                            className="h-11 w-11 shrink-0 rounded bg-[#111114] p-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'truncate text-xs font-medium text-zinc-100 transition-colors',
                                tier.textHover
                              )}
                            >
                              {meta.name}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <RarityBadge rarity={pull.rarity} size={10} />
                              {meta.typeIconUrl ? (
                                <img
                                  src={meta.typeIconUrl}
                                  alt=""
                                  width={11}
                                  height={11}
                                  className="h-2.5 w-2.5 shrink-0 object-contain"
                                />
                              ) : null}
                              <span className="truncate text-[10px] text-zinc-400">
                                {meta.typeLabel}
                              </span>
                            </div>
                          </div>
                        </button>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {pull.rarity === 5 ? (
                            <span
                              className={cn(
                                'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                pull.copyNumber === 1
                                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                                  : 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                              )}
                            >
                              {formatFiveStarCopyTag(pull)}
                            </span>
                          ) : null}
                          {coralKind ? (
                            <span className="rounded border border-zinc-800 bg-[#111114] px-1 py-0.5">
                              <CurrencyAmount
                                kind={coralKind}
                                amount={coralAmt}
                                prefix="×"
                                size={13}
                                iconPosition="right"
                                interactive
                                amountClassName="text-[10px] text-zinc-200"
                              />
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <div
                className={cn(
                  'gap-2.5',
                  pulls.length === 1
                    ? 'mx-auto grid max-w-[180px] grid-cols-1'
                    : 'hidden sm:grid sm:grid-cols-5'
                )}
              >
                {pulls.map((pull) => {
                  const meta = getEntityMeta(
                    pull.itemKind,
                    pull.itemId,
                    resonatorById,
                    weaponById,
                    icons
                  );
                  const coralKind =
                    pull.afterglowCoral > 0
                      ? 'afterglowCoral'
                      : pull.oscillatedCoral > 0
                        ? 'oscillatedCoral'
                        : null;
                  const coralAmt =
                    pull.afterglowCoral > 0
                      ? pull.afterglowCoral
                      : pull.oscillatedCoral;

                  return (
                    <EntityBoxCard
                      key={pull.id}
                      name={meta.name}
                      imageUrl={meta.iconUrl}
                      imageFit={pull.itemKind === 'weapon' ? 'contain' : 'cover'}
                      rarity={pull.rarity}
                      onClick={() =>
                        onInspectEntity({
                          kind: pull.itemKind,
                          id: pull.itemId,
                        })
                      }
                      topLeft={
                        pull.rarity === 5 ? (
                          <span
                            className={cn(
                              'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                              pull.copyNumber === 1
                                ? 'border-cyan-500/50 bg-[#09090b]/90 text-cyan-200'
                                : 'border-amber-500/50 bg-[#09090b]/90 text-amber-200'
                            )}
                          >
                            {formatFiveStarCopyTag(pull)}
                          </span>
                        ) : undefined
                      }
                      topRight={<EntityTypeCornerBadge meta={meta} />}
                      bottomRight={
                        coralKind ? (
                          <span className="inline-flex rounded border border-zinc-700/80 bg-[#09090b]/90 px-1 py-0.5">
                            <CurrencyAmount
                              kind={coralKind}
                              amount={coralAmt}
                              prefix="×"
                              size={13}
                              iconPosition="right"
                              interactive
                              amountClassName="text-[10px] font-semibold text-zinc-100"
                            />
                          </span>
                        ) : undefined
                      }
                      sublabel={
                        pull.rarity === 5 ? (
                          <span className="font-mono text-[10px] text-amber-300 tabular-nums">
                            Pity {pull.pityUsed}
                          </span>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            </>
          ) : null}
        </div>

        {stage === 'summary' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              <CurrencyAmount
                kind="afterglowCoral"
                amount={totalAfterglow}
                prefix="+"
                size={15}
                interactive
                amountClassName="text-xs font-medium text-amber-300"
              />
              <CurrencyAmount
                kind="oscillatedCoral"
                amount={totalOscillated}
                prefix="+"
                size={15}
                interactive
                amountClassName="text-xs font-medium text-purple-300"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canConveneAgain1}
                onClick={() => onConveneAgain(1)}
                className="rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-100 hover:border-zinc-500 disabled:opacity-45"
              >
                Convene ×1
              </button>
              <button
                type="button"
                disabled={!canConveneAgain10}
                onClick={() => onConveneAgain(10)}
                className="rounded-md bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-45"
              >
                Convene ×10
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                Done
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
