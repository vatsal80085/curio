import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import type { ArchiveEntry, Collection, JournalEntry } from '@/types/archive';

export function useEntries(): { entries: ArchiveEntry[]; isLoading: boolean } {
  const result = useLiveQuery(
    () => db.entries.orderBy('createdAt').reverse().toArray(),
    [],
    undefined
  );
  return {
    entries: result ?? [],
    isLoading: result === undefined,
  };
}

export function useEntryById(id: string | null): ArchiveEntry | undefined {
  return useLiveQuery(
    () => (id ? db.entries.get(id) : undefined),
    [id],
    undefined
  );
}

export function useJournalEntries(): { journal: JournalEntry[]; isLoading: boolean } {
  const result = useLiveQuery(
    () => db.journal.orderBy('date').reverse().toArray(),
    [],
    undefined
  );
  return {
    journal: result ?? [],
    isLoading: result === undefined,
  };
}

export function useCollections(): { collections: Collection[]; isLoading: boolean } {
  const result = useLiveQuery(
    () => db.collections.orderBy('updatedAt').reverse().toArray(),
    [],
    undefined
  );
  return {
    collections: result ?? [],
    isLoading: result === undefined,
  };
}

export function useArchiveStats() {
  const { entries, isLoading: eLoad } = useEntries();
  const { journal, isLoading: jLoad } = useJournalEntries();
  const { collections, isLoading: cLoad } = useCollections();

  const stats = useMemo(() => {
    const totalArchived = entries.length;
    const certificationsCompleted = entries.filter(
      (e) => e.category === 'certification' && e.status === 'completed'
    ).length;
    const coursesCompleted = entries.filter(
      (e) => e.category === 'course' && e.status === 'completed'
    ).length;
    const moviesAndSeriesWatched = entries.filter(
      (e) =>
        (e.category === 'movie' ||
          e.category === 'web_series' ||
          e.category === 'documentary' ||
          e.category === 'animated') &&
        e.status === 'completed'
    ).length;

    const demoEntriesCount = entries.filter((e) => e.isDemo).length;
    const demoJournalCount = journal.filter((j) => j.isDemo).length;
    const demoCollectionsCount = collections.filter((c) => c.isDemo).length;
    const hasDemoData = demoEntriesCount + demoJournalCount + demoCollectionsCount > 0;

    return {
      totalArchived,
      certificationsCompleted,
      coursesCompleted,
      moviesAndSeriesWatched,
      journalCount: journal.length,
      collectionsCount: collections.length,
      demoEntriesCount,
      demoJournalCount,
      demoCollectionsCount,
      hasDemoData,
    };
  }, [entries, journal, collections]);

  return {
    stats,
    entries,
    journal,
    collections,
    isLoading: eLoad || jLoad || cLoad,
  };
}
