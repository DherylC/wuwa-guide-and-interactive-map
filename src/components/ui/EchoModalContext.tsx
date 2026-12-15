import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowSquareOut, Clock, X } from '@phosphor-icons/react';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import {
  ECHO_MAIN_STATS_BY_COST,
  ECHO_RARITY_LABELS,
  ECHO_SUBSTAT_RANGES,
  clampEchoRarity,
} from '../../lib/echoStats.ts';
import { dismissModalLayer, pushModalLayer } from '../../lib/modalStack.ts';
import { Type } from '../../styles/Type.ts';
import type { Echo } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import {
  EchoCostBadge,
  RarityBadge,
  SonataBadge,
  StatBadge,
} from './AttributeBadge.tsx';
import { CustomSlider } from './CustomSlider.tsx';
import { FormattedGameText, formatEchoSkill } from './FormattedGameText.tsx';

interface EchoModalContextValue {
  openEchoModal: (echo: Echo) => void;
  closeEchoModal: () => void;
}

const EchoModalContext = createContext<EchoModalContextValue | null>(null);

export function useEchoModal(): EchoModalContextValue {
  const ctx = useContext(EchoModalContext);
  if (!ctx) {
    return {
      openEchoModal: () => {},
      closeEchoModal: () => {},
    };
  }
  return ctx;
}

const ECHO_MODAL_LAYER_ID = 'echo-modal';

export function EchoModalProvider({ children }: { children: ReactNode }) {
  const [activeEcho, setActiveEcho] = useState<Echo | null>(null);
  const [echoRarity, setEchoRarity] = useState<number>(5);
  const [zIndex, setZIndex] = useState(600);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const { showBeta } = useBetaMode();

  useEffect(() => {
    if (activeEcho && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [activeEcho]);

  const sonataSetsRaw = useLiveQuery(() => db.sonataSets.toArray(), []) ?? [];
  const sonataSets = filterBetaVisible(sonataSetsRaw, showBeta);
  const sonataMap = new Map(sonataSets.map((s) => [s.id, s]));

  const closeEchoModal = useCallback(() => {
    setActiveEcho(null);
    dismissModalLayer(ECHO_MODAL_LAYER_ID);
  }, []);

  const openEchoModal = useCallback(
    (echo: Echo) => {
      if (!showBeta && echo.isBeta) return;
      setActiveEcho(echo);
      setEchoRarity(5);
      const layerZ = pushModalLayer(ECHO_MODAL_LAYER_ID, () => setActiveEcho(null));
      setZIndex(layerZ);
    },
    [showBeta]
  );

  const activeRarity = clampEchoRarity(echoRarity);

  return (
    <EchoModalContext.Provider value={{ openEchoModal, closeEchoModal }}>
      {children}
      {activeEcho ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeEcho.name}
          style={{ zIndex }}
          className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEchoModal();
          }}
        >
          <div className="woowa-modal-enter relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 p-5">
              <div className="flex items-start gap-3.5">
                <AssetImage
                  src={activeEcho.iconUrl}
                  alt={activeEcho.name}
                  fallbackText={activeEcho.name}
                  width={68}
                  height={68}
                  className="h-17 w-17 shrink-0 rounded-md border border-zinc-800 bg-[#09090b] object-cover"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className={Type.sectionHeading}>{activeEcho.name}</h2>
                    <EchoCostBadge cost={activeEcho.cost} size="md" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <RarityBadge rarity={activeRarity} size={13} />
                    {activeEcho.cooldownSeconds ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400">
                        <Clock size={13} />
                        CD {activeEcho.cooldownSeconds}s
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close echo details"
                onClick={closeEchoModal}
                className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
              >
                <X size={16} />
              </button>
            </div>

            <div
              ref={contentRef}
              className="space-y-4 overflow-y-auto overscroll-contain p-5 text-xs"
            >
              <div className="space-y-2 border-b border-zinc-800 pb-4">
                <CustomSlider
                  label="Echo Rarity"
                  value={activeRarity}
                  min={2}
                  max={5}
                  stops={[2, 3, 4, 5]}
                  formatValue={(v) => `${v}★`}
                  onChange={setEchoRarity}
                />
                <span className={Type.monoSmall}>{ECHO_RARITY_LABELS[activeRarity]}</span>
              </div>

              <div className="space-y-1.5 border-b border-zinc-800 pb-4">
                <span className={Type.label}>Echo Skill ({activeRarity}★ Scaling)</span>
                <p className="leading-relaxed text-zinc-200">
                  <FormattedGameText text={formatEchoSkill(activeEcho, activeRarity)} />
                </p>
              </div>

              <div className="space-y-2 border-b border-zinc-800 pb-4">
                <span className={Type.label}>Possible Sonata Effects</span>
                <div className="flex flex-wrap gap-1.5">
                  {activeEcho.sonataIds.map((sid) => (
                    <SonataBadge key={sid} sonata={sonataMap.get(sid)} fallbackName={sid} />
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-b border-zinc-800 pb-4">
                <span className={Type.label}>
                  Max Main Stats ({activeEcho.cost}-Cost @ {activeRarity}★)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ECHO_MAIN_STATS_BY_COST[activeEcho.cost].map((row) => (
                    <StatBadge
                      key={row.stat}
                      statName={row.stat}
                      value={row.maxByRarity[activeRarity]}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className={Type.label}>Substat Roll Ranges</span>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {ECHO_SUBSTAT_RANGES.map((sub) => (
                    <StatBadge
                      key={sub.stat}
                      statName={sub.stat}
                      value={`${sub.min}–${sub.max}`}
                      className="w-full justify-between py-1 text-[11px]"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
              <Link
                to={`/compendium?tab=echoes`}
                onClick={() => {
                  dismissModalLayer(ECHO_MODAL_LAYER_ID, { skipHistoryBack: true });
                  setActiveEcho(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
              >
                <span>Open Echoes Compendium</span>
                <ArrowSquareOut size={13} />
              </Link>
              <button
                type="button"
                onClick={closeEchoModal}
                className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                Close (Esc)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </EchoModalContext.Provider>
  );
}
