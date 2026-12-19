import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Type } from '../../styles/Type.ts';
import type { ConveneBannerRecord } from '../../types/convene.ts';
import type { IconCatalog, Resonator, Weapon } from '../../types/game.ts';
import type { ConveneEntitySeed } from './ConveneEntityModal.tsx';
import { EntityTypeCornerBadge } from './EntityTypeCornerBadge.tsx';
import { getEntityMeta } from './conveneHelpers.ts';
import { useModalLayer } from './useModalLayer.ts';

interface ConveneRatesModalProps {
  open: boolean;
  initialTab?: 'pool' | 'rates';
  banner: ConveneBannerRecord;
  resonatorById: Map<string, Resonator>;
  weaponById: Map<string, Weapon>;
  icons: IconCatalog | undefined;
  onInspectEntity: (seed: ConveneEntitySeed) => void;
  onClose: () => void;
}

const SOFT_PITY_ROWS = [
  { range: 'Pulls 1–65', rate: '0.80%', note: 'Base 5★ rate' },
  { range: 'Pulls 66–70', rate: '+4.0% / pull (4.8% → 20.8%)', note: 'Soft pity Phase 1' },
  { range: 'Pulls 71–75', rate: '+8.0% / pull (28.8% → 60.8%)', note: 'Soft pity Phase 2' },
  { range: 'Pulls 76–79', rate: '+10.0% / pull (70.8% → 100%)', note: 'Soft pity Phase 3' },
  { range: 'Pull 80', rate: '100.0%', note: 'Hard pity guarantee' },
];

type RatesTab = 'pool' | 'rates';

export function ConveneRatesModal({
  open,
  initialTab = 'pool',
  banner,
  resonatorById,
  weaponById,
  icons,
  onInspectEntity,
  onClose,
}: ConveneRatesModalProps) {
  const { zIndex, handleClose } = useModalLayer(open, 'convene-rates', onClose);
  const [tab, setTab] = useState<RatesTab>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const isStandardResonator = banner.poolType === 'standard-resonator';
  const showLimitedFive =
    !isStandardResonator && banner.featuredFiveStarIds.length > 0;
  const limitedLabel =
    banner.poolType === 'standard-weapon'
      ? 'Targeted 5★ Weapons'
      : 'Limited / Featured 5★';

  const renderGroup = (
    title: string,
    kind: 'resonator' | 'weapon',
    ids: string[]
  ) => {
    if (ids.length === 0) return null;
    return (
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className={Type.cardTitle}>{title}</h3>
          <span className={Type.monoSmall}>{ids.length}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {ids.map((id) => {
            const meta = getEntityMeta(kind, id, resonatorById, weaponById, icons);
            return (
              <EntityBoxCard
                key={`${kind}-${id}`}
                name={meta.name}
                imageUrl={meta.iconUrl}
                rarity={meta.rarity}
                onClick={() => onInspectEntity({ kind, id })}
                topLeft={
                  meta.isBeta ? (
                    <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1 py-0.5 font-mono text-[8px] font-semibold text-cyan-300 sm:px-1.5 sm:text-[9px]">
                      BETA
                    </span>
                  ) : undefined
                }
                topRight={<EntityTypeCornerBadge meta={meta} />}
              />
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Convene Rates and Pool Details"
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0d10] px-4 py-3">
          <div className="min-w-0">
            <h2 className={`${Type.sectionHeading} truncate`}>{banner.title}</h2>
          </div>

          <div className="flex items-center gap-2">
            <SegmentedControl<RatesTab>
              ariaLabel="Rates modal tabs"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'pool', label: 'Drop Pool' },
                { value: 'rates', label: 'Rates & Soft Pity' },
              ]}
            />
            <button
              type="button"
              aria-label="Close rates"
              onClick={handleClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {tab === 'pool' ? (
            <>
              {showLimitedFive
                ? renderGroup(
                    limitedLabel,
                    banner.featuredFiveStarKind,
                    banner.featuredFiveStarIds
                  )
                : null}

              {banner.poolType === 'featured-resonator' ||
              banner.poolType === 'standard-resonator'
                ? renderGroup(
                    'Standard 5★ Resonators',
                    'resonator',
                    banner.standardFiveStarIds
                  )
                : null}

              {banner.featuredFourStarIds.length > 0
                ? renderGroup(
                    'Featured 4★ (Rate-Up)',
                    banner.featuredFourStarKind,
                    banner.featuredFourStarIds
                  )
                : null}

              {renderGroup(
                'Standard 4★ Resonators',
                'resonator',
                banner.offBannerFourStarResonatorIds
              )}

              {renderGroup(
                'Standard 4★ Weapons',
                'weapon',
                banner.offBannerFourStarWeaponIds
              )}

              {renderGroup(
                '3★ Weapons',
                'weapon',
                banner.threeStarWeaponIds
              )}
            </>
          ) : (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className={Type.cardTitle}>1:1 Pity & Guarantee Rules</h3>
                <ul className="space-y-1 text-xs leading-relaxed text-zinc-300">
                  <li>
                    • <strong className="text-zinc-100">5★ Guarantee:</strong> Guaranteed within 80 pulls (0.80% base, soft pity ramps from pull 66). Pity is shared across banners of the same pool type.
                  </li>
                  <li>
                    • <strong className="text-zinc-100">50/50 & 100% System:</strong> Featured Resonator uses 50/50 with guarantee on next 5★. Featured Weapon & Standard Weapon are 100% guaranteed to grant your selected target.
                  </li>
                  <li>
                    • <strong className="text-zinc-100">4★ Guarantee:</strong> 6.00% base rate, guaranteed every 10 pulls (50/50 featured 4★ on limited banners). Obtaining a 5★ defers the 4★ guarantee to the next non-5★ pull.
                  </li>
                  <li>
                    • <strong className="text-zinc-100">Coral Cashback:</strong> 5★ Resonator S1–S6 = 15 Afterglow (S7+ = 40), 4★ Resonator S1–S6 = 3 Afterglow (S7+ = 8), 5★ Weapon = 15 Afterglow, 4★ Weapon = 3 Afterglow, 3★ Weapon = 15 Oscillated.
                  </li>
                </ul>
              </section>

              <section className="space-y-2 border-t border-zinc-800 pt-4">
                <h3 className={Type.cardTitle}>5★ Soft Pity Curve</h3>
                <div className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-800 bg-[#111114] text-zinc-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Pull Range</th>
                        <th className="px-3 py-2 font-medium">5★ Probability</th>
                        <th className="px-3 py-2 font-medium">Phase</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 text-zinc-200">
                      {SOFT_PITY_ROWS.map((row) => (
                        <tr key={row.range}>
                          <td className="px-3 py-2 font-mono tabular-nums">
                            {row.range}
                          </td>
                          <td className="px-3 py-2 font-mono text-amber-300 tabular-nums">
                            {row.rate}
                          </td>
                          <td className="px-3 py-2 text-zinc-400">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
