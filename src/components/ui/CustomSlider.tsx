import { useCallback, useRef } from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

interface CustomSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Optional discrete stop values (e.g. [1, 10, 20, ..., 90]) */
  stops?: number[];
  /** Optional quick-jump ticks rendered under a continuous slider */
  quickStops?: number[];
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  className?: string;
}

export function CustomSlider({
  label,
  value,
  min,
  max,
  step = 1,
  stops,
  quickStops,
  formatValue,
  onChange,
  className,
}: CustomSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const clampAndStep = useCallback(
    (raw: number) => {
      if (stops && stops.length > 0) {
        let best = stops[0];
        let bestDist = Math.abs(raw - best);
        for (const s of stops) {
          const dist = Math.abs(raw - s);
          if (dist < bestDist) {
            best = s;
            bestDist = dist;
          }
        }
        return best;
      }
      const stepped = Math.round((raw - min) / step) * step + min;
      return Math.min(max, Math.max(min, stepped));
    },
    [min, max, step, stops]
  );

  const stepByDelta = useCallback(
    (dir: -1 | 1) => {
      if (stops && stops.length > 0) {
        const idx = stops.indexOf(value);
        const curIdx = idx >= 0 ? idx : 0;
        const nextIdx = Math.min(stops.length - 1, Math.max(0, curIdx + dir));
        onChange(stops[nextIdx]);
      } else {
        onChange(clampAndStep(value + dir * step));
      }
    },
    [stops, value, step, clampAndStep, onChange]
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      if (stops && stops.length > 1) {
        const idx = Math.round(ratio * (stops.length - 1));
        onChange(stops[idx]);
      } else {
        onChange(clampAndStep(min + ratio * (max - min)));
      }
    },
    [clampAndStep, min, max, stops, onChange]
  );

  const pct = (() => {
    if (stops && stops.length > 1) {
      const idx = stops.indexOf(value);
      return idx >= 0 ? (idx / (stops.length - 1)) * 100 : 0;
    }
    return max > min ? ((value - min) / (max - min)) * 100 : 0;
  })();

  const effectiveMin = stops && stops.length > 0 ? stops[0] : min;
  const effectiveMax = stops && stops.length > 0 ? stops[stops.length - 1] : max;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className={Type.label}>{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            disabled={value <= effectiveMin}
            onClick={() => stepByDelta(-1)}
            className="flex h-8 w-8 items-center justify-center rounded border border-zinc-800 bg-[#111114] text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-40 sm:h-6 sm:w-6"
          >
            <Minus size={12} />
          </button>
          <span className={cn(Type.monoStat, 'min-w-[3.5rem] text-center text-amber-300')}>
            {formatValue ? formatValue(value) : String(value)}
          </span>
          <button
            type="button"
            aria-label={`Increase ${label}`}
            disabled={value >= effectiveMax}
            onClick={() => stepByDelta(1)}
            className="flex h-8 w-8 items-center justify-center rounded border border-zinc-800 bg-[#111114] text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-40 sm:h-6 sm:w-6"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={effectiveMin}
        aria-valuemax={effectiveMax}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) || e.buttons === 1) {
            updateFromClientX(e.clientX);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            stepByDelta(1);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            stepByDelta(-1);
          } else if (e.key === 'Home') {
            e.preventDefault();
            onChange(effectiveMin);
          } else if (e.key === 'End') {
            e.preventDefault();
            onChange(effectiveMax);
          }
        }}
        className="relative flex h-8 cursor-pointer touch-none select-none items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-6"
      >
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
        </div>
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-950 bg-amber-300"
          style={{ left: `${pct}%` }}
        />
      </div>

      {(() => {
        const displayStops = stops && stops.length > 0 ? stops : quickStops;
        if (!displayStops || displayStops.length === 0) return null;
        return (
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-zinc-500">
            {displayStops.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange(s)}
                className={cn(
                  'rounded px-1 py-0.5 transition-colors hover:bg-zinc-800 hover:text-zinc-200',
                  s === value && 'bg-amber-500/15 font-semibold text-amber-300'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
