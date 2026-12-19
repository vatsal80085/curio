import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium leading-4 transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-surface-muted text-ink-secondary border border-border',
        olive: 'bg-accent-soft text-accent border border-accent/20',
        ochre: 'bg-ochre-soft text-ochre border border-ochre/20',
        slate: 'bg-slate-soft text-slate border border-slate/20',
        warm: 'bg-warm-soft text-warm border border-warm/20',
        danger: 'bg-danger-soft text-danger border border-danger/20',
        demo: 'bg-ochre-soft/75 text-ochre border border-dashed border-ochre/40 tracking-wide uppercase text-[10px]',
        outline: 'border border-border text-ink-secondary bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
