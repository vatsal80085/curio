import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Calendar,
  Check,
  Download,
  ExternalLink,
  FolderPlus,
  Paperclip,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { useCollections, useEntryById } from '@/hooks/useArchiveData';
import { deleteEntry, toggleEntryInCollection, updateEntry } from '@/db/database';
import type { Category, EntryStatus } from '@/types/archive';
import {
  CATEGORIES,
  CATEGORY_MAP,
  COLLECTION_ACCENTS,
  STATUS_OPTIONS,
  isMediaCategory,
} from '@/utils/categories';
import { safeExternalUrl } from '@/utils/cn';
import { formatShortDate } from '@/utils/dates';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { PosterArt } from '@/components/shared/PosterArt';
import { RatingDisplay } from '@/components/shared/RatingDots';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function EntryDetailDrawer() {
  const { selectedEntryId, closeEntryDetail, openEditEntry } = useApp();
  const entry = useEntryById(selectedEntryId);
  const { collections } = useCollections();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const open = !!selectedEntryId && !!entry;
  const media = entry ? isMediaCategory(entry.category) : false;
  const meta = entry ? CATEGORY_MAP[entry.category] : null;
  const externalUrl = safeExternalUrl(entry?.url);
  const verifyUrl = safeExternalUrl(entry?.credentialUrl);

  const handleStatusChange = async (next: EntryStatus) => {
    if (!entry) return;
    try {
      await updateEntry(entry.id, { status: next });
      toast.success('Status updated.');
    } catch {
      toast.error('Could not update status.');
    }
  };

  const handleDelete = async () => {
    if (!entry) return;
    try {
      await deleteEntry(entry.id);
      toast.success(`Removed "${entry.title}" from archive.`);
      setConfirmOpen(false);
      closeEntryDetail();
    } catch {
      toast.error('Failed to delete entry.');
    }
  };

  const handleToggleCollection = async (collectionId: string, name: string) => {
    if (!entry) return;
    try {
      const added = await toggleEntryInCollection(collectionId, entry.id);
      toast.success(added ? `Added to "${name}".` : `Removed from "${name}".`);
    } catch {
      toast.error('Could not update collection.');
    }
  };

  const handleToggleAdditionalCategory = async (cat: Category) => {
    if (!entry || cat === entry.category) return;
    const current = entry.additionalCategories || [];
    const exists = current.includes(cat);
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    try {
      await updateEntry(entry.id, {
        additionalCategories: next.length > 0 ? next : undefined,
      });
    } catch {
      toast.error('Could not update categories.');
    }
  };

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && closeEntryDetail()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-[#14120E]/40 dark:bg-black/65 backdrop-blur-[1.5px]" />
          <DialogPrimitive.Content
            className="drawer-content fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-surface text-ink shadow-2xl focus:outline-none"
            aria-describedby={undefined}
          >
            {entry && meta && (
              <>
                {/* Top bar */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CategoryIcon category={entry.category} withContainer size="sm" />
                    <span className="truncate text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                      {meta.singular}
                    </span>
                    {entry.isDemo && <Badge variant="demo">Demo</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      onClick={() => openEditEntry(entry)}
                      title="Edit entry"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="iconSm"
                      onClick={() => setConfirmOpen(true)}
                      className="text-ink-muted hover:text-danger hover:bg-danger-soft/70"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <DialogPrimitive.Close asChild>
                      <Button variant="ghost" size="iconSm" aria-label="Close detail view">
                        <X className="h-4 w-4" />
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                  {/* Header with optional poster */}
                  <div className={media ? 'flex gap-5 items-start' : 'space-y-3'}>
                    {media && (
                      <PosterArt
                        entry={entry}
                        compact
                        className="h-36 w-24 shrink-0 rounded-lg border border-border shadow-sm"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <DialogPrimitive.Title className="font-serif text-[26px] font-medium leading-[1.2] tracking-tight text-ink">
                        {entry.title}
                      </DialogPrimitive.Title>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={entry.status} category={entry.category} />
                        {entry.platform && (
                          <span className="text-xs text-ink-secondary">{entry.platform}</span>
                        )}
                        {entry.releaseYear && (
                          <span className="font-mono text-xs text-ink-muted">
                            {entry.releaseYear}
                          </span>
                        )}
                      </div>

                      {entry.rating && <RatingDisplay value={entry.rating} size="md" />}
                    </div>
                  </div>

                  {/* Quick status changer */}
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/40 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-ink-secondary">Status</span>
                    <div className="w-44">
                      <Select value={entry.status} onValueChange={(v) => handleStatusChange(v as EntryStatus)}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {media ? opt.mediaLabel : opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Additional categories (multi-category toggle) */}
                  <section className="space-y-2">
                    <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                      Also in categories
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.filter((c) => c.value !== entry.category).map((cat) => {
                        const active = Boolean(entry.additionalCategories?.includes(cat.value));
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => handleToggleAdditionalCategory(cat.value)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'border-accent/35 bg-accent-soft text-accent'
                                : 'border-border bg-surface text-ink-muted hover:border-border-strong hover:text-ink'
                            }`}
                          >
                            {active && <Check className="h-3 w-3" />}
                            {cat.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Metadata grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 border-y border-border py-4 text-sm">
                    {entry.issuer && (
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                          Issuing org
                        </p>
                        <p className="mt-0.5 text-ink">{entry.issuer}</p>
                      </div>
                    )}
                    {entry.genre && (
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                          Genre
                        </p>
                        <p className="mt-0.5 text-ink">{entry.genre}</p>
                      </div>
                    )}
                    {entry.startDate && (
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                          Started
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-ink">
                          <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                          {formatShortDate(entry.startDate)}
                        </p>
                      </div>
                    )}
                    {entry.completionDate && (
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                          {media ? 'Watched' : 'Completed'}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-ink">
                          <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                          {formatShortDate(entry.completionDate)}
                        </p>
                      </div>
                    )}
                    {entry.credentialId && (
                      <div className="col-span-2">
                        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                          Credential ID
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-ink break-all">
                          {entry.credentialId}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                        Archived
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {formatShortDate(entry.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                        Updated
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {formatShortDate(entry.updatedAt)}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  {entry.description && (
                    <section className="space-y-1.5">
                      <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Overview
                      </h4>
                      <p className="text-sm leading-relaxed text-ink-secondary whitespace-pre-wrap">
                        {entry.description}
                      </p>
                    </section>
                  )}

                  {/* Gentle prompt for name-only entries */}
                  {!entry.description && !entry.notes && !entry.platform && !entry.issuer && !entry.rating && (
                    <button
                      type="button"
                      onClick={() => openEditEntry(entry)}
                      className="flex w-full flex-col items-start gap-1 rounded-lg border border-dashed border-border-strong/80 bg-bg/50 px-4 py-3.5 text-left transition-colors hover:border-accent/50 hover:bg-surface-muted/40 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-ink">Only the title is saved so far</span>
                      <span className="text-xs text-ink-muted">
                        Click here anytime to add notes, platform, rating, dates, or tags.
                      </span>
                    </button>
                  )}

                  {/* Personal notes */}
                  {entry.notes && (
                    <section className="space-y-2 rounded-lg border border-border bg-bg/60 p-4">
                      <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Personal Notes
                      </h4>
                      <p className="font-serif text-[16px] leading-relaxed text-ink whitespace-pre-wrap">
                        {entry.notes}
                      </p>
                    </section>
                  )}

                  {/* Skills */}
                  {entry.skills && entry.skills.length > 0 && (
                    <section className="space-y-2">
                      <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Skills Acquired
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.skills.map((skill) => (
                          <Badge key={skill} variant="olive">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Tags */}
                  {entry.tags && entry.tags.length > 0 && (
                    <section className="space-y-2">
                      <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Tags
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.tags.map((tag) => (
                          <Badge key={tag} variant="outline">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Certificate file & Links */}
                  {(entry.certificateFileName || verifyUrl || externalUrl) && (
                    <section className="space-y-2.5">
                      <h4 className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        References & Attachments
                      </h4>
                      <div className="flex flex-col gap-2">
                        {entry.certificateFileName && (
                          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/40 px-3 py-2.5 text-xs">
                            <span className="inline-flex items-center gap-2 min-w-0 text-ink">
                              <Paperclip className="h-3.5 w-3.5 shrink-0 text-accent" />
                              <span className="truncate">{entry.certificateFileName}</span>
                            </span>
                            {entry.certificateDataUrl ? (
                              <a
                                href={entry.certificateDataUrl}
                                download={entry.certificateFileName}
                                className="inline-flex shrink-0 items-center gap-1 font-medium text-accent hover:underline"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download
                              </a>
                            ) : (
                              <span className="shrink-0 text-ink-muted">Local ref</span>
                            )}
                          </div>
                        )}
                        {entry.certificateDataUrl?.startsWith('data:image/') && (
                          <img
                            src={entry.certificateDataUrl}
                            alt={entry.certificateFileName || 'Certificate preview'}
                            className="max-h-56 w-full rounded-lg border border-border object-contain bg-bg"
                          />
                        )}
                        {verifyUrl && (
                          <a
                            href={verifyUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-ochre" />
                            Verify credential
                          </a>
                        )}
                        {externalUrl && (
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                            <span className="truncate">{externalUrl}</span>
                          </a>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Collections assignment */}
                  {collections.length > 0 && (
                    <section className="space-y-2.5">
                      <h4 className="flex items-center gap-1.5 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        <FolderPlus className="h-3.5 w-3.5" />
                        Collections
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {collections.map((col) => {
                          const included = col.entryIds.includes(entry.id);
                          const accent = COLLECTION_ACCENTS[col.accent];
                          return (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => handleToggleCollection(col.id, col.name)}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                included
                                  ? `${accent.bg} ${accent.text} ${accent.border}`
                                  : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                              }`}
                            >
                              {included && <Check className="h-3 w-3" />}
                              {col.name}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-border bg-surface-muted/30 px-6 py-3.5 pb-[max(env(safe-area-inset-bottom),0.875rem)]">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditEntry(entry)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit details
                  </Button>
                  <Button variant="ghost" size="sm" onClick={closeEntryDetail}>
                    Done
                  </Button>
                </div>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete archive entry?"
        description={
          entry
            ? `"${entry.title}" will be permanently removed from your local archive and any collections referencing it.`
            : 'This entry will be permanently removed.'
        }
        confirmLabel="Delete entry"
        onConfirm={handleDelete}
      />
    </>
  );
}
