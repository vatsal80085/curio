import { useMemo, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import type { ArchiveEntry } from '@/types/archive';
import { CATEGORY_MAP } from '@/utils/categories';
import { formatShortDate, getEntrySortDate } from '@/utils/dates';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RatingDisplay } from '@/components/shared/RatingDots';

interface RandomDiscoveryCardProps {
  entries: ArchiveEntry[];
  onOpen: (id: string) => void;
}

export function RandomDiscoveryCard({ entries, onOpen }: RandomDiscoveryCardProps) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 10000));

  const picked = useMemo(() => {
    if (entries.length === 0) return null;
    const idx = seed % entries.length;
    return entries[idx];
  }, [entries, seed]);

  if (!picked) return null;

  const meta = CATEGORY_MAP[picked.category];

  const handleShuffle = () => {
    if (entries.length <= 1) return;
    setSeed((prev) => prev + 1 + Math.floor(Math.random() * (entries.length - 1)));
  };

  return (
    <section className="rounded-xl border border-border bg-surface-muted/55 p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-border/80">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
          <Compass className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
          Random Discovery
        </div>
        {entries.length > 1 && (
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink cursor-pointer"
            title="Show another archived item"
          >
            <RefreshCw className="h-3 w-3" />
            Another
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpen(picked.id)}
        className="group mt-4 block w-full text-left cursor-pointer"
      >
        <div className="flex items-center gap-2 mb-2.5">
          <CategoryIcon category={picked.category} withContainer size="sm" />
          <span className="text-xs text-ink-secondary">{meta.singular}</span>
          {picked.isDemo && <Badge variant="demo">Demo</Badge>}
        </div>

        <h3 className="font-serif text-[22px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
          {picked.title}
        </h3>

        {(picked.notes || picked.description) && (
          <p className="mt-2 font-serif italic text-[15px] leading-relaxed text-ink-secondary line-clamp-3">
            &ldquo;{picked.notes || picked.description}&rdquo;
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink-muted">
          <StatusBadge status={picked.status} category={picked.category} />
          {picked.rating && <RatingDisplay value={picked.rating} />}
          <span className="font-mono text-[11px]">
            {formatShortDate(getEntrySortDate(picked))}
          </span>
        </div>
      </button>
    </section>
  );
}
