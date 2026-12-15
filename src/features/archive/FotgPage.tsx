import { useMemo, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { BetaHiddenNotice } from '../../components/ui/BetaHiddenNotice.tsx';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { EntityBoxCard } from '../../components/ui/EntityBoxCard.tsx';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { db } from '../../db/schema.ts';
import { filterBetaVisible, useBetaMode } from '../../hooks/useBetaMode.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveFotgBuff, ArchiveFotgCycleBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

const BUFF_PAGE_SIZE = 100;

function FotgBuffPoolView() {
  useDocumentMeta(
    'Dreamscape Power Buff Pool — FoTG — WooWa',
    'Browse all Dreamscape Power buffs from Fantasies of the Thousand Gateways.'
  );
  const { data, loading, error } = useArchiveBundle<ArchiveFotgBuff[]>(
    '/data/v1/archive/fotg-buffpool.json'
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // memo: expensive over full catalog
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter(
      (b) => !q || b.name.toLowerCase().includes(q) || b.desc.toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / BUFF_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * BUFF_PAGE_SIZE, safePage * BUFF_PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <ArchiveBackHeader title="Dreamscape Power Buff Pool" />

      <div className="w-full space-y-1 sm:space-y-1.5">
        <label htmlFor="fotg-buff-search" className={Type.label}>
          Search
        </label>
        <div className="relative">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
          />
          <input
            id="fotg-buff-search"
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Dreamscape buff name or effect…"
            className="h-9 w-full rounded-md border border-zinc-800 bg-[#111114] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>
      </div>

      {loading ? <p className={Type.bodyMuted}>Loading buff pool…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={BUFF_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="buffs"
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {pageItems.map((b) => (
          <article
            key={b.id}
            className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-4"
          >
            {b.iconUrl ? (
              <img
                src={b.iconUrl}
                alt=""
                width={32}
                height={32}
                loading="lazy"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className="pointer-events-none h-8 w-8 shrink-0 object-contain"
              />
            ) : null}
            <div className="min-w-0 space-y-1">
              <h2 className={Type.cardTitle}>{b.name}</h2>
              <p className="text-xs leading-relaxed text-zinc-400">
                <FormattedGameText text={b.desc} />
              </p>
            </div>
          </article>
        ))}
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={BUFF_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="buffs"
      />
    </div>
  );
}

export function FotgPage() {
  const { id = '' } = useParams<{ id: string }>();
  if (id === 'buffpool') {
    return <FotgBuffPoolView />;
  }
  return <FotgCycleView id={id} />;
}

function FotgCycleView({ id }: { id: string }) {
  const navigate = useNavigate();
  const { showBeta } = useBetaMode();
  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const allCycles = archive?.endgame.fotgCycles ?? [];
  const currentEntry = allCycles.find((c) => c.id === id);
  const isBetaBlocked = Boolean(currentEntry?.isBeta && !showBeta);

  const resonators = useLiveQuery(() => db.resonators.toArray(), []) ?? [];
  const slugById = new Map(
    filterBetaVisible(resonators, showBeta).map((r) => [r.id, r.slug])
  );
  const { data, loading, error } = useArchiveBundle<ArchiveFotgCycleBundle>(
    id && !isBetaBlocked ? `/data/v1/archive/fotg/${id}.json` : null
  );

  useDocumentMeta(
    data && !isBetaBlocked ? `${data.cycleName} — FoTG — WooWa` : 'Fantasies of the Thousand Gateways — WooWa',
    'Weekly Fantasies of the Thousand Gateways Dreamscape modifier and recommended Resonators.'
  );

  if (isBetaBlocked) {
    return (
      <BetaHiddenNotice
        title="Beta FoTG Cycle Hidden"
        description="This Fantasies of the Thousand Gateways cycle belongs to unreleased Beta data and is hidden while Beta Content is turned off in Settings."
        backTo="/archive?tab=endgame"
        backLabel="Back to Archive"
      />
    );
  }

  const cycles = filterBetaVisible(allCycles, showBeta);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <ArchiveBackHeader
        title={data?.cycleName ?? `FoTG Cycle #${id}`}
        badge={data?.start && data?.finish ? `${data.start} → ${data.finish}` : undefined}
      />

      {cycles.length > 0 ? (
        <div className="max-w-xs">
          <CustomSelect
            label="Switch Week"
            value={id}
            onChange={(nextId) => navigate(`/archive/fotg/${nextId}`)}
            options={cycles
              .slice()
              .reverse()
              .map((c) => ({
                value: c.id,
                label: `#${c.id} · ${c.start} → ${c.finish}`,
              }))}
          />
        </div>
      ) : null}

      {loading ? <p className={Type.bodyMuted}>Loading weekly cycle…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-6">
          {data.buffDesc ? (
            <section className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              {data.buffIconUrl ? (
                <img
                  src={data.buffIconUrl}
                  alt=""
                  width={36}
                  height={36}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-none h-9 w-9 shrink-0 object-contain"
                />
              ) : null}
              <div className="space-y-1">
                <h2 className={Type.sectionHeading}>Weekly Dreamscape Modifier</h2>
                <p className="text-xs leading-relaxed text-zinc-300">
                  <FormattedGameText text={data.buffDesc} />
                </p>
              </div>
            </section>
          ) : null}

          {data.featuredRoles.length > 0 ? (
            <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <h2 className={Type.sectionHeading}>
                Recommended Resonators ({data.featuredRoles.length})
              </h2>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
                {data.featuredRoles.map((r) => {
                  const slug = slugById.get(r.id);
                  return (
                    <EntityBoxCard
                      key={r.id}
                      name={r.name}
                      imageUrl={r.iconUrl}
                      rarity={r.rarity}
                      to={slug ? `/resonators/${slug}` : undefined}
                      topRight={
                        r.attributeIconUrl ? (
                          <img
                            src={r.attributeIconUrl}
                            alt=""
                            width={18}
                            height={18}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="pointer-events-none h-4.5 w-4.5 rounded-full bg-[#09090b]/85 p-0.5 object-contain"
                          />
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
