import { useEffect, useId, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
import { AssetImage } from '../../components/ui/AssetImage.tsx';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import type { SonataSet } from '../../types/game.ts';

export interface LocationPickerOption {
  value: string;
  name: string;
  region?: string;
  sonataIds: readonly string[];
}

interface TacetLocationPickerProps {
  label: string;
  value: string;
  options: readonly LocationPickerOption[];
  sonataMap: Map<string, SonataSet>;
  onChange: (value: string) => void;
  className?: string;
}

function SonataIconCluster({
  sonataIds,
  sonataMap,
}: {
  sonataIds: readonly string[];
  sonataMap: Map<string, SonataSet>;
}) {
  const maxVisible = sonataIds.length > 5 ? 4 : 5;
  const visibleIds = sonataIds.slice(0, maxVisible);
  const extraCount = sonataIds.length - visibleIds.length;

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {visibleIds.map((id) => {
        const sonata = sonataMap.get(id);
        return sonata?.iconUrl ? (
          <AssetImage
            key={id}
            src={sonata.iconUrl}
            alt={sonata.name}
            fallbackText={sonata.name}
            className="h-5 w-5 shrink-0 object-contain"
          />
        ) : (
          <span
            key={id}
            title={sonata?.name ?? id}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-medium text-zinc-400"
          >
            {(sonata?.name ?? id).slice(0, 1).toUpperCase()}
          </span>
        );
      })}
      {extraCount > 0 ? (
        <span className="text-[11px] font-medium text-zinc-400 tabular-nums">
          +{extraCount}
        </span>
      ) : null}
    </div>
  );
}

export function TacetLocationPicker({
  label,
  value,
  options,
  sonataMap,
  onChange,
  className,
}: TacetLocationPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const listboxId = useId();

  const selected =
    options.find((opt) => opt.value === value) ?? options[0] ?? null;

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative space-y-1.5', className)}>
      <label htmlFor={buttonId} className={Type.label}>
        {label}
      </label>

      <button
        id={buttonId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 rounded-md border border-zinc-800 bg-[#111114] px-4 py-3 text-left transition-colors hover:border-zinc-700 focus:border-amber-400/60 focus:outline-hidden"
      >
        {selected ? (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <SonataIconCluster
              sonataIds={selected.sonataIds}
              sonataMap={sonataMap}
            />
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-100">
              {selected.name}
            </span>
            {selected.region ? (
              <span className="hidden shrink-0 text-xs text-zinc-400 sm:inline">
                {selected.region}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-sm text-zinc-400">No options available</span>
        )}
        <CaretDown
          size={15}
          className={cn(
            'shrink-0 text-zinc-400 transition-transform duration-150',
            open ? 'rotate-180' : undefined
          )}
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={buttonId}
          className="absolute z-40 mt-1 max-h-80 w-full divide-y divide-zinc-800/70 overflow-y-auto overscroll-contain rounded-md border border-zinc-700 bg-[#111114] shadow-xl"
        >
          {options.map((opt) => {
            const isSelected = opt.value === selected?.value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors',
                    isSelected
                      ? 'bg-amber-400/10 text-amber-200'
                      : 'text-zinc-200 hover:bg-zinc-800/70'
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <SonataIconCluster
                      sonataIds={opt.sonataIds}
                      sonataMap={sonataMap}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {opt.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {opt.region ? (
                      <span className="text-xs text-zinc-400">{opt.region}</span>
                    ) : null}
                    {isSelected ? (
                      <Check size={14} weight="bold" className="text-amber-400" />
                    ) : null}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
