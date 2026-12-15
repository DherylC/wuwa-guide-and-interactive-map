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
import { useBetaMode } from '../../hooks/useBetaMode.ts';
import { dismissModalLayer, pushModalLayer } from '../../lib/modalStack.ts';
import { Type } from '../../styles/Type.ts';
import type { GameItem, Rarity } from '../../types/game.ts';
import { AssetImage } from './AssetImage.tsx';
import { RarityBadge } from './AttributeBadge.tsx';
import { FormattedGameText } from './FormattedGameText.tsx';

export interface ItemModalSeed {
  itemId?: string;
  name?: string;
  iconUrl?: string;
  rarity?: Rarity;
}

interface ItemModalContextValue {
  openItemModal: (seed: ItemModalSeed) => void;
  closeItemModal: () => void;
}

const ItemModalContext = createContext<ItemModalContextValue | null>(null);

export function useItemModal(): ItemModalContextValue {
  const ctx = useContext(ItemModalContext);
  if (!ctx) {
    return {
      openItemModal: () => {},
      closeItemModal: () => {},
    };
  }
  return ctx;
}

const ITEM_MODAL_LAYER_ID = 'item-modal';

export function ItemModalProvider({ children }: { children: ReactNode }) {
  const [seed, setSeed] = useState<ItemModalSeed | null>(null);
  const [zIndex, setZIndex] = useState(600);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const { showBeta } = useBetaMode();

  const closeItemModal = useCallback(() => {
    setSeed(null);
    dismissModalLayer(ITEM_MODAL_LAYER_ID);
  }, []);

  const openItemModal = useCallback((nextSeed: ItemModalSeed) => {
    setSeed(nextSeed);
    const layerZ = pushModalLayer(ITEM_MODAL_LAYER_ID, () => setSeed(null));
    setZIndex(layerZ);
  }, []);

  const resolvedItem = useLiveQuery(async (): Promise<GameItem | null> => {
    if (!seed) return null;
    if (seed.itemId) {
      const byId = await db.items.get(seed.itemId);
      if (byId && (showBeta || !byId.isBeta)) return byId;
    }
    if (seed.name) {
      const targetName = seed.name.toLowerCase();
      const all = (await db.items.toArray()).filter((i) => showBeta || !i.isBeta);
      const exact = all.find((i) => i.name.toLowerCase() === targetName);
      if (exact) return exact;
      const partial = all.find((i) => i.name.toLowerCase().includes(targetName));
      if (partial) return partial;
    }
    return null;
  }, [seed?.itemId, seed?.name, showBeta]);

  useEffect(() => {
    if (seed && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [seed, resolvedItem?.id]);

  const displayName = resolvedItem?.name ?? seed?.name ?? 'Item Details';
  const displayIcon = resolvedItem?.iconUrl || seed?.iconUrl;
  const displayRarity: Rarity = resolvedItem?.rarity ?? seed?.rarity ?? 3;

  return (
    <ItemModalContext.Provider value={{ openItemModal, closeItemModal }}>
      {children}
      {seed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={displayName}
          style={{ zIndex }}
          className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeItemModal();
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
                  <div className="flex flex-wrap items-center gap-2">
                    <RarityBadge rarity={displayRarity} size={12} />
                    {resolvedItem?.typeName ? (
                      <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-xs text-zinc-300">
                        {resolvedItem.typeName}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close item details"
                onClick={closeItemModal}
                className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
              >
                <X size={16} />
              </button>
            </div>

            <div
              ref={contentRef}
              className="space-y-4 overflow-y-auto overscroll-contain p-5 text-xs"
            >
              {resolvedItem?.description ? (
                <div className="space-y-1">
                  <span className={Type.label}>Usage / Effect</span>
                  <p className="leading-relaxed text-zinc-200">
                    <FormattedGameText text={resolvedItem.description} />
                  </p>
                </div>
              ) : null}

              {resolvedItem?.bgDescription ? (
                <div className="space-y-1 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Description</span>
                  <p className="whitespace-pre-line leading-relaxed text-zinc-400">
                    {resolvedItem.bgDescription}
                  </p>
                </div>
              ) : null}

              {resolvedItem?.access && resolvedItem.access.length > 0 ? (
                <div className="space-y-1.5 border-t border-zinc-800/80 pt-3">
                  <span className={Type.label}>Obtained From</span>
                  <ul className="space-y-1 text-zinc-300">
                    {resolvedItem.access.map((source) => (
                      <li
                        key={source}
                        className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-1.5"
                      >
                        {source}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {!resolvedItem ? (
                <p className={Type.bodyMuted}>
                  Full item catalog metadata is not available for this entry.
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
              {resolvedItem ? (
                <Link
                  to={`/compendium?tab=items&item=${resolvedItem.id}`}
                  onClick={() => {
                    dismissModalLayer(ITEM_MODAL_LAYER_ID, { skipHistoryBack: true });
                    setSeed(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
                >
                  <span>View in Items Compendium</span>
                  <ArrowSquareOut size={13} />
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={closeItemModal}
                className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
              >
                Close (Esc)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ItemModalContext.Provider>
  );
}
