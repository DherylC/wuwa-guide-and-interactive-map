import { useParams } from 'react-router';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { useDocumentMeta } from '../../hooks/useDocumentMeta.ts';
import { Type } from '../../styles/Type.ts';
import type { ArchiveAreaBundle } from '../../types/game.ts';
import { ArchiveBackHeader, useArchiveBundle } from './archiveHelpers.tsx';

export function AreaReportPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data, loading, error } = useArchiveBundle<ArchiveAreaBundle>(
    id ? `/data/v1/archive/areas/${id}.json` : null
  );

  useDocumentMeta(
    data ? `${data.title} — Exploration Areas — WooWa` : 'Exploration Areas — WooWa',
    'Regional exploration progress milestones and field reports across Solaris-3.'
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <ArchiveBackHeader
        title={data?.title ?? `Area #${id}`}
        badge={data?.countryTitle}
      />

      {loading ? <p className={Type.bodyMuted}>Loading exploration area reports…</p> : null}
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {data ? (
        data.reports.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-[#111114] p-6">
            <p className={Type.bodyMuted}>No field survey reports recorded for this area.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.reports.map((rep) => (
              <article
                key={rep.id}
                className="space-y-3 rounded-lg border border-zinc-800 bg-[#111114] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    {data.countryIconUrl ? (
                      <img
                        src={data.countryIconUrl}
                        alt=""
                        width={18}
                        height={18}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="pointer-events-none h-4.5 w-4.5 object-contain"
                      />
                    ) : null}
                    <h2 className={Type.sectionHeading}>{rep.title}</h2>
                  </div>
                  <span className="rounded border border-zinc-800 bg-[#09090b] px-2.5 py-0.5 font-mono text-xs text-amber-300">
                    {rep.unlock}% Exploration
                  </span>
                </div>

                {rep.picUrl ? (
                  <div className="overflow-hidden rounded-md border border-zinc-800 bg-[#09090b]">
                    <AssetImage
                      src={rep.picUrl}
                      alt={rep.title}
                      fallbackText={rep.title}
                      className="max-h-64 w-full object-cover"
                    />
                  </div>
                ) : null}

                <p className="whitespace-pre-line break-words text-xs leading-relaxed text-zinc-300">
                  {rep.content}
                </p>
              </article>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
