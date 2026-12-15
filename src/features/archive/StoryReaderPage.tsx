import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { db } from '../../db/schema.ts';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveStoryBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

const STORY_PAGE_SIZE = 100;

export function StoryReaderPage() {
  const { storyId } = useParams<{ storyId?: string }>();
  if (storyId) {
    return <StoryTranscriptView storyId={storyId} />;
  }
  return <StoryDirectoryView />;
}

function StoryDirectoryView() {
  const archive = useLiveQuery(() => db.archive.get('current'), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeType = searchParams.get('type') ?? 'All';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useDocumentMeta(
    'Story Quests & Dialogue Archive — WooWa',
    'Browse all Main Quests, Companion Stories, Exploration Quests, and Side Quests with complete dialogue scripts.'
  );

  // memo: expensive over full catalog
  const flatStories = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out: Array<{ id: string; name: string; groupName: string; typeName: string }> = [];
    for (const st of archive?.stories ?? []) {
      if (activeType !== 'All' && st.typeId !== activeType) continue;
      for (const grp of st.groups) {
        for (const item of grp.stories) {
          if (
            q &&
            !item.name.toLowerCase().includes(q) &&
            !grp.name.toLowerCase().includes(q)
          ) {
            continue;
          }
          out.push({ id: item.id, name: item.name, groupName: grp.name, typeName: st.typeName });
        }
      }
    }
    return out;
  }, [archive?.stories, activeType, search]);

  const totalPages = Math.max(1, Math.ceil(flatStories.length / STORY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = flatStories.slice(
    (safePage - 1) * STORY_PAGE_SIZE,
    safePage * STORY_PAGE_SIZE
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <ArchiveBackHeader title="Story Quests & Dialogue Directory" />

      <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#111114] p-3 sm:space-y-3 sm:p-4">
        <div className="w-full space-y-1 sm:space-y-1.5">
          <label htmlFor="story-directory-search" className={Type.label}>
            Search
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
            />
            <input
              id="story-directory-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search quest or chapter title…"
              className="h-9 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
          </div>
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
              activeType === 'All'
                ? 'border-zinc-400/70 bg-zinc-500/20 text-zinc-100'
                : 'border-zinc-800 bg-[#09090b] text-zinc-300'
            )}
          >
            All Categories
          </button>
          {(archive?.stories ?? []).map((st) => (
            <button
              key={st.typeId}
              type="button"
              aria-pressed={activeType === st.typeId}
              onClick={() => {
                setSearchParams(
                  activeType === st.typeId ? {} : { type: st.typeId },
                  { replace: true }
                );
                setPage(1);
              }}
              className={cn(
                'rounded border px-2.5 py-1 text-xs transition-colors',
                activeType === st.typeId
                  ? 'border-amber-500/70 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-800 bg-[#09090b] text-zinc-300'
              )}
            >
              {st.typeName} ({st.count})
            </button>
          ))}
        </div>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={flatStories.length}
        pageSize={STORY_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="quests"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pageItems.map((q) => (
          <Link
            key={q.id}
            to={`/archive/stories/${q.id}`}
            className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111114] px-4 py-4 transition-colors hover:border-zinc-600"
          >
            <div className="min-w-0 space-y-1.5">
              <h2 className={cn(Type.cardTitle, 'break-words group-hover:text-amber-200')}>
                {q.name}
              </h2>
              <div className="break-words font-mono text-[11px] text-zinc-400">
                {q.typeName} · {q.groupName}
              </div>
            </div>
            <ArrowRight size={14} className="shrink-0 text-zinc-500 group-hover:text-amber-300" />
          </Link>
        ))}
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={flatStories.length}
        pageSize={STORY_PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="quests"
      />
    </div>
  );
}

function StoryTranscriptView({ storyId }: { storyId: string }) {
  const { data, loading, error } = useArchiveBundle<ArchiveStoryBundle>(
    `/data/v1/archive/stories/${storyId}.json`
  );

  useDocumentMeta(
    data ? `${data.name} — Story Archive — WooWa` : 'Quest Transcript — WooWa',
    data?.questDesc || 'Full Wuthering Waves quest transcript and dialogue choices.'
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <ArchiveBackHeader
        title={data?.name ?? `Quest #${storyId}`}
        backTo="/archive/stories"
        backLabel="Back to Story Directory"
        badge={data?.description || undefined}
      />

      {loading ? <p className={Type.bodyMuted}>Loading quest transcript…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        <div className="space-y-8">
          {data.questDesc ? (
            <div className="rounded-lg border border-zinc-800 bg-[#111114] p-5">
              <span className={Type.label}>Quest Synopsis</span>
              <p className="mt-2 break-words text-sm leading-relaxed text-zinc-300">{data.questDesc}</p>
            </div>
          ) : null}

          <div className="space-y-6">
            {data.chapters.map((ch, cIdx) => {
              if (ch.title && (!ch.dialogues || ch.dialogues.length === 0)) {
                return (
                  <h2
                    key={cIdx}
                    className="border-b border-zinc-800 pt-4 pb-3 font-display text-lg font-medium text-amber-300"
                  >
                    {ch.title}
                  </h2>
                );
              }
              return (
                <div
                  key={cIdx}
                  className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5"
                >
                  {ch.title ? <h3 className={cn(Type.cardTitle, 'pb-1')}>{ch.title}</h3> : null}
                  {(ch.dialogues ?? []).map((dl, dIdx) => (
                    <div
                      key={`${dl.id}-${dIdx}`}
                      className="rounded border border-zinc-800/80 bg-[#09090b] px-4 py-3 text-xs"
                    >
                      <div className="font-semibold text-cyan-300">{dl.speaker}</div>
                      {dl.text ? (
                        <p className="mt-1.5 break-words leading-relaxed text-zinc-200">{dl.text}</p>
                      ) : null}
                      {dl.options && dl.options.length > 0 ? (
                        <ul className="mt-2.5 space-y-1.5 border-l-2 border-amber-500/40 pl-3 text-[11px] text-amber-200">
                          {dl.options.map((opt, oIdx) => (
                            <li key={oIdx}>→ {opt}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
