import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import { ArrowSquareOut, BookOpenText, X } from '@phosphor-icons/react';
import { useArchiveRecord } from '../../hooks/useCatalogData.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { dismissModalLayer, pushModalLayer } from '../../lib/modalStack.ts';
import {
  getGlossaryLookup,
  hasGlossaryTermInLookup,
  lookupGlossaryTerm,
  type GlossaryLookup,
  type ResolvedGlossaryTerm,
} from '../../lib/termLookup.ts';
import { Type } from '../../styles/Type.ts';
import { FormattedGameText } from './FormattedGameText.tsx';

export interface TermModalPayload {
  term: string;
  relatedTerms?: string[];
  localDefinitions?: Record<string, string>;
}

interface TermModalContextValue {
  openTermModal: (payload: TermModalPayload) => void;
  closeTermModal: () => void;
  hasGlossaryTerm: (term: string) => boolean;
}

const TermModalContext = createContext<TermModalContextValue | null>(null);

const FALLBACK_ACTIONS: TermModalContextValue = {
  openTermModal: () => {},
  closeTermModal: () => {},
  hasGlossaryTerm: () => false,
};

export function useTermModal(): TermModalContextValue {
  const ctx = useContext(TermModalContext);
  return ctx ?? FALLBACK_ACTIONS;
}

const TERM_MODAL_LAYER_ID = 'term-modal';

interface RelatedTermEntry {
  rawTerm: string;
  resolved: ResolvedGlossaryTerm | null;
  localDef?: string;
}

interface TermModalDataValue {
  payload: TermModalPayload;
  zIndex: number;
  displayTitle: string;
  resolvedPrimary: ResolvedGlossaryTerm | null;
  primaryLocalDef: string | undefined;
  otherSectionTerms: RelatedTermEntry[];
  closeTermModal: () => void;
  onViewGlossary: () => void;
  onSelectSiblingTerm: (nextTerm: string) => void;
}

const TermModalDataContext = createContext<TermModalDataValue | null>(null);

function TermModalDialog() {
  const data = useContext(TermModalDataContext);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const payload = data?.payload;

  useEffect(() => {
    if (payload && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [payload]);

  if (!data) return null;

  const {
    zIndex,
    displayTitle,
    resolvedPrimary,
    primaryLocalDef,
    otherSectionTerms,
    closeTermModal,
    onViewGlossary,
    onSelectSiblingTerm,
  } = data;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={displayTitle}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTermModal();
      }}
    >
      <div className="woowa-modal-enter relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-sky-500/35 bg-sky-500/10 text-sky-300">
              <BookOpenText size={18} />
            </span>
            <div className="space-y-1">
              <h2 className={Type.sectionHeading}>{displayTitle}</h2>
              {resolvedPrimary?.matchedByAlias &&
              resolvedPrimary.term.title.toLowerCase() !==
                data.payload.term.trim().toLowerCase() ? (
                <p className="text-[11px] text-zinc-400">
                  Matched from{' '}
                  <span className="text-sky-300">{data.payload.term}</span>
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            aria-label="Close term details"
            onClick={closeTermModal}
            className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        <div ref={contentRef} className="space-y-4 overflow-y-auto overscroll-contain p-5 text-xs">
          <div className="space-y-1.5">
            {resolvedPrimary ? (
              <p className="leading-relaxed text-zinc-200">
                <FormattedGameText
                  text={resolvedPrimary.term.description}
                  localDefinitions={data.payload.localDefinitions}
                />
              </p>
            ) : primaryLocalDef ? (
              <p className="leading-relaxed text-zinc-200">
                <FormattedGameText
                  text={primaryLocalDef}
                  localDefinitions={data.payload.localDefinitions}
                />
              </p>
            ) : (
              <p className={Type.bodyMuted}>
                No separate glossary entry was found for "{data.payload.term}" in the Archive.
              </p>
            )}
          </div>

          {otherSectionTerms.length > 0 ? (
            <div className="space-y-2 border-t border-zinc-800/80 pt-3">
              <span className={Type.label}>
                Other terms in this section ({otherSectionTerms.length})
              </span>
              <div className="divide-y divide-zinc-800 overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]">
                {otherSectionTerms.map((entry) => {
                  const entryTitle = entry.resolved?.term.title ?? entry.rawTerm;
                  const entryDesc = entry.resolved?.term.description ?? entry.localDef;
                  return (
                    <div key={entry.rawTerm} className="space-y-1 px-3 py-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectSiblingTerm(entry.rawTerm)}
                          className="text-left text-xs font-medium text-sky-400 underline decoration-sky-400/50 decoration-dotted underline-offset-4 transition-colors hover:text-sky-300"
                        >
                          {entryTitle}
                        </button>
                        {entry.resolved?.matchedByAlias &&
                        entryTitle.toLowerCase() !== entry.rawTerm.trim().toLowerCase() ? (
                          <span className="text-[10px] text-zinc-500">{entry.rawTerm}</span>
                        ) : null}
                      </div>
                      {entryDesc ? (
                        <p className="leading-relaxed text-zinc-400">
                          <FormattedGameText
                            text={entryDesc}
                            localDefinitions={data.payload.localDefinitions}
                          />
                        </p>
                      ) : (
                        <p className="text-[11px] text-zinc-500">
                          No separate glossary entry found in the Archive.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
          <Link
            to="/archive/entries/terms"
            onClick={onViewGlossary}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
          >
            <span>View Glossary & Terms</span>
            <ArrowSquareOut size={13} />
          </Link>
          <button
            type="button"
            onClick={closeTermModal}
            className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}

export function TermModalProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<TermModalPayload | null>(null);
  const [zIndex, setZIndex] = useState(600);
  const { showBeta } = useBetaMode();
  const archive = useArchiveRecord();

  const visibleTerms = useMemo(
    () => filterBetaVisible(archive?.terms ?? [], showBeta),
    [archive?.terms, showBeta]
  );
  const lookup = getGlossaryLookup(visibleTerms);
  const lookupRef = useRef<GlossaryLookup>(lookup);
  lookupRef.current = lookup;

  const [actions] = useState<TermModalContextValue>(() => ({
    openTermModal: (next) => {
      setPayload(next);
      const layerZ = pushModalLayer(TERM_MODAL_LAYER_ID, () => setPayload(null));
      setZIndex(layerZ);
    },
    closeTermModal: () => {
      setPayload(null);
      dismissModalLayer(TERM_MODAL_LAYER_ID);
    },
    hasGlossaryTerm: (term) => hasGlossaryTermInLookup(term, lookupRef.current),
  }));
  const closeTermModal = actions.closeTermModal;

  const resolvedPrimary = payload ? lookupGlossaryTerm(payload.term, lookup) : null;
  const primaryLocalDef = payload?.localDefinitions?.[payload.term.trim().toLowerCase()];

  const otherSectionTerms: RelatedTermEntry[] = [];
  if (payload?.relatedTerms && payload.relatedTerms.length > 0) {
    const activeKey = payload.term.trim().toLowerCase();
    const seen = new Set<string>([activeKey]);
    for (const raw of payload.relatedTerms) {
      const key = raw.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      otherSectionTerms.push({
        rawTerm: raw,
        resolved: lookupGlossaryTerm(raw, lookup),
        localDef: payload.localDefinitions?.[key],
      });
    }
  }

  const displayTitle = resolvedPrimary?.term.title ?? payload?.term ?? 'Term Details';

  const handleSelectSiblingTerm = (nextTerm: string) => {
    if (!payload) return;
    const allTerms = Array.from(new Set([payload.term, ...(payload.relatedTerms ?? [])]));
    setPayload({
      term: nextTerm,
      relatedTerms: allTerms,
      localDefinitions: payload.localDefinitions,
    });
  };

  const handleViewGlossary = () => {
    dismissModalLayer(TERM_MODAL_LAYER_ID, { skipHistoryBack: true });
    setPayload(null);
  };

  const modalData: TermModalDataValue | null = payload
    ? {
        payload,
        zIndex,
        displayTitle,
        resolvedPrimary,
        primaryLocalDef,
        otherSectionTerms,
        closeTermModal,
        onViewGlossary: handleViewGlossary,
        onSelectSiblingTerm: handleSelectSiblingTerm,
      }
    : null;

  return (
    <TermModalContext.Provider value={actions}>
      {children}
      {modalData ? (
        <TermModalDataContext.Provider value={modalData}>
          <TermModalDialog />
        </TermModalDataContext.Provider>
      ) : null}
    </TermModalContext.Provider>
  );
}
