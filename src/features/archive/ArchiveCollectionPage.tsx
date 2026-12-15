import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { MobileDetailModal } from '../../components/ui/MobileDetailModal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { useIsDesktop } from '../../hooks/useIsDesktop.ts';
import { cn } from '../../lib/cn.ts';
import { dismissModalLayer, pushModalLayer } from '../../lib/modalStack.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveLoadingScreen, ArchivePhoneChatBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

type CollectionKind = 'lore' | 'loading' | 'terms' | 'namecards' | 'titles' | 'phone';

const PAGE_SIZE = 100;
const LOADING_SCREEN_LAYER_ID = 'loading-screen-modal';

const TITLES: Record<CollectionKind, string> = {
  lore: 'Information',
  loading: 'Loading Screens',
  terms: 'Glossary & Combat Terms',
  namecards: 'Sigils & Namecards',
  titles: 'Player Titles',
  phone: 'WavesLine Communicator',
};

const PLACEHOLDERS: Record<CollectionKind, string> = {
  lore: 'Search information…',
  loading: 'Search loading screens…',
  terms: 'Search glossary terms…',
  namecards: 'Search sigils & namecards…',
  titles: 'Search player titles…',
  phone: 'Search communicator threads…',
};

export function ArchiveCollectionPage() {
  const { kind: rawKind = 'lore' } = useParams<{ kind: string }>();
  const kind: CollectionKind =
    rawKind === 'loading' ||
    rawKind === 'terms' ||
    rawKind === 'namecards' ||
    rawKind === 'titles' ||
    rawKind === 'phone'
      ? rawKind
      : 'lore';

  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const loadingScreensBundle = useArchiveBundle<ArchiveLoadingScreen[]>(
    kind === 'loading' ? '/data/v1/archive/loading-screens.json' : null
  );

  const isDesktop = useIsDesktop();
  const { showBeta } = useBetaMode();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [mobilePhoneOpen, setMobilePhoneOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState<ArchiveLoadingScreen | null>(null);
  const [screenModalZ, setScreenModalZ] = useState(600);

  const closeScreenModal = () => {
    setActiveScreen(null);
    dismissModalLayer(LOADING_SCREEN_LAYER_ID);
  };

  const openScreenModal = (screen: ArchiveLoadingScreen) => {
    setActiveScreen(screen);
    const layerZ = pushModalLayer(LOADING_SCREEN_LAYER_ID, () => setActiveScreen(null));
    setScreenModalZ(layerZ);
  };

  useEffect(
    () => () => {
      dismissModalLayer(LOADING_SCREEN_LAYER_ID, { skipHistoryBack: true });
    },
    []
  );

  useDocumentMeta(
    `${TITLES[kind]} — WooWa`,
    `Browse all Wuthering Waves ${TITLES[kind].toLowerCase()}.`
  );

  const q = search.trim().toLowerCase();

  // memo: expensive over full catalog
  const items = useMemo(() => {
    if (kind === 'loading') {
      return filterBetaVisible(loadingScreensBundle.data ?? [], showBeta).filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      );
    }
    if (!archive) return [];
    if (kind === 'lore') {
      return filterBetaVisible(archive.infoEntries, showBeta).filter(
        (i) => !q || i.title.toLowerCase().includes(q) || i.text.toLowerCase().includes(q)
      );
    }
    if (kind === 'terms') {
      return filterBetaVisible(archive.terms, showBeta).filter(
        (t) => !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }
    if (kind === 'namecards') {
      return filterBetaVisible(archive.namecards, showBeta).filter((n) =>
        !q || n.name.toLowerCase().includes(q)
      );
    }
    if (kind === 'titles') {
      return filterBetaVisible(archive.titles, showBeta).filter((t) =>
        !q || t.name.toLowerCase().includes(q)
      );
    }
    return filterBetaVisible(archive.phoneChats ?? [], showBeta).filter((p) =>
      !q || p.name.toLowerCase().includes(q)
    );
  }, [archive, loadingScreensBundle.data, kind, q, showBeta]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activePhonePath =
    kind === 'phone' && selectedChatId
      ? `/data/v1/archive/phone/${selectedChatId}.json`
      : null;
  const phoneDetail = useArchiveBundle<ArchivePhoneChatBundle>(activePhonePath);

  const renderPhoneMessages = (messages: ArchivePhoneChatBundle['messages']) => (
    <div className="space-y-2.5">
      {messages.map((m, idx) => (
        <div
          key={`${m.id}-${idx}`}
          className="flex items-start gap-2.5 rounded border border-zinc-800 bg-[#09090b] p-3 text-xs"
        >
          {m.headIconUrl ? (
            <img
              src={m.headIconUrl}
              alt=""
              width={28}
              height={28}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="pointer-events-none h-7 w-7 shrink-0 rounded-full object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="font-medium text-cyan-300">{m.speaker}</div>
            {m.text ? <p className="text-zinc-300">{m.text}</p> : null}
            {m.emojiIconUrl ? (
              <div className="flex items-center gap-1.5 pt-1">
                <img
                  src={m.emojiIconUrl}
                  alt={m.emojiName ?? ''}
                  width={40}
                  height={40}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="h-10 w-10 object-contain"
                />
                {m.emojiName ? (
                  <span className="text-[11px] text-zinc-400">{m.emojiName}</span>
                ) : null}
              </div>
            ) : null}
            {m.attachmentUrl ? (
              <img
                src={m.attachmentUrl}
                alt=""
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className="mt-1.5 max-h-32 rounded border border-zinc-800 object-contain"
              />
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <ArchiveBackHeader title={TITLES[kind]} />

      <div className="w-full space-y-1 sm:space-y-1.5">
        <label htmlFor="archive-collection-search" className={Type.label}>
          Search
        </label>
        <div className="relative">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
          />
          <input
            id="archive-collection-search"
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={PLACEHOLDERS[kind]}
            className="h-9 w-full rounded-md border border-zinc-800 bg-[#111114] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={items.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {kind === 'lore' && archive ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(visible as typeof archive.infoEntries).map((info) => (
            <article
              key={info.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-5"
            >
              <div className="space-y-2">
                <h2 className="font-display text-base font-semibold text-zinc-100">
                  {info.title}
                </h2>
                <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-300">
                  {info.text}
                </p>
              </div>
              {info.pictures && info.pictures.length > 0 ? (
                <div className="space-y-2 pt-1">
                  {info.pictures.map((pic) => (
                    <div
                      key={pic}
                      className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]"
                    >
                      <AssetImage
                        src={pic}
                        alt={info.title}
                        fallbackText={info.title}
                        className="max-h-72 w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {kind === 'loading' ? (
        loadingScreensBundle.loading ? (
          <p className={Type.bodyMuted}>Loading gallery…</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(visible as ArchiveLoadingScreen[]).map((screen) => (
              <button
                key={screen.id}
                type="button"
                onClick={() => openScreenModal(screen)}
                className="group flex w-full flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#111114] text-left transition-colors hover:border-amber-400/60"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <AssetImage
                    src={screen.imageUrl}
                    alt={screen.title}
                    fallbackText={screen.title}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                </div>
                <div className="space-y-1 border-t border-zinc-800 p-3 sm:p-4">
                  <h2 className="font-display text-base font-semibold text-amber-300 sm:text-lg">
                    {screen.title}
                  </h2>
                  {screen.description ? (
                    <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-300">
                      {screen.description}
                    </p>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        )
      ) : null}

      {kind === 'terms' && archive ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(visible as typeof archive.terms).map((term) => (
            <article
              key={term.id}
              className="space-y-1.5 rounded-lg border border-zinc-800 bg-[#111114] p-4"
            >
              <h2 className={Type.cardTitle}>{term.title}</h2>
              <p className="break-words text-xs leading-relaxed text-zinc-400">
                <FormattedGameText text={term.description} />
              </p>
            </article>
          ))}
        </div>
      ) : null}

      {kind === 'namecards' && archive ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
          {(visible as typeof archive.namecards).map((nc) => (
            <EntityBoxCard
              key={nc.id}
              name={nc.name}
              imageUrl={nc.cardUrl || nc.iconUrl}
              rarity={4}
              topLeft={
                nc.isBeta ? (
                  <span className="rounded border border-cyan-500/50 bg-[#09090b]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                    BETA
                  </span>
                ) : null
              }
            />
          ))}
        </div>
      ) : null}

      {kind === 'titles' && archive ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {(visible as typeof archive.titles).map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-[#111114] px-3 py-2.5 text-xs"
            >
              <span className="font-medium text-zinc-100">{t.name}</span>
              {t.bgIconUrl ? (
                <img
                  src={t.bgIconUrl}
                  alt=""
                  width={56}
                  height={20}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-none h-5 w-14 shrink-0 rounded object-cover"
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {kind === 'phone' && archive ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-6">
            {(visible as NonNullable<typeof archive.phoneChats>).map((chat) => (
              <button
                key={chat.id}
                type="button"
                onClick={() => {
                  setSelectedChatId(chat.id);
                  if (!isDesktop) setMobilePhoneOpen(true);
                }}
                className={cn(
                  'flex items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                  selectedChatId === chat.id
                    ? 'border-amber-500/50 bg-[#18181d]'
                    : 'border-zinc-800 bg-[#111114] hover:border-zinc-700'
                )}
              >
                <AssetImage
                  src={chat.iconUrl}
                  alt={chat.name}
                  fallbackText={chat.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 rounded-full border border-zinc-800 bg-zinc-950 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="break-words text-xs font-medium text-zinc-100">{chat.name}</div>
                  <div className="font-mono text-[11px] text-zinc-400">
                    {chat.isGroupChat ? `Group · ${chat.peopleNum}` : 'Direct'}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="hidden lg:block lg:col-span-6">
            {selectedChatId && phoneDetail.data ? (
              <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#111114]">
                <h2 className="shrink-0 border-b border-zinc-800 px-5 py-3.5 font-display text-base font-medium text-zinc-100">
                  {phoneDetail.data.name}
                </h2>
                <div className="flex-1 overflow-y-auto overscroll-contain p-5">
                  {renderPhoneMessages(phoneDetail.data.messages)}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6 text-center">
                <p className={Type.bodyMuted}>Select a communicator thread to inspect messages.</p>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <MobileDetailModal
        open={kind === 'phone' && mobilePhoneOpen && selectedChatId !== null}
        title={phoneDetail.data?.name ?? 'Communicator Thread'}
        onClose={() => setMobilePhoneOpen(false)}
      >
        {phoneDetail.loading ? (
          <p className={Type.bodyMuted}>Loading messages…</p>
        ) : phoneDetail.data ? (
          renderPhoneMessages(phoneDetail.data.messages)
        ) : (
          <p className={Type.bodyMuted}>Thread unavailable.</p>
        )}
      </MobileDetailModal>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={items.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {activeScreen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeScreen.title}
          style={{ zIndex: screenModalZ }}
          className="fixed inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeScreenModal();
          }}
        >
          <div className="woowa-modal-enter flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
              <h2 className="font-display text-base font-semibold text-amber-300">
                {activeScreen.title}
              </h2>
              <button
                type="button"
                aria-label="Close loading screen"
                onClick={closeScreenModal}
                className="rounded border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto overscroll-contain p-5">
              <div className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]">
                <AssetImage
                  src={activeScreen.imageUrl}
                  alt={activeScreen.title}
                  fallbackText={activeScreen.title}
                  className="max-h-[60vh] w-full object-contain"
                />
              </div>
              {activeScreen.tips.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeScreen.tips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="space-y-1 rounded border border-zinc-800 bg-[#09090b] p-3 text-xs"
                    >
                      <div className="font-semibold text-amber-300">{tip.title}</div>
                      <p className="leading-relaxed text-zinc-300">{tip.text}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
