import type { ArchiveEntry } from '@/types/archive';
import { CATEGORY_MAP, getEntryCategories } from '@/utils/categories';
import { formatShortDate, getEntrySortDate } from '@/utils/dates';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RatingDisplay } from '@/components/shared/RatingDots';

interface EntryCardProps {
  entry: ArchiveEntry;
  onClick: () => void;
}

export function EntryGridCard({ entry, onClick }: EntryCardProps) {
  const meta = CATEGORY_MAP[entry.category];
  const extraCats = getEntryCategories(entry).slice(1);
  const displayDate = getEntrySortDate(entry);

  return (
    <button
      type="button"
      onClick={onClick}
      className="editorial-card editorial-card-interactive group flex h-full flex-col justify-between gap-4 rounded-xl p-5 text-left cursor-pointer"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CategoryIcon category={entry.category} withContainer size="sm" />
            <span className="truncate text-xs text-ink-secondary">
              {meta.singular}
              {extraCats.length > 0 && ` +${extraCats.length}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {entry.isDemo && <Badge variant="demo">Demo</Badge>}
            <StatusBadge status={entry.status} category={entry.category} />
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="font-serif text-[20px] font-medium leading-snug text-ink transition-colors group-hover:text-accent line-clamp-2">
            {entry.title}
          </h3>
          {(entry.platform || entry.issuer) && (
            <p className="text-xs font-medium text-ink-muted truncate">
              {entry.platform || entry.issuer}
              {entry.releaseYear ? ` · ${entry.releaseYear}` : ''}
            </p>
          )}
        </div>

        {(entry.description || entry.notes) && (
          <p className="text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
            {entry.description || entry.notes}
          </p>
        )}
      </div>

      <div className="space-y-2.5 pt-2 border-t border-border/70">
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {entry.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-ink-muted"
              >
                #{tag}
              </span>
            ))}
            {entry.tags.length > 3 && (
              <span className="px-1 text-[10px] text-ink-muted">+{entry.tags.length - 3}</span>
            )}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="font-mono">{formatShortDate(displayDate)}</span>
          {entry.rating && <RatingDisplay value={entry.rating} />}
        </div>
      </div>
    </button>
  );
}

export function EntryListRow({ entry, onClick }: EntryCardProps) {
  const meta = CATEGORY_MAP[entry.category];
  const displayDate = getEntrySortDate(entry);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted/55 cursor-pointer"
    >
      <CategoryIcon category={entry.category} withContainer size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
          {entry.isDemo && (
            <Badge variant="demo" className="hidden sm:inline-flex">
              Demo
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-muted">
          {meta.singular}
          {entry.platform || entry.issuer ? ` · ${entry.platform || entry.issuer}` : ''}
          {entry.tags.length > 0 ? ` · ${entry.tags.slice(0, 2).map((t) => `#${t}`).join(' ')}` : ''}
        </p>
      </div>
      <div className="hidden md:flex items-center gap-3 shrink-0">
        {entry.rating && <RatingDisplay value={entry.rating} />}
        <span className="w-24 text-right font-mono text-[11px] text-ink-muted">
          {formatShortDate(displayDate)}
        </span>
      </div>
      <StatusBadge status={entry.status} category={entry.category} className="shrink-0" />
    </button>
  );
}
