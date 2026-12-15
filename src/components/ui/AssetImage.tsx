import { useState } from 'react';
import { cn } from '../../lib/cn.ts';

interface AssetImageProps {
  src?: string;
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
  alt,
  fallbackText,
  width = 96,
  height = 96,
  className,
  fit,
}: AssetImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;

  if (failed) {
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
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onError={() => setFailedSrc(src ?? null)}
      style={fit ? { objectFit: fit } : undefined}
      className={cn('object-cover', className)}
    />
  );
}
