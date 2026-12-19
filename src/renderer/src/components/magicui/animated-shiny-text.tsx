import React from 'react';
import { cn } from '@/lib/utils';

interface AnimatedShinyTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  shimmerWidth?: number;
}

export function AnimatedShinyText({
  children,
  className,
  shimmerWidth = 80,
  ...props
}: AnimatedShinyTextProps) {
  return (
    <span
      style={{ '--shiny-width': `${shimmerWidth}px` } as React.CSSProperties}
      className={cn(
        'bg-clip-text bg-no-repeat [background-position:0_0] [background-size:var(--shiny-width)_100%] animate-shiny-text',
        'bg-gradient-to-r from-transparent via-emerald-600/90 via-50% to-transparent dark:via-emerald-300/90',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
