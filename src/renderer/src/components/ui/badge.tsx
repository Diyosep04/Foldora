import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 transition-colors tabular-nums',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-border/60 bg-secondary text-secondary-foreground',
        outline: 'border-border text-foreground bg-transparent',
        muted: 'border-transparent bg-muted text-muted-foreground',
        success:
          'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        warning:
          'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-amber-300',
        destructive:
          'border-rose-500/25 bg-rose-500/12 text-rose-700 dark:text-rose-300',
        accent:
          'border-primary/20 bg-primary/10 text-primary dark:text-indigo-300',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
