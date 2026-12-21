import { useMemo, useState } from 'react';
import { Film, Plus, Search } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useEntries } from '@/hooks/useArchiveData';
import type { Category, EntryStatus } from '@/types/archive';
import { MEDIA_CATEGORIES, entryHasAnyCategory, entryHasCategory } from '@/utils/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PosterArt } from '@/components/shared/PosterArt';
import { RatingDisplay } from '@/components/shared/RatingDots';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { EntryFormModal } from '@/components/shared/EntryFormModal';
import { QuickAddBar } from '@/components/shared/QuickAddBar';

type WatchStatusFilter = 'all' | EntryStatus;

export function WatchlistPage() {
  const { openEntryDetail } = useApp();
  const { entries } = useEntries();
  const [statusFilter, setStatusFilter] = useState<WatchStatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'web_series' | 'documentary' | 'animated'>('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const mediaItems = useMemo(
    () => entries.filter((e) => entryHasAnyCategory(e, MEDIA_CATEGORIES)),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mediaItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && !entryHasCategory(item, typeFilter)) return false;
      if (q) {
        const hay = [item.title, item.genre, item.platform, item.notes, ...item.tags]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mediaItems, statusFilter, typeFilter, query]);

  const statusTabs: { id: WatchStatusFilter; label: string; count: number }[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: mediaItems.length },
      { id: 'planned', label: 'Want to Watch', count: mediaItems.filter((i) => i.status === 'planned').length },
      { id: 'in_progress', label: 'Watching', count: mediaItems.filter((i) => i.status === 'in_progress').length },
      { id: 'completed', label: 'Watched', count: mediaItems.filter((i) => i.status === 'completed').length },
      { id: 'dropped', label: 'Dropped', count: mediaItems.filter((i) => i.status === 'dropped').length },
    ],
    [mediaItems]
  );

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            Watchlist
          </h1>
          <p className="text-sm text-ink-secondary">
            Movies, web series, and documentaries — complete with offline archival posters and personal reflections.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          Add film or series
        </Button>
      </header>

      {/* Instant name-only quick add / paste list */}
      <QuickAddBar
        categories={['movie', 'web_series', 'documentary', 'animated']}
        defaultCategory="movie"
        defaultStatus="completed"
        placeholder="Type a movie, series, anime, or doc (or paste a list)..."
      />

      {/* Status tabs */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-px md:border-b-0">
          {statusTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                statusFilter === t.id
                  ? 'bg-accent text-accent-fg'
                  : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`text-[11px] tabular-nums ${
                  statusFilter === t.id ? 'opacity-80' : 'text-ink-muted'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or genre..."
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Format chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All formats' },
            { id: 'movie', label: 'Movies' },
            { id: 'web_series', label: 'Web Series' },
            { id: 'documentary', label: 'Documentaries' },
            { id: 'animated', label: 'Animated' },
          ] as { id: 'all' | Extract<Category, 'movie' | 'web_series' | 'documentary' | 'animated'>; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTypeFilter(f.id)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              typeFilter === f.id
                ? 'border-border-strong bg-surface text-ink shadow-xs'
                : 'border-transparent text-ink-muted hover:text-ink hover:bg-surface-muted/60'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Poster Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No titles in this shelf"
          description="Log a movie you just finished, a series in progress, or a documentary saved for a slow weekend. Typographic posters generate automatically offline."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" />
              Add to watchlist
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openEntryDetail(item.id)}
              className="group flex flex-col text-left cursor-pointer"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-border shadow-sm transition-all duration-200 group-hover:border-border-strong group-hover:shadow-md group-hover:-translate-y-0.5">
                <PosterArt entry={item} className="h-full w-full" />
                {item.isDemo && (
                  <div className="absolute right-2 top-2">
                    <Badge variant="demo" className="bg-surface/90 backdrop-blur-xs">
                      Demo
                    </Badge>
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-1.5 px-0.5">
                <h3 className="font-serif text-[17px] font-medium leading-snug text-ink transition-colors group-hover:text-accent line-clamp-1">
                  {item.title}
                </h3>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span className="truncate">
                    {[item.genre, item.releaseYear].filter(Boolean).join(' · ') || item.platform || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <StatusBadge status={item.status} category={item.category} />
                  {item.rating && <RatingDisplay value={item.rating} />}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <EntryFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultCategory="movie"
      />
    </div>
  );
}
