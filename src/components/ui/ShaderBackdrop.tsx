import { GrainGradient, MeshGradient } from '@paper-design/shaders-react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { cn } from '../../lib/cn.ts';

interface ShaderBackdropProps {
  variant: 'hero' | 'attribute';
  colors: string[];
  className?: string;
}

export function ShaderBackdrop({ variant, colors, className }: ShaderBackdropProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const speed = prefersReducedMotion ? 0 : variant === 'hero' ? 0.22 : 0.16;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden select-none',
        className
      )}
    >
      {variant === 'hero' ? (
        <GrainGradient
          colors={colors}
          colorBack="#09090b"
          shape="wave"
          softness={0.75}
          intensity={0.42}
          noise={0.35}
          speed={speed}
          className="h-full w-full opacity-45"
        />
      ) : (
        <MeshGradient
          colors={colors}
          distortion={0.45}
          swirl={0.25}
          grainMixer={0.18}
          grainOverlay={0.12}
          speed={speed}
          className="h-full w-full opacity-35"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/20 via-zinc-950/55 to-[#09090b]" />
    </div>
  );
}
