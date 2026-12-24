import { useState } from 'react';
import { cn } from '../../lib/cn.ts';
import { sanitizeImageUrl } from '../../lib/sanitizeUrl.ts';

interface AssetImageProps {
  src?: string;
  fallbackSrc?: string;
  alt: string;
  fallbackText: string;
  width?: number;
  height?: number;
  className?: string;
  /** Explicit object-fit. Inline style wins over the base utility class. */
  fit?: 'cover' | 'contain';
}

export function AssetImage({
  src,
  fallbackSrc,
  alt,
  fallbackText,
  width = 96,
  height = 96,
  className,
  fit,
}: AssetImageProps) {
  const safeSrc = sanitizeImageUrl(src);
  const safeFallback = sanitizeImageUrl(fallbackSrc);
  const srcKey = `${safeSrc}|${safeFallback}`;
  const [failState, setFailState] = useState<{ srcKey: string; step: 0 | 1 | 2 }>({
    srcKey,
    step: 0,
  });

  const step: 0 | 1 | 2 = failState.srcKey === srcKey ? failState.step : 0;
  const activeSrc =
    step === 0
      ? safeSrc || safeFallback
      : step === 1 && safeFallback && safeFallback !== safeSrc
        ? safeFallback
        : '';

  if (!activeSrc) {
    const initials = fallbackText
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
    return (
      <div
        role="img"
        aria-label={alt}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          'asset-wrapper flex items-center justify-center bg-zinc-900 font-mono text-xs font-medium text-zinc-500 select-none',
          className
        )}
      >
        {initials || '?'}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onError={() => {
        const nextStep: 1 | 2 =
          step === 0 && safeSrc && safeFallback && safeFallback !== safeSrc ? 1 : 2;
        setFailState({ srcKey, step: nextStep });
      }}
      style={fit ? { objectFit: fit } : undefined}
      className={cn('object-cover', className)}
    />
  );
}
