import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong/70 bg-surface/60 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg bg-surface-muted text-ink-muted border border-border">
        <Icon className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h3 className="font-serif text-lg font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
