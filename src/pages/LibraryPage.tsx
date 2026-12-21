import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, Library, List, Plus, Search, X } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useEntries } from '@/hooks/useArchiveData';
import type { Category, EntryStatus } from '@/types/archive';
import { CATEGORIES, STATUS_OPTIONS, entryHasCategory } from '@/utils/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/shared/EmptyState';
import { EntryGridCard, EntryListRow } from '@/components/library/EntryCard';
import { QuickAddBar } from '@/components/shared/QuickAddBar';

type SortOption = 'newest' | 'oldest' | 'alpha' | 'completed';

export function LibraryPage() {
  const { openQuickCapture, openEntryDetail } = useApp();
  const { entries, isLoading } = useEntries();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatus = (searchParams.get('status') as EntryStatus | 'all') || 'all';
  const initialCat = (searchParams.get('category') as Category | 'all') || 'all';

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>(initialCat);
  const [statusFilter, setStatusFilter] = useState<EntryStatus | 'all'>(initialStatus);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    const paramStatus = searchParams.get('status') as EntryStatus | null;
    const paramCat = searchParams.get('category') as Category | null;
    if (paramStatus) setStatusFilter(paramStatus);
    if (paramCat) setCategoryFilter(paramCat);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (categoryFilter !== 'all' && !entryHasCategory(e, categoryFilter)) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (q) {
        const text = [
          e.title,
          e.description,
          e.notes,
          e.platform,
          e.issuer,
          ...e.tags,
          ...(e.skills || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.createdAt.localeCompare(b.createdAt);
        case 'alpha':
          return a.title.localeCompare(b.title);
        case 'completed': {
          const da = a.completionDate || '';
          const db = b.completionDate || '';
          if (da && db) return db.localeCompare(da);
          if (da) return -1;
          if (db) return 1;
          return b.createdAt.localeCompare(a.createdAt);
        }
        case 'newest':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return sorted;
  }, [entries, query, categoryFilter, statusFilter, sortBy]);

  const hasActiveFilters = query.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setSearchParams({});
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            My Library
          </h1>
          <p className="text-sm text-ink-secondary">
            {isLoading
              ? 'Loading archive...'
              : `${entries.length} ${entries.length === 1 ? 'record' : 'records'} stored privately on this device.`}
          </p>
        </div>
        <Button onClick={() => openQuickCapture(categoryFilter !== 'all' ? { category: categoryFilter } : {})}>
          <Plus className="h-4 w-4" />
          Add entry
        </Button>
      </header>

      {/* Instant name-only quick add / paste list */}
      <QuickAddBar
        categories={CATEGORIES.map((c) => c.value)}
        defaultCategory={categoryFilter !== 'all' ? categoryFilter : 'movie'}
        defaultStatus="completed"
        placeholder="Type a title and press Enter — or paste multiple lines..."
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, platform, tag, or note..."
            className="pl-9 pr-8"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[155px]">
            <Select
              value={categoryFilter}
              onValueChange={(v) => setCategoryFilter(v as Category | 'all')}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[138px]">
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as EntryStatus | 'all')}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[152px]">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Recently added</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="alpha">Alphabetical</SelectItem>
                <SelectItem value="completed">Completion date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* View toggle */}
          <div className="inline-flex h-9 items-center rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-surface-muted text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
              aria-label="Grid view"
              title="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-surface-muted text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
              aria-label="List view"
              title="List view"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-xs">
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Results count */}
      {hasActiveFilters && (
        <p className="text-xs text-ink-muted">
          Showing {filtered.length} of {entries.length} records
        </p>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Library}
          title={hasActiveFilters ? 'No entries match these filters' : 'Your library is empty'}
          description={
            hasActiveFilters
              ? 'Try widening your category, status, or search filter.'
              : 'Capture courses, certifications, books, movies, technical explorations, or personal moments.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => openQuickCapture()}>
                <Plus className="h-4 w-4" />
                Capture your first entry
              </Button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((entry) => (
            <EntryGridCard
              key={entry.id}
              entry={entry}
              onClick={() => openEntryDetail(entry.id)}
            />
          ))}
        </div>
      ) : (
        <div className="editorial-card overflow-hidden rounded-xl divide-y divide-border">
          {filtered.map((entry) => (
            <EntryListRow
              key={entry.id}
              entry={entry}
              onClick={() => openEntryDetail(entry.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
