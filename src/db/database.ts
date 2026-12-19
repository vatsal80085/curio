import Dexie, { type Table } from 'dexie';
import {
  fetchCloudArchive,
  setCloudModeActive,
  syncCloud,
} from '@/db/cloudSync';
import {
  createDemoCollections,
  createDemoEntries,
  createDemoJournalEntries,
} from '@/data/demoSeed';
import { backupSchema } from '@/db/schema';
import type {
  ArchiveEntry,
  Collection,
  CurioBackup,
  JournalEntry,
  SettingRecord,
} from '@/types/archive';
import { generateId } from '@/utils/cn';
import { nowIso } from '@/utils/dates';

export class CurioDatabase extends Dexie {
  entries!: Table<ArchiveEntry, string>;
  journal!: Table<JournalEntry, string>;
  collections!: Table<Collection, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super('curio-archive-db');
    this.version(1).stores({
      entries: 'id, category, status, title, platform, issuer, startDate, completionDate, createdAt, updatedAt, isDemo, *tags',
      journal: 'id, date, createdAt, updatedAt, isDemo, *tags',
      collections: 'id, name, createdAt, updatedAt, isDemo',
      settings: 'key',
    });
  }
}

export const db = new CurioDatabase();

let initPromise: Promise<void> | null = null;

export async function initializeDatabase(options?: {
  cloudAuthenticated?: boolean;
}): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      await db.open();

      if (options?.cloudAuthenticated) {
        setCloudModeActive(true);
        const cloud = await fetchCloudArchive();
        const cloudEmpty =
          cloud.entries.length === 0 &&
          cloud.journal.length === 0 &&
          cloud.collections.length === 0;
        const demoCleared = cloud.settings.some(
          (s) => s.key === 'demoCleared' && s.value === 'true'
        );

        if (cloudEmpty && !demoCleared) {
          const demoEntries = createDemoEntries();
          const demoJournal = createDemoJournalEntries();
          const demoCols = createDemoCollections();
          await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
            await db.entries.clear();
            await db.journal.clear();
            await db.collections.clear();
            await db.entries.bulkAdd(demoEntries);
            await db.journal.bulkAdd(demoJournal);
            await db.collections.bulkAdd(demoCols);
            await db.settings.put({ key: 'seeded', value: 'true' });
          });
          await syncCloud('bulkUpsertEntries', { entries: demoEntries });
          for (const j of demoJournal) await syncCloud('upsertJournal', { journal: j });
          for (const c of demoCols) await syncCloud('upsertCollection', { collection: c });
          await syncCloud('setSetting', { key: 'seeded', value: 'true' });
        } else {
          await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
            await db.entries.clear();
            await db.journal.clear();
            await db.collections.clear();
            if (cloud.entries.length > 0) await db.entries.bulkPut(cloud.entries);
            if (cloud.journal.length > 0) await db.journal.bulkPut(cloud.journal);
            if (cloud.collections.length > 0) await db.collections.bulkPut(cloud.collections);
            if (cloud.settings.length > 0) await db.settings.bulkPut(cloud.settings);
          });
        }
        return;
      }

      const seeded = await db.settings.get('seeded');
      if (!seeded) {
        const existingCount =
          (await db.entries.count()) +
          (await db.journal.count()) +
          (await db.collections.count());
        if (existingCount === 0) {
          await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
            await db.entries.bulkAdd(createDemoEntries());
            await db.journal.bulkAdd(createDemoJournalEntries());
            await db.collections.bulkAdd(createDemoCollections());
            await db.settings.put({ key: 'seeded', value: 'true' });
            await db.settings.put({ key: 'seededAt', value: nowIso() });
          });
        } else {
          await db.settings.put({ key: 'seeded', value: 'true' });
        }
      }
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();
  return initPromise;
}

export function resetDatabaseInit(): void {
  initPromise = null;
}

// ---------- Entries CRUD ----------

export type CreateEntryInput = Omit<ArchiveEntry, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export async function addEntry(input: CreateEntryInput): Promise<ArchiveEntry> {
  const title = input.title.trim();
  if (!title) throw new Error('Title is required.');
  const timestamp = nowIso();
  const entry: ArchiveEntry = {
    ...input,
    id: input.id || generateId(),
    title,
    tags: Array.from(new Set((input.tags || []).map((t) => t.trim()).filter(Boolean))),
    isDemo: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.entries.add(entry);
  await syncCloud('upsertEntry', { entry });
  return entry;
}

export async function addEntriesBulk(inputs: CreateEntryInput[]): Promise<ArchiveEntry[]> {
  if (inputs.length === 0) return [];
  const baseTime = Date.now();
  const records: ArchiveEntry[] = [];

  for (let i = 0; i < inputs.length; i += 1) {
    const input = inputs[i];
    const title = input.title.trim();
    if (!title) continue;
    // Offset timestamps by 1ms so pasted list order stays deterministic when sorted by newest
    const ts = new Date(baseTime - i).toISOString();
    records.push({
      ...input,
      id: input.id || generateId(),
      title,
      tags: Array.from(new Set((input.tags || []).map((t) => t.trim()).filter(Boolean))),
      isDemo: false,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  if (records.length === 0) return [];
  await db.transaction('rw', db.entries, async () => {
    await db.entries.bulkAdd(records);
  });
  await syncCloud('bulkUpsertEntries', { entries: records });
  return records;
}

export async function updateEntry(
  id: string,
  changes: Partial<Omit<ArchiveEntry, 'id' | 'createdAt'>>
): Promise<void> {
  const existing = await db.entries.get(id);
  if (!existing) throw new Error('Entry not found.');
  const updated: ArchiveEntry = {
    ...existing,
    ...changes,
    title: changes.title !== undefined ? changes.title.trim() || existing.title : existing.title,
    tags: changes.tags
      ? Array.from(new Set(changes.tags.map((t) => t.trim()).filter(Boolean)))
      : existing.tags,
    isDemo: changes.isDemo !== undefined ? changes.isDemo : false,
    updatedAt: nowIso(),
  };
  await db.entries.put(updated);
  await syncCloud('upsertEntry', { entry: updated });
}

export async function deleteEntry(id: string): Promise<void> {
  const updatedCollections: Collection[] = [];
  await db.transaction('rw', [db.entries, db.collections], async () => {
    await db.entries.delete(id);
    const collections = await db.collections.toArray();
    for (const col of collections) {
      if (col.entryIds.includes(id)) {
        const nextCol = {
          ...col,
          entryIds: col.entryIds.filter((eid) => eid !== id),
          updatedAt: nowIso(),
        };
        await db.collections.put(nextCol);
        updatedCollections.push(nextCol);
      }
    }
  });
  await syncCloud('deleteEntry', { id });
  for (const col of updatedCollections) {
    await syncCloud('upsertCollection', { collection: col });
  }
}

// ---------- Journal CRUD ----------

export type CreateJournalInput = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export async function addJournalEntry(input: CreateJournalInput): Promise<JournalEntry> {
  const timestamp = nowIso();
  const record: JournalEntry = {
    ...input,
    id: input.id || generateId(),
    tags: Array.from(new Set((input.tags || []).map((t) => t.trim()).filter(Boolean))),
    isDemo: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.journal.add(record);
  await syncCloud('upsertJournal', { journal: record });
  return record;
}

export async function updateJournalEntry(
  id: string,
  changes: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>
): Promise<void> {
  const existing = await db.journal.get(id);
  if (!existing) throw new Error('Journal entry not found.');
  const updated: JournalEntry = {
    ...existing,
    ...changes,
    tags: changes.tags
      ? Array.from(new Set(changes.tags.map((t) => t.trim()).filter(Boolean)))
      : existing.tags,
    isDemo: changes.isDemo !== undefined ? changes.isDemo : false,
    updatedAt: nowIso(),
  };
  await db.journal.put(updated);
  await syncCloud('upsertJournal', { journal: updated });
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await db.journal.delete(id);
  await syncCloud('deleteJournal', { id });
}

// ---------- Collections CRUD ----------

export async function addCollection(input: {
  name: string;
  description?: string;
  accent?: Collection['accent'];
  entryIds?: string[];
}): Promise<Collection> {
  const name = input.name.trim();
  if (!name) throw new Error('Collection name is required.');
  const timestamp = nowIso();
  const col: Collection = {
    id: generateId(),
    name,
    description: input.description?.trim() || undefined,
    accent: input.accent || 'olive',
    entryIds: Array.from(new Set(input.entryIds || [])),
    isDemo: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.collections.add(col);
  await syncCloud('upsertCollection', { collection: col });
  return col;
}

export async function updateCollection(
  id: string,
  changes: Partial<Omit<Collection, 'id' | 'createdAt'>>
): Promise<void> {
  const existing = await db.collections.get(id);
  if (!existing) throw new Error('Collection not found.');
  const updated: Collection = {
    ...existing,
    ...changes,
    name: changes.name !== undefined ? changes.name.trim() || existing.name : existing.name,
    entryIds: changes.entryIds ? Array.from(new Set(changes.entryIds)) : existing.entryIds,
    isDemo: changes.isDemo !== undefined ? changes.isDemo : false,
    updatedAt: nowIso(),
  };
  await db.collections.put(updated);
  await syncCloud('upsertCollection', { collection: updated });
}

export async function deleteCollection(id: string): Promise<void> {
  await db.collections.delete(id);
  await syncCloud('deleteCollection', { id });
}

export async function toggleEntryInCollection(
  collectionId: string,
  entryId: string
): Promise<boolean> {
  const col = await db.collections.get(collectionId);
  if (!col) throw new Error('Collection not found.');
  const exists = col.entryIds.includes(entryId);
  const nextIds = exists
    ? col.entryIds.filter((id) => id !== entryId)
    : [...col.entryIds, entryId];
  const updated: Collection = {
    ...col,
    entryIds: nextIds,
    updatedAt: nowIso(),
  };
  await db.collections.put(updated);
  await syncCloud('upsertCollection', { collection: updated });
  return !exists;
}

// ---------- Settings ----------

export async function getSetting(key: string): Promise<string | undefined> {
  const rec = await db.settings.get(key);
  return rec?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
  await syncCloud('setSetting', { key, value });
}

// ---------- Demo & Maintenance ----------

export async function clearDemoData(): Promise<{
  entriesRemoved: number;
  journalRemoved: number;
  collectionsRemoved: number;
}> {
  let entriesRemoved = 0;
  let journalRemoved = 0;
  let collectionsRemoved = 0;

  await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
    const demoEntries = (await db.entries.toArray()).filter((e) => e.isDemo);
    const demoIds = new Set(demoEntries.map((e) => e.id));
    entriesRemoved = demoEntries.length;
    if (entriesRemoved > 0) {
      await db.entries.bulkDelete(demoEntries.map((e) => e.id));
    }

    const demoJournal = (await db.journal.toArray()).filter((j) => j.isDemo);
    journalRemoved = demoJournal.length;
    if (journalRemoved > 0) {
      await db.journal.bulkDelete(demoJournal.map((j) => j.id));
    }

    const allCollections = await db.collections.toArray();
    const demoCols = allCollections.filter((c) => c.isDemo);
    collectionsRemoved = demoCols.length;
    if (collectionsRemoved > 0) {
      await db.collections.bulkDelete(demoCols.map((c) => c.id));
    }

    for (const col of allCollections.filter((c) => !c.isDemo)) {
      const cleaned = col.entryIds.filter((eid) => !demoIds.has(eid));
      if (cleaned.length !== col.entryIds.length) {
        await db.collections.update(col.id, { entryIds: cleaned, updatedAt: nowIso() });
      }
    }

    await db.settings.put({ key: 'demoCleared', value: 'true' });
  });

  await syncCloud('clearDemo');
  return { entriesRemoved, journalRemoved, collectionsRemoved };
}

export async function restoreDemoData(): Promise<void> {
  const demoEntries = createDemoEntries();
  const demoJournal = createDemoJournalEntries();
  const demoCols = createDemoCollections();
  await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
    await db.entries.bulkPut(demoEntries);
    await db.journal.bulkPut(demoJournal);
    await db.collections.bulkPut(demoCols);
    await db.settings.put({ key: 'demoCleared', value: 'false' });
  });
  await syncCloud('bulkUpsertEntries', { entries: demoEntries });
  for (const j of demoJournal) await syncCloud('upsertJournal', { journal: j });
  for (const c of demoCols) await syncCloud('upsertCollection', { collection: c });
  await syncCloud('setSetting', { key: 'demoCleared', value: 'false' });
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.entries, db.journal, db.collections, db.settings], async () => {
    await db.entries.clear();
    await db.journal.clear();
    await db.collections.clear();
    await db.settings.put({ key: 'seeded', value: 'true' });
    await db.settings.put({ key: 'demoCleared', value: 'true' });
  });
  await syncCloud('clearAll');
}

// ---------- Export / Import ----------

export async function exportArchiveJson(): Promise<CurioBackup> {
  const [entries, journal, collections] = await Promise.all([
    db.entries.toArray(),
    db.journal.toArray(),
    db.collections.toArray(),
  ]);
  return {
    app: 'curio',
    version: 1,
    exportedAt: nowIso(),
    entries,
    journal,
    collections,
  };
}

export type DuplicateMode = 'skip' | 'overwrite' | 'duplicate';

export interface ImportSummary {
  entriesAdded: number;
  entriesUpdated: number;
  entriesSkipped: number;
  journalAdded: number;
  journalUpdated: number;
  journalSkipped: number;
  collectionsAdded: number;
  collectionsUpdated: number;
  collectionsSkipped: number;
}

export function validateBackupJson(rawText: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  const result = backupSchema.safeParse(parsed);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path?.join('.') || 'backup';
    throw new Error(`Invalid backup format at "${path}": ${first?.message || 'unexpected schema'}`);
  }
  return result.data;
}

export async function importArchiveJson(
  rawText: string,
  duplicateMode: DuplicateMode
): Promise<ImportSummary> {
  const data = validateBackupJson(rawText);
  const summary: ImportSummary = {
    entriesAdded: 0,
    entriesUpdated: 0,
    entriesSkipped: 0,
    journalAdded: 0,
    journalUpdated: 0,
    journalSkipped: 0,
    collectionsAdded: 0,
    collectionsUpdated: 0,
    collectionsSkipped: 0,
  };

  await db.transaction('rw', [db.entries, db.journal, db.collections], async () => {
    const existingEntries = await db.entries.toArray();
    const existingEntryIds = new Set(existingEntries.map((e) => e.id));
    const entrySignatures = new Set(
      existingEntries.map((e) => `${e.title.toLowerCase()}::${e.category}`)
    );
    const idRemap = new Map<string, string>();

    for (const entry of data.entries) {
      const signature = `${entry.title.toLowerCase()}::${entry.category}`;
      const isDuplicateId = existingEntryIds.has(entry.id);
      const isDuplicateContent = entrySignatures.has(signature);

      if (isDuplicateId || isDuplicateContent) {
        const matchedExisting = isDuplicateId
          ? entry.id
          : existingEntries.find(
              (e) =>
                e.title.toLowerCase() === entry.title.toLowerCase() &&
                e.category === entry.category
            )?.id;

        if (duplicateMode === 'skip') {
          if (matchedExisting) idRemap.set(entry.id, matchedExisting);
          summary.entriesSkipped += 1;
          continue;
        }
        if (duplicateMode === 'overwrite') {
          const targetId = matchedExisting || entry.id;
          await db.entries.put({ ...entry, id: targetId, updatedAt: nowIso() });
          idRemap.set(entry.id, targetId);
          summary.entriesUpdated += 1;
          continue;
        }
        // duplicateMode === 'duplicate'
        const newId = generateId();
        idRemap.set(entry.id, newId);
        await db.entries.add({ ...entry, id: newId, updatedAt: nowIso() });
        summary.entriesAdded += 1;
      } else {
        await db.entries.add(entry);
        existingEntryIds.add(entry.id);
        entrySignatures.add(signature);
        summary.entriesAdded += 1;
      }
    }

    const existingJournal = await db.journal.toArray();
    const existingJournalIds = new Set(existingJournal.map((j) => j.id));

    for (const note of data.journal) {
      if (existingJournalIds.has(note.id)) {
        if (duplicateMode === 'skip') {
          summary.journalSkipped += 1;
          continue;
        }
        if (duplicateMode === 'overwrite') {
          await db.journal.put({ ...note, updatedAt: nowIso() });
          summary.journalUpdated += 1;
          continue;
        }
        await db.journal.add({ ...note, id: generateId(), updatedAt: nowIso() });
        summary.journalAdded += 1;
      } else {
        await db.journal.add(note);
        existingJournalIds.add(note.id);
        summary.journalAdded += 1;
      }
    }

    const existingCols = await db.collections.toArray();
    const existingColIds = new Set(existingCols.map((c) => c.id));

    for (const col of data.collections) {
      const remappedIds = col.entryIds.map((eid) => idRemap.get(eid) || eid);
      if (existingColIds.has(col.id)) {
        if (duplicateMode === 'skip') {
          summary.collectionsSkipped += 1;
          continue;
        }
        if (duplicateMode === 'overwrite') {
          await db.collections.put({ ...col, entryIds: remappedIds, updatedAt: nowIso() });
          summary.collectionsUpdated += 1;
          continue;
        }
        await db.collections.add({
          ...col,
          id: generateId(),
          entryIds: remappedIds,
          updatedAt: nowIso(),
        });
        summary.collectionsAdded += 1;
      } else {
        await db.collections.add({ ...col, entryIds: remappedIds });
        existingColIds.add(col.id);
        summary.collectionsAdded += 1;
      }
    }
  });

  return summary;
}
