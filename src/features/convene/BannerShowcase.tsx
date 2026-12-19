import { useEffect, useState } from 'react';
import { Info, Sparkle } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { RarityBadge } from '../../components/ui/AttributeBadge.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { TIER_STYLES, rarityToTier } from '../../lib/attributes.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ConveneBannerCategory, ConveneBannerRecord } from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import { EntityTypeCornerBadge } from './EntityTypeCornerBadge.tsx';
import { getBannerDisplayImage, getEntityMeta } from './conveneHelpers.ts';

interface BannerShowcaseProps {
  banner: ConveneBannerRecord;
  activeTargetId: string;
  onSelectTarget: (targetId: string) => void;
  onOpenPoolModal: () => void;
  onOpenRatesModal: () => void;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
}

const CATEGORY_LABELS: Record<ConveneBannerCategory, string> = {
  'featured-resonator': 'Featured Resonator Convene',
  'featured-weapon': 'Featured Weapon Convene',
  'anniversary-resonator': 'Anniversary Resonator Convene',
  'anniversary-weapon': 'Anniversary Weapon Convene',
  'standard-resonator': 'Standard Resonator Convene',
  'standard-weapon': 'Standard Weapon Convene',
};

export function BannerShowcase({
  banner,
  activeTargetId,
  onSelectTarget,
  onOpenPoolModal,
  onOpenRatesModal,
  resonatorById,
  weaponById,
  icons,
}: BannerShowcaseProps) {
  const imageUrl = getBannerDisplayImage(banner, activeTargetId);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedImageUrl(null);
  }, [imageUrl]);

  const showComposite = !imageUrl || failedImageUrl === imageUrl;

  const primaryFiveId =
    activeTargetId && banner.featuredFiveStarIds.includes(activeTargetId)
      ? activeTargetId
      : banner.featuredFiveStarIds[0];

  const primaryMeta = primaryFiveId
    ? getEntityMeta(
        banner.featuredFiveStarKind,
        primaryFiveId,
        resonatorById,
        weaponById,
        icons
      )
    : null;

  const isTargetable =
    banner.isMultiChoice || banner.poolType === 'standard-weapon';
  const showUpBadge = banner.poolType !== 'standard-resonator';

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#09090b]">
          {!showComposite ? (
            <img
              src={imageUrl}
              alt={banner.title}
              decoding="async"
              referrerPolicy="no-referrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onError={() => setFailedImageUrl(imageUrl)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative h-full w-full bg-[#111114]">
              {primaryMeta ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 pb-8">
                  <AssetImage
                    src={primaryMeta.splashUrl || primaryMeta.iconUrl}
                    alt={primaryMeta.name}
                    fallbackText={primaryMeta.name}
                    fit="contain"
                    className="h-full max-h-full w-auto object-contain opacity-95"
                  />
                </div>
              ) : null}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b]/90 via-[#09090b]/35 to-transparent" />

              <div className="relative z-10 flex h-full flex-col justify-between p-4 pb-11 sm:p-6 sm:pb-12">
                <div className="max-w-[58%] space-y-1.5">
                  <p className="text-[11px] font-medium text-amber-300 sm:text-xs">
                    {CATEGORY_LABELS[banner.category]}
                  </p>
                  <h2 className="font-display text-lg font-semibold leading-tight text-zinc-50 sm:text-2xl">
                    {banner.title}
                  </h2>
                  <div className="hidden space-y-0.5 pt-1 text-[11px] leading-snug text-zinc-300 sm:block sm:text-xs">
                    <p>
                      Every <span className="font-mono font-semibold text-amber-300">10</span>{' '}
                      Convenes guarantees a 4-star or above item.
                    </p>
                    <p>
                      A 5-star{' '}
                      {banner.featuredFiveStarKind === 'resonator'
                        ? 'Resonator'
                        : 'Weapon'}{' '}
                      is guaranteed within{' '}
                      <span className="font-mono font-semibold text-amber-300">80</span>{' '}
                      Convenes.
                    </p>
                  </div>
                </div>

                {banner.featuredFourStarIds.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-zinc-200 sm:text-xs">
                      4-Star{' '}
                      {banner.featuredFourStarKind === 'resonator'
                        ? 'Resonators'
                        : 'Weapons'}{' '}
                      Rate Up
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {banner.featuredFourStarIds.map((id) => {
                        const meta = getEntityMeta(
                          banner.featuredFourStarKind,
                          id,
                          resonatorById,
                          weaponById,
                          icons
                        );
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={onOpenPoolModal}
                            aria-label={meta.name}
                            className={cn(
                              'group flex h-10 w-10 flex-col overflow-hidden rounded border border-zinc-700 bg-[#09090b]/90 transition-colors sm:h-12 sm:w-12',
                              TIER_STYLES.purple.borderHover
                            )}
                          >
                            <AssetImage
                              src={meta.iconUrl}
                              alt={meta.name}
                              fallbackText={meta.name}
                              width={48}
                              height={48}
                              fit={
                                banner.featuredFourStarKind === 'weapon'
                                  ? 'contain'
                                  : 'cover'
                              }
                              className="min-h-0 w-full flex-1"
                            />
                            <span className={cn('block h-[2px] w-full shrink-0', TIER_STYLES.purple.bar)} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              {primaryMeta ? (
                <div className="pointer-events-none absolute top-1/2 right-4 z-10 flex -translate-y-1/2 items-center gap-2.5 rounded-md border border-zinc-700/80 bg-[#09090b]/90 px-3 py-2 sm:right-6">
                  {primaryMeta.typeIconUrl ? (
                    <img
                      src={primaryMeta.typeIconUrl}
                      alt=""
                      width={26}
                      height={26}
                      className="h-6 w-6 shrink-0 object-contain sm:h-7 sm:w-7"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-semibold text-zinc-50 sm:text-base">
                        {primaryMeta.name}
                      </span>
                      {showUpBadge ? (
                        <span className="font-mono text-[10px] font-bold text-amber-300">
                          UP!
                        </span>
                      ) : null}
                    </div>
                    <RarityBadge rarity={5} size={11} />
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-zinc-700/80 bg-[#09090b]/90 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
                {banner.version === 'Permanent'
                  ? 'Permanent'
                  : banner.version === 'Beta'
                    ? 'Beta'
                    : `v${banner.version} · Phase ${banner.phase}`}
              </span>
              {banner.startDate &&
              banner.version !== 'Permanent' &&
              banner.version !== 'Beta' ? (
                <span className="font-mono text-[11px] text-zinc-300 tabular-nums">
                  {banner.startDate} → {banner.endDate}
                </span>
              ) : null}
              {banner.isBeta ? (
                <span className="rounded border border-cyan-500/50 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  BETA
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {isTargetable && banner.featuredFiveStarIds.length > 1 ? (
          <div className="border-t border-zinc-800 bg-[#0d0d10] px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className={Type.label}>
                {banner.poolType === 'standard-weapon'
                  ? 'Select Targeted 5★ Weapon (100% Guaranteed)'
                  : 'Select Rate-Up 5★ Target'}
              </span>
              <span className={Type.monoSmall}>
                {banner.featuredFiveStarIds.length} choices
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {banner.featuredFiveStarIds.map((id) => {
                const meta = getEntityMeta(
                  banner.featuredFiveStarKind,
                  id,
                  resonatorById,
                  weaponById,
                  icons
                );
                const selected = id === primaryFiveId;
                return (
                  <EntityBoxCard
                    key={id}
                    name={meta.name}
                    imageUrl={meta.iconUrl}
                    imageFit={
                      banner.featuredFiveStarKind === 'weapon' ? 'contain' : 'cover'
                    }
                    rarity={5}
                    selected={selected}
                    onClick={() => onSelectTarget(id)}
                    topRight={<EntityTypeCornerBadge meta={meta} />}
                  />
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400">
              <Sparkle size={13} className="text-amber-400" />
              <span>Rate-Up Pool:</span>
            </span>

            {primaryFiveId && primaryMeta ? (
              <button
                type="button"
                onClick={onOpenPoolModal}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-200 transition-colors',
                  TIER_STYLES.yellow.borderHover
                )}
              >
                <AssetImage
                  src={primaryMeta.iconUrl}
                  alt={primaryMeta.name}
                  fallbackText={primaryMeta.name}
                  width={18}
                  height={18}
                  fit="contain"
                  className="h-4.5 w-4.5 shrink-0 rounded-xs bg-[#09090b]"
                />
                <span>5★ {primaryMeta.name}</span>
              </button>
            ) : null}

            {banner.featuredFourStarIds.map((id) => {
              const meta = getEntityMeta(
                banner.featuredFourStarKind,
                id,
                resonatorById,
                weaponById,
                icons
              );
              const tier = TIER_STYLES[rarityToTier(4)];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={onOpenPoolModal}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors',
                    tier.filterActive,
                    tier.borderHover
                  )}
                >
                  <AssetImage
                    src={meta.iconUrl}
                    alt={meta.name}
                    fallbackText={meta.name}
                    width={18}
                    height={18}
                    fit="contain"
                    className="h-4.5 w-4.5 shrink-0 rounded-xs bg-[#09090b]"
                  />
                  <span>4★ {meta.name}</span>
                </button>
              );
            })}

            {banner.featuredFourStarIds.length === 0 ? (
              <button
                type="button"
                onClick={onOpenPoolModal}
                className="rounded-md border border-zinc-800 bg-[#09090b] px-2.5 py-1 font-mono text-xs text-zinc-300 transition-colors hover:border-zinc-600"
              >
                View Standard 5★ & 4★ Pool
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onOpenRatesModal}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#09090b] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500"
          >
            <Info size={14} />
            <span>Rates & Pool</span>
          </button>
        </div>
      </div>
    </div>
  );
}
