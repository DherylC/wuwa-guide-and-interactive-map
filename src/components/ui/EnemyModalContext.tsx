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
import { ArrowSquareOut, X } from '@phosphor-icons/react';
import { db } from '../../db/schema.ts';
import { dismissModalLayer, pushModalLayer } from '../../lib/modalStack.ts';
import { Type } from '../../styles/Type.ts';
import type { Monster } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import { FormattedGameText } from './FormattedGameText.tsx';

export interface EnemyModalSeed {
  id?: string;
  name: string;
  iconUrl?: string;
  rarityDesc?: string;
  attributes?: Array<{ name: string; iconUrl?: string }>;
  attributeName?: string;
  attributeIconUrl?: string;
  level?: number;
  hp?: number;
  atk?: number;
  def?: number;
  /** Where this enemy appeared, e.g. "Tower of Adversity · Floor 12". */
  context?: string;
}

interface EnemyModalContextValue {
  openEnemyModal: (seed: EnemyModalSeed) => void;
  closeEnemyModal: () => void;
}

const EnemyModalContext = createContext<EnemyModalContextValue | null>(null);

export function useEnemyModal(): EnemyModalContextValue {
  const ctx = useContext(EnemyModalContext);
  if (!ctx) {
    return { openEnemyModal: () => {}, closeEnemyModal: () => {} };
  }
  return ctx;
}

const ENEMY_MODAL_LAYER_ID = 'enemy-modal';

interface StatEntry {
  label: string;
  value: string;
}

export function EnemyModalProvider({ children }: { children: ReactNode }) {
  const [seed, setSeed] = useState<EnemyModalSeed | null>(null);
  const [zIndex, setZIndex] = useState(600);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const closeEnemyModal = useCallback(() => {
    setSeed(null);
    dismissModalLayer(ENEMY_MODAL_LAYER_ID);
  }, []);

  const openEnemyModal = useCallback((nextSeed: EnemyModalSeed) => {
    setSeed(nextSeed);
    const layerZ = pushModalLayer(ENEMY_MODAL_LAYER_ID, () => setSeed(null));
    setZIndex(layerZ);
  }, []);

  const globalMonster = useLiveQuery(async (): Promise<Monster | null> => {
    if (!seed) return null;
    if (seed.id) {
      const byId = await db.monsters.get(seed.id);
      if (byId) return byId;
    }
    const target = seed.name.toLowerCase();
    const all = await db.monsters.toArray();
    return (
      all.find((m) => m.name.toLowerCase() === target) ??
      all.find((m) => m.name.toLowerCase().includes(target)) ??
      null
    );
  }, [seed?.id, seed?.name]);

  useEffect(() => {
    if (seed && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [seed]);

  const displayName = globalMonster?.name ?? seed?.name ?? 'Enemy Details';
  const displayIcon = seed?.iconUrl || globalMonster?.iconUrl;
  const attributes =
    seed?.attributes ??
    (seed?.attributeName
      ? [{ name: seed.attributeName, iconUrl: seed.attributeIconUrl }]
      : []);

  const seasonStats: StatEntry[] = [];
  if (seed?.rarityDesc) seasonStats.push({ label: 'Class', value: seed.rarityDesc });
  if (seed?.level !== undefined) seasonStats.push({ label: 'Level', value: `Lv.${seed.level}` });
  if (seed?.hp !== undefined) seasonStats.push({ label: 'HP', value: seed.hp.toLocaleString() });
  if (seed?.atk !== undefined) seasonStats.push({ label: 'ATK', value: seed.atk.toLocaleString() });
  if (seed?.def !== undefined) seasonStats.push({ label: 'DEF', value: seed.def.toLocaleString() });

  return (
    <EnemyModalContext.Provider value={{ openEnemyModal, closeEnemyModal }}>
      {children}
      {seed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={displayName}
          style={{ zIndex }}
          className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEnemyModal();
          }}
        >
          <div className="woowa-modal-enter relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 p-5">
              <div className="flex items-start gap-3.5">
                <AssetImage
                  src={displayIcon}
                  alt={displayName}
                  fallbackText={displayName}
                  width={64}
                  height={64}
                  className="h-16 w-16 shrink-0 rounded-md border border-zinc-800 bg-[#09090b] p-1 object-contain"
                />
                <div className="space-y-1.5">
                  <h2 className={Type.sectionHeading}>{displayName}</h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {attributes.map((attribute, idx) => (
                      <span
                        key={`${attribute.name}-${idx}`}
                        className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        {attribute.iconUrl ? (
                          <img
                            src={attribute.iconUrl}
                            alt=""
                            width={14}
                            height={14}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="h-3.5 w-3.5 object-contain"
                          />
                        ) : null}
                        {attribute.name}
                      </span>
                    ))}
                  </div>
                  {seed.context ? (
                    <div className="font-mono text-[11px] text-zinc-400">{seed.context}</div>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                aria-label="Close enemy details"
                onClick={closeEnemyModal}
                className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
              >
                <X size={16} />
              </button>
            </div>

            <div
              ref={contentRef}
              className="space-y-4 overflow-y-auto overscroll-contain p-5 text-xs"
            >
              {seasonStats.length > 0 ? (
                <div className="space-y-1.5">
                  <span className={Type.label}>Season stats</span>
                  <dl className="grid grid-cols-2 gap-2">
                    {seasonStats.map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5"
                      >
                        <dt className="text-[10px] text-zinc-500">{stat.label}</dt>
                        <dd className="mt-0.5 font-mono text-xs text-zinc-100 tabular-nums">
                          {stat.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}

              {globalMonster?.resistances && globalMonster.resistances.length > 0 ? (
                <div className="space-y-1.5 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Resistances</span>
                  <ul className="divide-y divide-zinc-800 overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]">
                    {globalMonster.resistances.map((resistance) => (
                      <li
                        key={resistance.name}
                        className="flex items-center justify-between gap-2 px-3 py-1.5"
                      >
                        <span className="inline-flex items-center gap-1.5 text-zinc-300">
                          {resistance.iconUrl ? (
                            <img
                              src={resistance.iconUrl}
                              alt=""
                              width={14}
                              height={14}
                              draggable={false}
                              onContextMenu={(e) => e.preventDefault()}
                              className="h-3.5 w-3.5 object-contain"
                            />
                          ) : null}
                          {resistance.name}
                        </span>
                        <span className="font-mono text-zinc-200 tabular-nums">
                          {resistance.valuePercent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {globalMonster?.description ? (
                <div className="space-y-1 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Description</span>
                  <div className="whitespace-pre-line leading-relaxed text-zinc-300">
                    <FormattedGameText text={globalMonster.description} />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
              <Link
                to="/compendium?tab=monsters"
                onClick={() => {
                  dismissModalLayer(ENEMY_MODAL_LAYER_ID, { skipHistoryBack: true });
                  setSeed(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
              >
                <span>View Monsters Compendium</span>
                <ArrowSquareOut size={13} />
              </Link>
              <button
                type="button"
                onClick={closeEnemyModal}
                className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                Close (Esc)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </EnemyModalContext.Provider>
  );
}
