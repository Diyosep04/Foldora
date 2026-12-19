import React from 'react';
import { cn } from '@/lib/utils';

export interface ShimmerButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  shimmerColor?: string;
  shimmerDuration?: string;
  background?: string;
}

export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  (
    {
      shimmerColor = 'rgba(255, 255, 255, 0.45)',
      shimmerDuration = '2.8s',
      background,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        style={
          {
            '--shimmer-color': shimmerColor,
            '--speed': shimmerDuration,
            ...(background ? { '--bg': background } : {}),
          } as React.CSSProperties
        }
        className={cn(
          'group relative z-0 inline-flex h-9 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg px-4 text-[13px] font-medium text-primary-foreground shadow-sm transition-all duration-200',
          'bg-primary hover:bg-primary/92 active:scale-[0.98]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
          'disabled:pointer-events-none disabled:opacity-45',
          className
        )}
        {...props}
      >
        {!disabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [container-type:size]"
          >
            <div className="absolute inset-0 h-[100cqh] animate-shimmer-slide [aspect-ratio:1] [border-radius:0] [mask:none]">
              <div className="absolute -inset-full w-auto rotate-0 animate-spin-around [background:conic-gradient(from_calc(270deg-(90deg*0.5)),transparent_0,var(--shimmer-color)_90deg,transparent_90deg)]" />
            </div>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[1px] -z-10 rounded-[7px] bg-primary transition-colors group-hover:bg-primary/92"
        />
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      </button>
    );
  }
);
ShimmerButton.displayName = 'ShimmerButton';
