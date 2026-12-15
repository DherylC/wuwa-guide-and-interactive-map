import { Heart } from '@phosphor-icons/react';
import { resolveStatIcon, useIconCatalog } from '../../hooks/useIconCatalog.ts';
import { cn } from '../../lib/cn.ts';

export interface StatRowItem {
  statName: string;
  value: string;
  iconUrl?: string;
}

interface StatRowsGridProps {
  rows: StatRowItem[];
  className?: string;
}

function isHpStat(statName: string): boolean {
  const lower = statName.trim().toLowerCase();
  return lower === 'hp' || lower === 'hp%';
}

export function StatRowsGrid({ rows, className }: StatRowsGridProps) {
  const catalog = useIconCatalog();

  return (
    <div className={cn('grid grid-cols-1 gap-1.5 sm:grid-cols-2', className)}>
      {rows.map((row) => {
        const useHeart = isHpStat(row.statName);
        const iconUrl = useHeart ? undefined : row.iconUrl || resolveStatIcon(catalog, row.statName);

        return (
          <div
            key={row.statName}
            className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-900/75 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-zinc-100">
              {useHeart ? (
                <Heart size={16} weight="bold" className="shrink-0 text-zinc-200" />
              ) : iconUrl ? (
                <img
                  src={iconUrl}
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-none h-4 w-4 shrink-0 object-contain"
                />
              ) : null}
              <span className="break-words">{row.statName}</span>
            </span>

            <span className="shrink-0 font-mono text-sm font-semibold text-zinc-50 tabular-nums">
              {row.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}
