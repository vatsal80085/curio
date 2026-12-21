import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookText, CornerDownLeft, Search, X } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useEntries, useJournalEntries } from '@/hooks/useArchiveData';
import type { Category } from '@/types/archive';
import { CATEGORIES, CATEGORY_MAP, entryHasCategory } from '@/utils/categories';
import { formatShortDate } from '@/utils/dates';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';

type SearchResult =
  | { kind: 'entry'; id: string; title: string; subtitle: string; category: Category; status: 'planned' | 'in_progress' | 'completed' | 'dropped'; snippet?: string }
  | { kind: 'journal'; id: string; date: string; title: string; subtitle: string; snippet?: string };

export function GlobalSearchModal() {
  const { searchOpen, closeSearch, openEntryDetail } = useApp();
  const { entries } = useEntries();
  const { journal } = useJournalEntries();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [filterCat, setFilterCat] = useState<Category | 'all' | 'journal'>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setFilterCat('all');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [searchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    if (filterCat !== 'journal') {
      for (const e of entries) {
        if (filterCat !== 'all' && !entryHasCategory(e, filterCat)) continue;
        const haystack = [
          e.title,
          e.description,
          e.notes,
          e.platform,
          e.issuer,
          e.genre,
          ...(e.tags || []),
          ...(e.skills || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!q || haystack.includes(q)) {
          out.push({
            kind: 'entry',
            id: e.id,
            title: e.title,
            category: e.category,
            status: e.status,
            subtitle: [CATEGORY_MAP[e.category].singular, e.platform || e.issuer]
              .filter(Boolean)
              .join(' · '),
            snippet: q ? e.notes || e.description : undefined,
          });
        }
      }
    }

    if (filterCat === 'all' || filterCat === 'journal') {
      for (const j of journal) {
        const haystack = [
          j.title,
          j.didToday,
          j.explored,
          j.learned,
          j.tomorrow,
          j.thoughts,
          j.mood,
          ...(j.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!q || haystack.includes(q)) {
          out.push({
            kind: 'journal',
            id: j.id,
            date: j.date,
            title: j.title || `Journal · ${formatShortDate(j.date)}`,
            subtitle: `Journal · ${formatShortDate(j.date)}`,
            snippet: j.didToday || j.learned || j.thoughts || j.explored,
          });
        }
      }
    }

    return out.slice(0, 30);
  }, [entries, journal, query, filterCat]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filterCat]);

  const handleSelect = (item: SearchResult) => {
    closeSearch();
    if (item.kind === 'entry') {
      openEntryDetail(item.id);
    } else {
      navigate(`/journal?date=${item.date}`);
    }
  };

  return (
    <Dialog open={searchOpen} onOpenChange={(o) => !o && closeSearch()}>
      <DialogContent hideClose className="max-w-2xl p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">Search your archive</DialogTitle>

        {/* Search input bar */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                handleSelect(results[activeIndex]);
              }
            }}
            placeholder="Search titles, notes, tags, platforms, journal..."
            className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline">
            ESC
          </kbd>
        </div>

        {/* Category filter bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-surface-muted/35 px-4 py-2">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filterCat === 'all'
                ? 'bg-accent text-accent-fg'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilterCat('journal')}
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filterCat === 'journal'
                ? 'bg-accent text-accent-fg'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            Journal
          </button>
          {CATEGORIES.slice(0, 7).map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setFilterCat(cat.value)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                filterCat === cat.value
                  ? 'bg-accent text-accent-fg'
                  : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-6 w-6 text-ink-muted/60 mb-2.5" strokeWidth={1.5} />
              <p className="font-serif text-base text-ink">No matching records</p>
              <p className="mt-1 text-xs text-ink-muted">
                {query
                  ? `Nothing in your archive matched "${query}".`
                  : 'Start typing to search your library and journal.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        active ? 'bg-surface-muted' : 'hover:bg-surface-muted/60'
                      }`}
                    >
                      {item.kind === 'entry' ? (
                        <CategoryIcon category={item.category} withContainer size="sm" />
                      ) : (
                        <div className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-warm-soft text-warm">
                          <BookText className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                        <p className="truncate text-xs text-ink-muted">
                          {item.subtitle}
                          {item.snippet ? ` — ${item.snippet}` : ''}
                        </p>
                      </div>
                      {item.kind === 'entry' && (
                        <StatusBadge
                          status={item.status}
                          category={item.category}
                          className="hidden sm:inline-flex"
                        />
                      )}
                      {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-ink-muted" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-border bg-surface-muted/35 px-4 py-2 text-[11px] text-ink-muted">
          <span>
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </span>
          <span className="hidden items-center gap-3 sm:inline-flex">
            <span>↑↓ navigate</span>
            <span>↵ open</span>
            <span>esc close</span>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
