import { Star } from 'lucide-react';
import { cn } from '@/utils/cn';

interface RatingDisplayProps {
  value?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingDisplay({ value, size = 'sm', className }: RatingDisplayProps) {
  if (!value) return null;
  const starClass = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  return (
    <div
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={`Rated ${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            starClass,
            n <= value ? 'fill-ochre text-ochre' : 'text-border-strong'
          )}
          strokeWidth={1.6}
        />
      ))}
    </div>
  );
}

interface RatingInputProps {
  value?: number;
  onChange: (value: number | undefined) => void;
}

export function RatingInput({ value, onChange }: RatingInputProps) {
  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = (value ?? 0) >= n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? undefined : n)}
            className="rounded p-1 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 cursor-pointer"
            aria-label={`Rate ${n} out of 5`}
          >
            <Star
              className={cn(
                'h-4 w-4 transition-colors',
                active ? 'fill-ochre text-ochre' : 'text-ink-muted/60 hover:text-ochre'
              )}
              strokeWidth={1.6}
            />
          </button>
        );
      })}
      {value && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="ml-1 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
        >
          Clear
        </button>
      )}
    </div>
  );
}
