import { CATEGORY_MAP } from '@/utils/categories';
import type { Category } from '@/types/archive';
import { cn } from '@/utils/cn';

interface CategoryIconProps {
  category: Category;
  className?: string;
  withContainer?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function CategoryIcon({
  category,
  className,
  withContainer = false,
  size = 'md',
}: CategoryIconProps) {
  const meta = CATEGORY_MAP[category];
  const Icon = meta.icon;

  const iconSizes = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  if (!withContainer) {
    return <Icon className={cn(iconSizes[size], meta.toneClass, className)} strokeWidth={1.75} />;
  }

  const boxSizes = {
    sm: 'h-7 w-7 rounded-md',
    md: 'h-9 w-9 rounded-lg',
    lg: 'h-11 w-11 rounded-lg',
  };

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-border/60',
        boxSizes[size],
        meta.softBgClass,
        className
      )}
    >
      <Icon className={iconSizes[size]} strokeWidth={1.7} />
    </div>
  );
}
