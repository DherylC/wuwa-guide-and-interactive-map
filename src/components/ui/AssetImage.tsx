import { useState } from 'react';
import { cn } from '../../lib/cn.ts';

interface AssetImageProps {
  src?: string;
  alt: string;
  fallbackText: string;
  width?: number;
  height?: number;
  className?: string;
}

export function AssetImage({
  src,
  alt,
  fallbackText,
  width = 96,
  height = 96,
  className,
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
        className={cn(
          'flex items-center justify-center bg-zinc-900 font-mono text-xs font-medium text-zinc-500 select-none',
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
      onError={() => setFailedSrc(src ?? null)}
      className={cn('object-cover', className)}
    />
  );
}
