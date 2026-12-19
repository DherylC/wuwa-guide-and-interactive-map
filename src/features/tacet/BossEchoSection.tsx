import { useMemo, useState } from 'react';
import { ArrowsLeftRight, Skull } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import {
  EchoCostBadge,
  RarityBadge,
  SonataBadge,
} from '../../components/ui/AttributeBadge.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { Type } from '../../styles/Type.ts';
import type { Echo, SonataSet } from '../../types/game.ts';

interface BossEchoSectionProps {
  bossEchoes: readonly Echo[];
  sonataMap: Map<string, SonataSet>;
  onSimulateBoss: (bossEcho: Echo, claims: 1 | 2 | 4) => void;
  onInspectSonata: (sonata: SonataSet) => void;
}

export function BossEchoSection({
  bossEchoes,
  sonataMap,
  onSimulateBoss,
  onInspectSonata,
}: BossEchoSectionProps) {
  const [selectedBossId, setSelectedBossId] = useState<string>('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedBoss = useMemo(() => {
    if (bossEchoes.length === 0) return undefined;
    return (
      bossEchoes.find((echo) => echo.id === selectedBossId) ?? bossEchoes[0]
    );
  }, [bossEchoes, selectedBossId]);

  if (!selectedBoss) return null;

  const sonataCount = selectedBoss.sonataIds.length;
  const sharePercent =
    sonataCount > 0 ? (100 / sonataCount).toFixed(sonataCount === 1 ? 0 : 1) : '0';

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Skull size={18} className="text-amber-400" />
        <h2 className={Type.sectionHeading}>Boss Echo Simulation (4-Cost)</h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-[#111114] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <AssetImage
                src={selectedBoss.iconUrl}
                alt={selectedBoss.name}
                fallbackText={selectedBoss.name}
                className="h-14 w-14 shrink-0 rounded-md border border-amber-400/40 bg-zinc-900 object-cover"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-zinc-100">
                    {selectedBoss.name}
                  </span>
                  <RarityBadge rarity={5} size={13} />
                  <EchoCostBadge cost={4} size="sm" />
                </div>
                <p className="text-xs text-zinc-400 tabular-nums">
                  Lv. 25 5★ output · {sonataCount} possible Sonata{' '}
                  {sonataCount === 1 ? 'Set' : 'Sets'} ({sharePercent}% each)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              aria-expanded={pickerOpen}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/60 hover:text-amber-200"
            >
              <ArrowsLeftRight size={14} />
              <span>{pickerOpen ? 'Close' : 'Change Echo'}</span>
            </button>
          </div>

          <div className="space-y-2.5 p-4">
            <div className={Type.label}>Possible Sonata Sets</div>
            <div className="flex flex-wrap gap-2">
              {selectedBoss.sonataIds.map((sonataId) => {
                const sonata = sonataMap.get(sonataId);
                return (
                  <div
                    key={sonataId}
                    className="inline-flex items-center gap-2"
                  >
                    <SonataBadge
                      sonata={sonata}
                      fallbackName={sonataId}
                      onClick={sonata ? () => onInspectSonata(sonata) : undefined}
                    />
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {sharePercent}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-[#111114] lg:col-span-4">
          <div className="px-4 py-3">
            <span className={Type.label}>Absorb Boss Drop</span>
          </div>

          <div className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((claims) => (
                <button
                  key={claims}
                  type="button"
                  onClick={() => onSimulateBoss(selectedBoss, claims)}
                  className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-amber-400/60 hover:bg-zinc-800 tabular-nums"
                >
                  Boss ×{claims}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400">
              Rolls Lv. 25 5★ Cost 4 main stats, fixed ATK +150, and 5 tuned
              substats.
            </p>
          </div>
        </div>
      </div>

      {pickerOpen ? (
        <div className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
          {bossEchoes.map((echo) => (
            <EntityBoxCard
              key={echo.id}
              name={echo.name}
              imageUrl={echo.iconUrl}
              rarity={5}
              selected={echo.id === selectedBoss.id}
              onClick={() => {
                setSelectedBossId(echo.id);
                setPickerOpen(false);
              }}
              topRight={
                <div className="flex items-center gap-0.5">
                  {echo.sonataIds.map((sonataId) => {
                    const sonata = sonataMap.get(sonataId);
                    if (!sonata?.iconUrl) return null;
                    return (
                      <AssetImage
                        key={sonataId}
                        src={sonata.iconUrl}
                        alt={sonata.name}
                        fallbackText={sonata.name}
                        className="h-4 w-4 object-contain sm:h-5 sm:w-5"
                      />
                    );
                  })}
                </div>
              }
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
