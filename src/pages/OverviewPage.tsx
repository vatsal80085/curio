import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  Calendar,
  Film,
  GraduationCap,
  Info,
  Library,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { useArchiveStats } from '@/hooks/useArchiveData';
import { clearDemoData } from '@/db/database';
import { CATEGORY_MAP } from '@/utils/categories';
import { formatLongDate, formatRelativeDay, formatShortDate, getEntrySortDate, getGreeting } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { RandomDiscoveryCard } from '@/components/dashboard/RandomDiscoveryCard';

export function OverviewPage() {
  const {
    openQuickCapture,
    openEntryDetail,
    displayName,
    demoBannerDismissed,
    dismissDemoBanner,
  } = useApp();
  const { stats, entries, journal, isLoading } = useArchiveStats();
  const [clearDemoOpen, setClearDemoOpen] = useState(false);

  const greeting = getGreeting();
  const todayLabel = formatLongDate();

  const recentlyAdded = useMemo(() => entries.slice(0, 5), [entries]);

  const continueExploring = useMemo(
    () =>
      entries
        .filter(
          (e) =>
            e.status === 'in_progress' &&
            (e.category === 'course' ||
              e.category === 'certification' ||
              e.category === 'technical_exploration' ||
              e.category === 'book' ||
              e.category === 'web_series')
        )
        .slice(0, 4),
    [entries]
  );

  const upcomingPlanned = useMemo(
    () => entries.filter((e) => e.status === 'planned').slice(0, 4),
    [entries]
  );

  const recentJournal = useMemo(() => journal.slice(0, 3), [journal]);

  const handleClearDemo = async () => {
    try {
      const res = await clearDemoData();
      const total = res.entriesRemoved + res.journalRemoved + res.collectionsRemoved;
      toast.success(`Cleared ${total} demo records.`);
    } catch {
      toast.error('Could not clear demo records.');
    }
  };

  const statItems = [
    {
      label: 'Total archived',
      value: stats.totalArchived,
      icon: Library,
      to: '/library',
    },
    {
      label: 'Certifications',
      value: stats.certificationsCompleted,
      icon: Award,
      to: '/learning?tab=certifications',
    },
    {
      label: 'Courses completed',
      value: stats.coursesCompleted,
      icon: GraduationCap,
      to: '/learning?tab=courses',
    },
    {
      label: 'Watched',
      value: stats.moviesAndSeriesWatched,
      icon: Film,
      to: '/watchlist',
    },
  ];

  return (
    <div className="space-y-9">
      {/* Welcome Hero */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-7">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-[0.06em] text-ink-muted">
            {greeting}
            {displayName ? `, ${displayName}` : ''} · {todayLabel}
          </p>
          <h1 className="font-serif text-[34px] sm:text-[42px] font-normal leading-[1.1] tracking-tight text-ink">
            A little progress, every day.
          </h1>
          <p className="text-[15px] leading-relaxed text-ink-secondary">
            Your personal record of things learned, watched and explored.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button onClick={() => openQuickCapture()} className="h-10 px-4">
            <Plus className="h-4 w-4" />
            Capture something
          </Button>
        </div>
      </header>

      {/* Quiet demo notice */}
      {stats.hasDemoData && !demoBannerDismissed && (
        <div className="flex flex-col gap-3 rounded-xl border border-dashed border-ochre/40 bg-ochre-soft/40 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-ink-secondary">
            <Info className="h-4 w-4 mt-0.5 shrink-0 text-ochre" />
            <p className="leading-snug text-[13px]">
              Curio starts with clearly labeled <span className="font-medium text-ink">demo records</span>{' '}
              ({stats.demoEntriesCount} archive items, {stats.demoJournalCount} journal notes) so you
              can explore the layout. No real credentials are invented.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs bg-surface"
              onClick={() => setClearDemoOpen(true)}
            >
              <Trash2 className="h-3 w-3" />
              Clear demo data
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              className="h-7 w-7"
              onClick={dismissDemoBanner}
              aria-label="Dismiss demo banner"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Understated Statistics */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4" aria-label="Archive summary">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="editorial-card editorial-card-interactive group rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">{item.label}</span>
                <Icon
                  className="h-4 w-4 text-ink-muted transition-colors group-hover:text-accent"
                  strokeWidth={1.6}
                />
              </div>
              <p className="font-serif text-[36px] font-normal leading-none tracking-tight text-ink tabular-nums">
                {isLoading ? '—' : item.value}
              </p>
            </Link>
          );
        })}
      </section>

      {/* Main Content Empty State */}
      {!isLoading && entries.length === 0 && journal.length === 0 ? (
        <EmptyState
          icon={Library}
          title="Your archive is a blank folio"
          description="Capture a movie you watched, a course you finished, a book on your desk, or a small thought from today. It only takes a few seconds."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button onClick={() => openQuickCapture()}>
                <Plus className="h-4 w-4" />
                Add your first entry
              </Button>
              <Button variant="outline" asChild>
                <Link to="/journal">Write a journal note</Link>
              </Button>
            </div>
          }
        />
      ) : (
        /* Editorial Two-Column Dashboard */
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Primary Column */}
          <div className="space-y-8 lg:col-span-7 xl:col-span-8">
            {/* Recently Added */}
            <section className="space-y-3.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl font-normal text-ink">Recently Added</h2>
                <Link
                  to="/library"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
                >
                  View library
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentlyAdded.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-ink-muted">
                  No archived items yet.
                </div>
              ) : (
                <div className="editorial-card overflow-hidden rounded-xl divide-y divide-border">
                  {recentlyAdded.map((entry) => {
                    const meta = CATEGORY_MAP[entry.category];
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => openEntryDetail(entry.id)}
                        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted/55 cursor-pointer"
                      >
                        <CategoryIcon category={entry.category} withContainer size="md" />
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
                            {entry.platform ? ` · ${entry.platform}` : ''}
                            {' · '}
                            {formatRelativeDay(getEntrySortDate(entry))}
                          </p>
                        </div>
                        <StatusBadge
                          status={entry.status}
                          category={entry.category}
                          className="shrink-0"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Continue Exploring */}
            {continueExploring.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl font-normal text-ink">Continue Exploring</h2>
                  <Link
                    to="/learning"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
                  >
                    Learning desk
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {continueExploring.map((entry) => {
                    const meta = CATEGORY_MAP[entry.category];
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => openEntryDetail(entry.id)}
                        className="editorial-card editorial-card-interactive flex flex-col justify-between gap-3 rounded-xl p-4 text-left cursor-pointer"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                              <CategoryIcon category={entry.category} size="sm" />
                              {meta.shortLabel}
                            </span>
                            <StatusBadge status={entry.status} category={entry.category} />
                          </div>
                          <h3 className="font-serif text-lg font-medium leading-snug text-ink line-clamp-2">
                            {entry.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between text-xs text-ink-muted">
                          <span className="truncate">{entry.platform || entry.issuer || 'Self-paced'}</span>
                          {entry.startDate && (
                            <span className="shrink-0 font-mono text-[11px]">
                              {formatShortDate(entry.startDate)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Upcoming / Planned */}
            {upcomingPlanned.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl font-normal text-ink">Upcoming / Planned</h2>
                  <Link
                    to="/library?status=planned"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
                  >
                    See all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="editorial-card overflow-hidden rounded-xl divide-y divide-border">
                  {upcomingPlanned.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => openEntryDetail(entry.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted/55 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIcon category={entry.category} size="sm" className="shrink-0" />
                        <span className="truncate text-sm text-ink">{entry.title}</span>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-muted">
                        <Calendar className="h-3 w-3" />
                        {entry.startDate
                          ? formatShortDate(entry.startDate)
                          : CATEGORY_MAP[entry.category].shortLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Curated Column */}
          <aside className="space-y-7 lg:col-span-5 xl:col-span-4">
            <RandomDiscoveryCard entries={entries} onOpen={openEntryDetail} />

            {/* Recent Journal Entries */}
            <section className="space-y-3.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-2xl font-normal text-ink">Recent Journal</h2>
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
                >
                  Open journal
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentJournal.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-5 text-center space-y-2.5">
                  <BookMarked className="mx-auto h-5 w-5 text-ink-muted" strokeWidth={1.5} />
                  <p className="text-xs text-ink-muted">No journal notes recorded yet.</p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/journal">Write today&apos;s note</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentJournal.map((note) => {
                    const preview =
                      note.didToday || note.learned || note.explored || note.thoughts || '';
                    return (
                      <Link
                        key={note.id}
                        to={`/journal?date=${note.date}`}
                        className="editorial-card editorial-card-interactive block rounded-xl p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                          <span className="font-mono">{formatRelativeDay(note.date)}</span>
                          <span className="flex items-center gap-1.5">
                            {note.mood && <span className="text-ink-secondary">{note.mood}</span>}
                            {note.isDemo && <Badge variant="demo">Demo</Badge>}
                          </span>
                        </div>
                        {note.title && (
                          <h3 className="font-serif text-[17px] font-medium text-ink leading-snug">
                            {note.title}
                          </h3>
                        )}
                        {preview && (
                          <p className="text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
                            {preview}
                          </p>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={clearDemoOpen}
        onOpenChange={setClearDemoOpen}
        title="Clear demo records?"
        description="This removes all entries, journal notes, and collections marked as Demo. Anything you have added or edited yourself will stay untouched."
        confirmLabel="Clear demo data"
        onConfirm={handleClearDemo}
      />
    </div>
  );
}
