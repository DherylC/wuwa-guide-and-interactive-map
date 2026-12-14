import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
  className?: string;
}

function buildPageList(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis');
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'entries',
  className,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  const tokens = buildPageList(safePage, safeTotal);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-800 bg-[#111114] px-3.5 py-2',
        className
      )}
    >
      <span className={Type.monoSmall}>
        {start}–{end} of {totalItems.toLocaleString()} {itemLabel}
      </span>

      {safeTotal > 1 ? (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 items-center gap-1 rounded border border-zinc-800 bg-[#09090b] px-2 text-xs text-zinc-300 transition-colors hover:border-zinc-600 disabled:opacity-40 sm:h-7"
          >
            <CaretLeft size={12} />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {tokens.map((tok, idx) =>
            tok === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1 font-mono text-xs text-zinc-500">
                …
              </span>
            ) : (
              <button
                key={tok}
                type="button"
                aria-current={tok === safePage ? 'page' : undefined}
                onClick={() => onPageChange(tok)}
                className={cn(
                  'h-8 min-w-[2rem] rounded border px-2 font-mono text-xs tabular-nums transition-colors sm:h-7 sm:min-w-[1.75rem]',
                  tok === safePage
                    ? 'border-amber-500/60 bg-amber-400 font-semibold text-zinc-950'
                    : 'border-zinc-800 bg-[#09090b] text-zinc-300 hover:border-zinc-600'
                )}
              >
                {tok}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= safeTotal}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
            className="inline-flex h-8 items-center gap-1 rounded border border-zinc-800 bg-[#09090b] px-2 text-xs text-zinc-300 transition-colors hover:border-zinc-600 disabled:opacity-40 sm:h-7"
          >
            <span className="hidden sm:inline">Next</span>
            <CaretRight size={12} />
          </button>
        </div>
      ) : null}
    </nav>
  );
}
