import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, Clock, Plus } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useEntries, useJournalEntries } from '@/hooks/useArchiveData';
import type { Category, EntryStatus } from '@/types/archive';
import { CATEGORY_MAP } from '@/utils/categories';
import { formatMonthYear, formatShortDate, getEntrySortDate } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';

type TimelineFilter =
  | 'all'
  | 'journal'
  | 'certification'
  | 'course'
  | 'media'
  | 'reading'
  | 'technical_exploration'
  | 'personal_activity';

interface TimelineItem {
  id: string;
  kind: 'entry' | 'journal';
  date: string;
  title: string;
  subtitle: string;
  note?: string;
  category?: Category;
  status?: EntryStatus;
  isDemo?: boolean;
}

export function TimelinePage() {
  const { openEntryDetail, openQuickCapture } = useApp();
  const { entries } = useEntries();
  const { journal } = useJournalEntries();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<TimelineFilter>('all');

  const items = useMemo<TimelineItem[]>(() => {
    const out: TimelineItem[] = [];

    for (const e of entries) {
      if (filter === 'journal') continue;
      if (
        filter === 'media' &&
        e.category !== 'movie' &&
        e.category !== 'web_series' &&
        e.category !== 'documentary' &&
        e.category !== 'animated'
      ) {
        continue;
      }
      if (filter === 'reading' && e.category !== 'book' && e.category !== 'article') continue;
      if (
        (filter === 'certification' ||
          filter === 'course' ||
          filter === 'technical_exploration' ||
          filter === 'personal_activity') &&
        e.category !== filter
      ) {
        continue;
      }

      out.push({
        id: e.id,
        kind: 'entry',
        date: getEntrySortDate(e),
        title: e.title,
        subtitle: [CATEGORY_MAP[e.category].singular, e.issuer || e.platform]
          .filter(Boolean)
          .join(' · '),
        note: e.notes || e.description,
        category: e.category,
        status: e.status,
        isDemo: e.isDemo,
      });
    }

    if (filter === 'all' || filter === 'journal') {
      for (const j of journal) {
        out.push({
          id: j.id,
          kind: 'journal',
          date: j.date,
          title: j.title || `Journal note · ${formatShortDate(j.date)}`,
          subtitle: j.mood ? `Journal · ${j.mood}` : 'Journal',
          note: j.didToday || j.learned || j.explored || j.thoughts,
          isDemo: j.isDemo,
        });
      }
    }

    out.sort((a, b) => b.date.localeCompare(a.date));
    return out;
  }, [entries, journal, filter]);

  const grouped = useMemo(() => {
    const yearMap = new Map<string, Map<string, TimelineItem[]>>();
    for (const item of items) {
      const year = item.date.slice(0, 4) || 'Undated';
      const monthKey = item.date.slice(0, 7) || 'undated';
      if (!yearMap.has(year)) yearMap.set(year, new Map());
      const monthMap = yearMap.get(year)!;
      if (!monthMap.has(monthKey)) monthMap.set(monthKey, []);
      monthMap.get(monthKey)!.push(item);
    }
    return Array.from(yearMap.entries()).map(([year, months]) => ({
      year,
      months: Array.from(months.entries()),
    }));
  }, [items]);

  const filters: { id: TimelineFilter; label: string }[] = [
    { id: 'all', label: 'Everything' },
    { id: 'certification', label: 'Certifications' },
    { id: 'course', label: 'Courses' },
    { id: 'media', label: 'Movies & Series' },
    { id: 'journal', label: 'Journal' },
    { id: 'reading', label: 'Books & Articles' },
    { id: 'technical_exploration', label: 'Explorations' },
    { id: 'personal_activity', label: 'Activities' },
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            Timeline
          </h1>
          <p className="text-sm text-ink-secondary">
            A single chronological thread weaving together everything you have learned, watched, and written.
          </p>
        </div>
        <Button variant="outline" onClick={() => openQuickCapture()}>
          <Plus className="h-4 w-4" />
          Add moment
        </Button>
      </header>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              filter === f.id
                ? 'bg-accent text-accent-fg'
                : 'bg-surface-muted/70 text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grouped timeline */}
      {grouped.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No moments along this timeline"
          description="As you archive courses, films, certifications, and journal entries, they appear here in chronological order."
          action={
            <Button onClick={() => openQuickCapture()}>
              <Plus className="h-4 w-4" />
              Capture something
            </Button>
          }
        />
      ) : (
        <div className="space-y-10">
          {grouped.map(({ year, months }) => (
            <section key={year} className="space-y-6">
              <div className="flex items-center gap-4">
                <h2 className="font-serif text-3xl font-normal text-ink">{year}</h2>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-7">
                {months.map(([monthKey, list]) => (
                  <div key={monthKey} className="space-y-3">
                    <h3 className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                      {monthKey === 'undated' ? 'Undated' : formatMonthYear(`${monthKey}-01`)}
                    </h3>

                    <div className="relative pl-6 border-l border-border-strong/60 space-y-3">
                      {list.map((item) => (
                        <button
                          key={`${item.kind}-${item.id}`}
                          type="button"
                          onClick={() =>
                            item.kind === 'entry'
                              ? openEntryDetail(item.id)
                              : navigate(`/journal?date=${item.date}`)
                          }
                          className="editorial-card editorial-card-interactive relative flex w-full flex-col gap-2 rounded-xl p-4 text-left cursor-pointer"
                        >
                          <span
                            className={`absolute -left-[29px] top-5 h-2.5 w-2.5 rounded-full border-2 border-bg ${
                              item.kind === 'journal' ? 'bg-warm' : 'bg-accent'
                            }`}
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs text-ink-muted">
                              {item.kind === 'entry' && item.category ? (
                                <CategoryIcon category={item.category} size="sm" />
                              ) : (
                                <BookMarked className="h-3.5 w-3.5 text-warm" strokeWidth={1.7} />
                              )}
                              <span className="font-mono text-[11px]">
                                {formatShortDate(item.date)}
                              </span>
                              <span>·</span>
                              <span className="text-ink-secondary">{item.subtitle}</span>
                              {item.isDemo && <Badge variant="demo">Demo</Badge>}
                            </div>
                            {item.kind === 'entry' && item.status && (
                              <StatusBadge status={item.status} category={item.category} />
                            )}
                          </div>

                          <h4 className="font-serif text-[20px] font-medium leading-snug text-ink">
                            {item.title}
                          </h4>

                          {item.note && (
                            <p className="text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
                              {item.note}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
