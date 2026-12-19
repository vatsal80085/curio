import type { Category, EntryStatus } from '@/types/archive';
import { getStatusBadgeClass, getStatusLabel } from '@/utils/categories';
import { cn } from '@/utils/cn';

interface StatusBadgeProps {
  status: EntryStatus;
  category?: Category;
  className?: string;
}

export function StatusBadge({ status, category, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap',
        getStatusBadgeClass(status),
        className
      )}
    >
      {getStatusLabel(status, category)}
    </span>
  );
}
