import { useEffect, useId, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  iconUrl?: string;
}

interface CustomSelectProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  dropdownPosition?: 'down' | 'up';
  className?: string;
}

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  dropdownPosition = 'down',
  className,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const listboxId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={buttonId} className={Type.label}>
          {label}
        </label>
      ) : null}
      <button
        id={buttonId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-zinc-800 bg-[#111114] px-3 py-1.5 text-left text-sm text-zinc-100 transition-colors',
          'hover:border-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.iconUrl ? (
            <img
              src={selected.iconUrl}
              alt=""
              width={16}
              height={16}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="pointer-events-none h-4 w-4 shrink-0 object-contain"
            />
          ) : null}
          <span className={cn('min-w-0 break-words', !selected && 'text-zinc-500')}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <CaretDown
          size={14}
          className={cn('shrink-0 text-zinc-400 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          className={cn(
            'absolute left-0 z-[560] max-h-60 w-full overflow-y-auto rounded-md border border-zinc-800 bg-[#141418] py-1 shadow-xl',
            dropdownPosition === 'up' ? 'bottom-full mb-1' : 'top-full mt-1'
          )}
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 text-xs text-zinc-500">No options</li>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-sm transition-colors',
                    isSelected
                      ? 'bg-amber-500/10 text-amber-300'
                      : 'text-zinc-200 hover:bg-zinc-800/70'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {opt.iconUrl ? (
                    <img
                      src={opt.iconUrl}
                      alt=""
                      width={16}
                      height={16}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="pointer-events-none h-4 w-4 shrink-0 object-contain"
                    />
                  ) : null}
                  <span className="min-w-0 break-words">{opt.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {opt.hint ? (
                      <span className="font-mono text-xs text-zinc-500">{opt.hint}</span>
                    ) : null}
                    {isSelected ? <Check size={14} className="text-amber-400" /> : null}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
