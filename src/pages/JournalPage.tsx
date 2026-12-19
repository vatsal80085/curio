import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  addMonths,
} from 'date-fns';
import {
  BookMarked,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useJournalEntries } from '@/hooks/useArchiveData';
import {
  addJournalEntry,
  deleteJournalEntry,
  updateJournalEntry,
} from '@/db/database';
import type { JournalEntry } from '@/types/archive';
import { formatTags, parseTags } from '@/utils/cn';
import { formatRelativeDay, formatShortDate, safeParseDate, todayIso } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const MOOD_WORDS = ['Curious', 'Focused', 'Reflective', 'Calm', 'Inspired', 'Tired'];

export function JournalPage() {
  const { journal } = useJournalEntries();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedDateParam = searchParams.get('date');

  const [view, setView] = useState<'feed' | 'calendar'>('feed');
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(
    focusedDateParam
  );

  // Composer dialog state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);

  // Composer fields
  const [date, setDate] = useState(todayIso());
  const [title, setTitle] = useState('');
  const [didToday, setDidToday] = useState('');
  const [explored, setExplored] = useState('');
  const [learned, setLearned] = useState('');
  const [tomorrow, setTomorrow] = useState('');
  const [thoughts, setThoughts] = useState('');
  const [mood, setMood] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (focusedDateParam) {
      setSelectedCalendarDate(focusedDateParam);
      const parsed = safeParseDate(focusedDateParam);
      if (parsed) setCalendarMonth(parsed);
    }
  }, [focusedDateParam]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    journal.forEach((j) => j.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [journal]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const j of journal) {
      const list = map.get(j.date) || [];
      list.push(j);
      map.set(j.date, list);
    }
    return map;
  }, [journal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return journal.filter((j) => {
      if (selectedCalendarDate && view === 'calendar' && j.date !== selectedCalendarDate) {
        return false;
      }
      if (selectedTag !== 'all' && !j.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = [
          j.title,
          j.didToday,
          j.explored,
          j.learned,
          j.tomorrow,
          j.thoughts,
          j.mood,
          j.date,
          ...j.tags,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [journal, query, selectedTag, selectedCalendarDate, view]);

  const openNewComposer = (prefillDate?: string) => {
    setEditing(null);
    setDate(prefillDate || todayIso());
    setTitle('');
    setDidToday('');
    setExplored('');
    setLearned('');
    setTomorrow('');
    setThoughts('');
    setMood('');
    setTagsText('');
    setComposerOpen(true);
  };

  const openEditComposer = (entry: JournalEntry) => {
    setEditing(entry);
    setDate(entry.date);
    setTitle(entry.title || '');
    setDidToday(entry.didToday || '');
    setExplored(entry.explored || '');
    setLearned(entry.learned || '');
    setTomorrow(entry.tomorrow || '');
    setThoughts(entry.thoughts || '');
    setMood(entry.mood || '');
    setTagsText(formatTags(entry.tags));
    setComposerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasContent =
      title.trim() ||
      didToday.trim() ||
      explored.trim() ||
      learned.trim() ||
      tomorrow.trim() ||
      thoughts.trim();
    if (!hasContent) {
      toast.error('Write a line in any field before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date: date || todayIso(),
        title: title.trim() || undefined,
        didToday: didToday.trim() || undefined,
        explored: explored.trim() || undefined,
        learned: learned.trim() || undefined,
        tomorrow: tomorrow.trim() || undefined,
        thoughts: thoughts.trim() || undefined,
        mood: mood || undefined,
        tags: parseTags(tagsText),
      };
      if (editing) {
        await updateJournalEntry(editing.id, payload);
        toast.success('Journal entry updated.');
      } else {
        await addJournalEntry(payload);
        toast.success('Saved to your journal.');
      }
      setComposerOpen(false);
    } catch {
      toast.error('Could not save journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteJournalEntry(deleteTarget.id);
      toast.success('Journal entry deleted.');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete journal entry.');
    }
  };

  // Calendar grid generation
  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 1 });
    const days: Date[] = [];
    let cur = start;
    while (cur <= end) {
      days.push(cur);
      cur = addDays(cur, 1);
    }
    return days;
  }, [calendarMonth]);

  const sections = (entry: JournalEntry) =>
    [
      { label: 'What I did today', text: entry.didToday },
      { label: 'What I explored', text: entry.explored },
      { label: 'What I learned', text: entry.learned },
      { label: 'For tomorrow', text: entry.tomorrow },
      { label: 'Thoughts & discoveries', text: entry.thoughts },
    ].filter((s) => Boolean(s.text));

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            Journal
          </h1>
          <p className="text-sm text-ink-secondary">
            A calm, lightweight notebook for days, small discoveries, and honest reflections.
          </p>
        </div>
        <Button onClick={() => openNewComposer()}>
          <Plus className="h-4 w-4" />
          Write today&apos;s note
        </Button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search journal entries..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex h-9 items-center rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => {
                setView('feed');
                setSelectedCalendarDate(null);
                setSearchParams({});
              }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                view === 'feed'
                  ? 'bg-surface-muted text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Feed
            </button>
            <button
              type="button"
              onClick={() => setView('calendar')}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                view === 'calendar'
                  ? 'bg-surface-muted text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Tags */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTag('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              selectedTag === 'all'
                ? 'bg-accent text-accent-fg'
                : 'bg-surface-muted/70 text-ink-secondary hover:text-ink'
            }`}
          >
            All tags
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedTag === tag
                  ? 'bg-accent text-accent-fg'
                  : 'bg-surface-muted/70 text-ink-secondary hover:text-ink'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Calendar View */}
      {view === 'calendar' && (
        <section className="editorial-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-medium text-ink">
              {format(calendarMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  setCalendarMonth(new Date());
                  setSelectedCalendarDate(todayIso());
                }}
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-ink-muted pb-1">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const count = entriesByDate.get(iso)?.length || 0;
              const inMonth = isSameMonth(day, calendarMonth);
              const selected = selectedCalendarDate === iso;
              const today = isToday(day);
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedCalendarDate(selected ? null : iso)}
                  className={`relative flex h-12 flex-col items-center justify-center rounded-lg border text-sm transition-colors cursor-pointer ${
                    selected
                      ? 'border-accent bg-accent text-accent-fg font-medium'
                      : today
                        ? 'border-accent/50 bg-accent-soft/50 text-ink font-medium'
                        : inMonth
                          ? 'border-transparent hover:border-border hover:bg-surface-muted/70 text-ink'
                          : 'border-transparent text-ink-muted/45 hover:bg-surface-muted/40'
                  }`}
                >
                  <span className="tabular-nums text-xs">{format(day, 'd')}</span>
                  {count > 0 && (
                    <span
                      className={`mt-1 h-1.5 w-1.5 rounded-full ${
                        selected ? 'bg-accent-fg' : 'bg-accent'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedCalendarDate && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="text-ink-secondary">
                Showing entries for <span className="font-mono text-ink">{formatShortDate(selectedCalendarDate)}</span>
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => openNewComposer(selectedCalendarDate)}
                >
                  <Plus className="h-3 w-3" />
                  Add entry for this day
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => setSelectedCalendarDate(null)}
                >
                  Show all
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Journal Feed */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title={selectedCalendarDate ? 'Nothing written on this day' : 'Your journal is quiet'}
          description="Jot down what you did, explored, learned, or noticed today. No formatting rules, no pressure."
          action={
            <Button onClick={() => openNewComposer(selectedCalendarDate || todayIso())}>
              <Plus className="h-4 w-4" />
              Write an entry
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <article key={entry.id} className="editorial-card rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 pb-3.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="font-mono">{formatRelativeDay(entry.date)}</span>
                    <span className="text-border-strong">·</span>
                    <span className="font-mono">{entry.date}</span>
                    {entry.mood && (
                      <Badge variant="default" className="text-[11px]">
                        {entry.mood}
                      </Badge>
                    )}
                    {entry.isDemo && <Badge variant="demo">Demo</Badge>}
                  </div>
                  {entry.title && (
                    <h2 className="font-serif text-[24px] font-medium leading-snug text-ink">
                      {entry.title}
                    </h2>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="iconSm"
                    onClick={() => openEditComposer(entry)}
                    aria-label="Edit journal entry"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    onClick={() => setDeleteTarget(entry)}
                    className="text-ink-muted hover:text-danger hover:bg-danger-soft/70"
                    aria-label="Delete journal entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-3.5">
                {sections(entry).map((sec) => (
                  <div key={sec.label} className="space-y-1">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                      {sec.label}
                    </p>
                    <p className="font-serif text-[16.5px] leading-relaxed text-ink whitespace-pre-wrap">
                      {sec.text}
                    </p>
                  </div>
                ))}
              </div>

              {entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-surface-muted px-2 py-0.5 text-[11px] text-ink-secondary"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Composer Dialog */}
      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit journal note' : 'New journal note'}</DialogTitle>
            <DialogDescription>
              Fill in whichever prompts feel right today — leave the rest blank.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="mt-3 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="jn-date">Date</Label>
                <Input
                  id="jn-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="jn-title">Optional title</Label>
                <Input
                  id="jn-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="A quiet title for the day..."
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jn-did">What I did today</Label>
              <Textarea
                id="jn-did"
                value={didToday}
                onChange={(e) => setDidToday(e.target.value)}
                placeholder="Moments, errands, conversations, progress..."
                className="min-h-[68px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="jn-explored">What I explored</Label>
                <Textarea
                  id="jn-explored"
                  value={explored}
                  onChange={(e) => setExplored(e.target.value)}
                  placeholder="Articles, tools, places, rabbit holes..."
                  className="min-h-[68px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="jn-learned">What I learned</Label>
                <Textarea
                  id="jn-learned"
                  value={learned}
                  onChange={(e) => setLearned(e.target.value)}
                  placeholder="One useful thing worth keeping..."
                  className="min-h-[68px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="jn-tomorrow">What I want to do tomorrow</Label>
                <Textarea
                  id="jn-tomorrow"
                  value={tomorrow}
                  onChange={(e) => setTomorrow(e.target.value)}
                  placeholder="One or two gentle intentions..."
                  className="min-h-[64px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="jn-thoughts">Random thoughts &amp; discoveries</Label>
                <Textarea
                  id="jn-thoughts"
                  value={thoughts}
                  onChange={(e) => setThoughts(e.target.value)}
                  placeholder="Anything lingering in mind..."
                  className="min-h-[64px]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Tone (optional)</Label>
              <div className="flex flex-wrap gap-1.5">
                {MOOD_WORDS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(mood === m ? '' : m)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      mood === m
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-border bg-surface text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jn-tags">Tags (comma separated)</Label>
              <Input
                id="jn-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="reflection, evening, learning"
              />
            </div>

            <DialogFooter className="border-t border-border pt-4">
              <Button type="button" variant="ghost" onClick={() => setComposerOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Save note'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete journal entry?"
        description="This note will be permanently removed from your local journal."
        confirmLabel="Delete note"
        onConfirm={handleDelete}
      />
    </div>
  );
}
