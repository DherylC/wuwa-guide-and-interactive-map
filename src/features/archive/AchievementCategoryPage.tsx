import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { EyeSlash, MagnifyingGlass } from '@phosphor-icons/react';
import { MaterialItemCard } from '../../components/ui/MaterialItemCard.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveAchievementCategoryBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

const PAGE_SIZE = 100;

export function AchievementCategoryPage() {
  const { categoryId = '' } = useParams<{ categoryId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeGroup = searchParams.get('group') ?? 'All';

  const { data, loading, error } = useArchiveBundle<ArchiveAchievementCategoryBundle>(
    categoryId ? `/data/v1/archive/achievements/${categoryId}.json` : null
  );

  const [search, setSearch] = useState('');
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [page, setPage] = useState(1);

  useDocumentMeta(
    data ? `${data.name} Achievements — WooWa` : 'Achievements — WooWa',
    'Complete list of Wuthering Waves achievements, hidden conditions, and Astrite rewards.'
  );

  // memo: expensive over full catalog
  const flattened = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const list: Array<{
      groupName: string;
      id: string;
      name: string;
      desc: string;
      hidden: boolean;
      level: number;
      rewards: ArchiveAchievementCategoryBundle['groups'][number]['achievements'][number]['rewards'];
    }> = [];

    for (const grp of data.groups) {
      if (activeGroup !== 'All' && grp.id !== activeGroup) continue;
      for (const ach of grp.achievements) {
        if (onlyHidden && !ach.hidden) continue;
        if (q && !ach.name.toLowerCase().includes(q) && !ach.desc.toLowerCase().includes(q)) {
          continue;
        }
        list.push({ ...ach, groupName: grp.name });
      }
    }
    return list;
  }, [data, activeGroup, onlyHidden, search]);

  const totalPages = Math.max(1, Math.ceil(flattened.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = flattened.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <ArchiveBackHeader
        title={data ? `${data.name} Achievements` : 'Achievements'}
      />

      {loading ? <p className={Type.bodyMuted}>Loading achievement catalog…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-2 sm:space-y-4">
          <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-3 sm:p-4">
            <div className="flex flex-wrap items-end gap-2 sm:gap-3">
              <div className="w-full space-y-1 sm:space-y-1.5">
                <label htmlFor="achievements-search" className={Type.label}>
                  Search
                </label>
                <div className="relative">
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    id="achievements-search"
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search achievement title or requirement…"
                    className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                aria-pressed={onlyHidden}
                onClick={() => {
                  setOnlyHidden((v) => !v);
                  setPage(1);
                }}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors',
                  onlyHidden
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                )}
              >
                <EyeSlash size={14} />
                <span>Hidden Only</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-2 sm:pt-3">
              <button
                type="button"
                onClick={() => {
                  setSearchParams({}, { replace: true });
                  setPage(1);
                }}
                className={cn(
                  'rounded border px-2.5 py-1 text-xs transition-colors',
                  activeGroup === 'All'
                    ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                )}
              >
                All Groups
              </button>
              {data.groups.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  aria-pressed={activeGroup === grp.id}
                  onClick={() => {
                    setSearchParams(
                      activeGroup === grp.id ? {} : { group: grp.id },
                      { replace: true }
                    );
                    setPage(1);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors',
                    activeGroup === grp.id
                      ? 'border-amber-500/70 bg-amber-500/20 text-amber-200'
                      : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-700'
                  )}
                >
                  {grp.iconUrl ? (
                    <img src={grp.iconUrl} alt="" width={14} height={14} draggable={false} onContextMenu={(e) => e.preventDefault()} className="pointer-events-none h-3.5 w-3.5 object-contain" />
                  ) : null}
                  <span>{grp.name}</span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    ({grp.achievements.length})
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={flattened.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="achievements"
          />

          <div className="space-y-2.5">
            {pageItems.map((ach) => (
              <article
                key={ach.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className={Type.cardTitle}>{ach.name}</h2>
                    <span className="rounded border border-zinc-800 bg-[#09090b] px-2 py-0.5 text-[11px] text-zinc-400">
                      {ach.groupName}
                    </span>
                    {ach.hidden ? (
                      <span className="rounded border border-purple-500/40 bg-purple-500/15 px-2 py-0.5 text-[11px] text-purple-200">
                        Hidden
                      </span>
                    ) : null}
                  </div>
                  <p className="break-words text-xs leading-relaxed text-zinc-300">{ach.desc}</p>
                </div>

                {ach.rewards.length > 0 ? (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {ach.rewards.map((rew) => (
                      <MaterialItemCard
                        key={rew.itemId}
                        itemId={rew.itemId}
                        name={rew.name}
                        iconUrl={rew.iconUrl}
                        rarity={rew.rarity}
                        count={rew.count}
                        size="sm"
                      />
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={flattened.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="achievements"
          />
        </div>
      ) : null}
    </div>
  );
}
