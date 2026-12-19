import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { useCollections, useEntries } from '@/hooks/useArchiveData';
import {
  addCollection,
  deleteCollection,
  toggleEntryInCollection,
  updateCollection,
} from '@/db/database';
import type { Collection, CollectionAccent } from '@/types/archive';
import { CATEGORY_MAP, COLLECTION_ACCENTS } from '@/utils/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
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

const ACCENT_KEYS: CollectionAccent[] = ['olive', 'slate', 'warm', 'ochre', 'stone'];

export function CollectionsPage() {
  const { openEntryDetail } = useApp();
  const { collections } = useCollections();
  const { entries } = useEntries();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accent, setAccent] = useState<CollectionAccent>('olive');

  const entryMap = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);

  const selectedCollection = useMemo(
    () => collections.find((c) => c.id === selectedId) || null,
    [collections, selectedId]
  );

  const selectedEntries = useMemo(() => {
    if (!selectedCollection) return [];
    return selectedCollection.entryIds
      .map((id) => entryMap.get(id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
  }, [selectedCollection, entryMap]);

  const pickerEntries = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (!q) return true;
      return [e.title, e.platform, e.issuer, CATEGORY_MAP[e.category].label, ...e.tags]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [entries, pickerQuery]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setAccent('olive');
    setFormOpen(true);
  };

  const openEdit = (col: Collection) => {
    setEditing(col);
    setName(col.name);
    setDescription(col.description || '');
    setAccent(col.accent);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a collection name.');
      return;
    }
    try {
      if (editing) {
        await updateCollection(editing.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          accent,
        });
        toast.success('Collection updated.');
      } else {
        const created = await addCollection({
          name: name.trim(),
          description: description.trim() || undefined,
          accent,
        });
        toast.success(`Created "${created.name}".`);
        setSelectedId(created.id);
      }
      setFormOpen(false);
    } catch {
      toast.error('Could not save collection.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCollection(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      toast.success(`Deleted "${deleteTarget.name}". Archive items remain safe.`);
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete collection.');
    }
  };

  const handleToggleItem = async (colId: string, entryId: string) => {
    try {
      await toggleEntryInCollection(colId, entryId);
    } catch {
      toast.error('Could not update collection.');
    }
  };

  // Detail view for one selected collection
  if (selectedCollection) {
    const tone = COLLECTION_ACCENTS[selectedCollection.accent];
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All collections
        </button>

        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${tone.swatch}`} />
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                Collection · {selectedEntries.length}{' '}
                {selectedEntries.length === 1 ? 'item' : 'items'}
              </span>
              {selectedCollection.isDemo && <Badge variant="demo">Demo</Badge>}
            </div>
            <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
              {selectedCollection.name}
            </h1>
            {selectedCollection.description && (
              <p className="text-sm text-ink-secondary">{selectedCollection.description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => openEdit(selectedCollection)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(selectedCollection)}
              className="text-danger hover:bg-danger-soft/60 hover:border-danger/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
            <Button size="sm" onClick={() => { setPickerQuery(''); setPickerOpen(true); }}>
              <Plus className="h-3.5 w-3.5" />
              Add items
            </Button>
          </div>
        </header>

        {selectedEntries.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="This shelf is empty"
            description="Curate existing archive items — certifications, films, books, or experiments — into this collection."
            action={
              <Button onClick={() => { setPickerQuery(''); setPickerOpen(true); }}>
                <Plus className="h-4 w-4" />
                Add existing entries
              </Button>
            }
          />
        ) : (
          <div className="editorial-card overflow-hidden rounded-xl divide-y divide-border">
            {selectedEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted/45"
              >
                <button
                  type="button"
                  onClick={() => openEntryDetail(entry.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <CategoryIcon category={entry.category} withContainer size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {CATEGORY_MAP[entry.category].singular}
                      {entry.platform || entry.issuer ? ` · ${entry.platform || entry.issuer}` : ''}
                    </p>
                  </div>
                  <StatusBadge
                    status={entry.status}
                    category={entry.category}
                    className="hidden sm:inline-flex"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleItem(selectedCollection.id, entry.id)}
                  className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-danger cursor-pointer"
                  title="Remove from collection"
                  aria-label={`Remove ${entry.title} from collection`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Item Picker Modal */}
        <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
          <DialogContent className="max-w-lg p-0 overflow-hidden">
            <DialogHeader className="border-b border-border px-6 pt-5 pb-4">
              <DialogTitle>Add items to {selectedCollection.name}</DialogTitle>
              <DialogDescription>
                Toggle items from your archive to include or remove them from this collection.
              </DialogDescription>
            </DialogHeader>
            <div className="px-6 pt-4 pb-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search your archive..."
                  className="pl-9"
                />
              </div>
            </div>
            <div className="max-h-[340px] overflow-y-auto px-4 pb-4 space-y-0.5">
              {pickerEntries.length === 0 ? (
                <p className="py-10 text-center text-xs text-ink-muted">No matching entries found.</p>
              ) : (
                pickerEntries.map((entry) => {
                  const checked = selectedCollection.entryIds.includes(entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleToggleItem(selectedCollection.id, entry.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        checked ? 'bg-accent-soft/55' : 'hover:bg-surface-muted/70'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-accent bg-accent text-accent-fg'
                            : 'border-border-strong bg-surface'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
                        <p className="truncate text-xs text-ink-muted">
                          {CATEGORY_MAP[entry.category].singular}
                          {entry.platform ? ` · ${entry.platform}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex justify-end border-t border-border bg-surface-muted/30 px-6 py-3">
              <Button size="sm" onClick={() => setPickerOpen(false)}>
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <CollectionFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={editing}
          name={name}
          setName={setName}
          description={description}
          setDescription={setDescription}
          accent={accent}
          setAccent={setAccent}
          onSubmit={handleSave}
        />

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
          title="Delete collection?"
          description="Only the collection shelf is removed — all archived items inside remain safe in your Library."
          confirmLabel="Delete collection"
          onConfirm={handleDelete}
        />
      </div>
    );
  }

  // Collections grid overview
  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            Collections
          </h1>
          <p className="text-sm text-ink-secondary">
            Curate custom shelves across categories — like &ldquo;My Cisco Certifications&rdquo;, &ldquo;Films Worth Remembering&rdquo;, or &ldquo;2026 Learning Archive&rdquo;.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New collection
        </Button>
      </header>

      {collections.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No collections created yet"
          description="Group entries together into meaningful personal shelves without moving or duplicating them."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create your first collection
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => {
            const tone = COLLECTION_ACCENTS[col.accent];
            const validCount = col.entryIds.filter((id) => entryMap.has(id)).length;
            const previewItems = col.entryIds
              .map((id) => entryMap.get(id))
              .filter((e): e is NonNullable<typeof e> => Boolean(e))
              .slice(0, 3);

            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelectedId(col.id)}
                className="editorial-card editorial-card-interactive group flex h-full flex-col justify-between gap-5 rounded-xl p-5 text-left cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${tone.bg} ${tone.border} ${tone.text}`}
                    >
                      <FolderOpen className="h-4 w-4" strokeWidth={1.7} />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {col.isDemo && <Badge variant="demo">Demo</Badge>}
                      <span className="font-mono text-xs text-ink-muted">
                        {validCount} {validCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-serif text-[22px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                      {col.name}
                    </h2>
                    {col.description && (
                      <p className="text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
                        {col.description}
                      </p>
                    )}
                  </div>
                </div>

                {previewItems.length > 0 && (
                  <div className="space-y-1.5 border-t border-border/70 pt-3">
                    {previewItems.map((e) => (
                      <div key={e.id} className="flex items-center gap-2 text-xs text-ink-muted">
                        <CategoryIcon category={e.category} size="sm" className="h-3 w-3 shrink-0" />
                        <span className="truncate">{e.title}</span>
                      </div>
                    ))}
                    {validCount > 3 && (
                      <p className="text-[11px] text-ink-muted/80 pt-0.5">
                        +{validCount - 3} more
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      <CollectionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        name={name}
        setName={setName}
        description={description}
        setDescription={setDescription}
        accent={accent}
        setAccent={setAccent}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete collection?"
        description="Only the collection shelf is removed — all archived items inside remain safe in your Library."
        confirmLabel="Delete collection"
        onConfirm={handleDelete}
      />
    </div>
  );
}

interface CollectionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Collection | null;
  name: string;
  setName: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  accent: CollectionAccent;
  setAccent: (v: CollectionAccent) => void;
  onSubmit: (e: React.FormEvent) => void;
}

function CollectionFormDialog({
  open,
  onOpenChange,
  editing,
  name,
  setName,
  description,
  setDescription,
  accent,
  setAccent,
  onSubmit,
}: CollectionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit collection' : 'New collection'}</DialogTitle>
          <DialogDescription>
            Group archive records into a theme, season, or ongoing project.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="mt-3 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="col-name">Name *</Label>
            <Input
              id="col-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AI Engineering Journey"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="col-desc">Description</Label>
            <Textarea
              id="col-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What brings these items together?"
              className="min-h-[72px]"
            />
          </div>
          <div className="space-y-2">
            <Label>Spine accent</Label>
            <div className="flex items-center gap-2">
              {ACCENT_KEYS.map((key) => {
                const info = COLLECTION_ACCENTS[key];
                const active = accent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccent(key)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-ink bg-surface text-ink shadow-xs'
                        : 'border-border bg-surface-muted/50 text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${info.swatch}`} />
                    {info.label}
                  </button>
                );
              })}
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save changes' : 'Create collection'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
