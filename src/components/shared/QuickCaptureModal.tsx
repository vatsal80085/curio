import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Layers,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { useEntries } from '@/hooks/useArchiveData';
import { addEntriesBulk, addEntry } from '@/db/database';
import type { Category, EntryStatus } from '@/types/archive';
import {
  CATEGORIES,
  CATEGORY_MAP,
  STATUS_OPTIONS,
  isLearningCategory,
  isMediaCategory,
} from '@/utils/categories';
import { parseBulkTitles } from '@/utils/bulkParse';
import { parseTags } from '@/utils/cn';
import { todayIso } from '@/utils/dates';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RatingInput } from '@/components/shared/RatingDots';

const LAST_CATEGORY_KEY = 'curio-last-category';
const LAST_STATUS_KEY = 'curio-last-status';

function readStoredCategory(): Category {
  try {
    const val = localStorage.getItem(LAST_CATEGORY_KEY) as Category | null;
    if (val && CATEGORY_MAP[val]) return val;
  } catch {
    // ignore storage errors
  }
  return 'movie';
}

function readStoredStatus(): EntryStatus {
  try {
    const val = localStorage.getItem(LAST_STATUS_KEY) as EntryStatus | null;
    if (val && ['planned', 'in_progress', 'completed', 'dropped'].includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return 'completed';
}

export function QuickCaptureModal() {
  const { quickCaptureOpen, quickCaptureDefaults, closeQuickCapture } = useApp();
  const { entries } = useEntries();

  const titleRef = useRef<HTMLInputElement>(null);
  const batchRef = useRef<HTMLTextAreaElement>(null);

  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [category, setCategory] = useState<Category>(readStoredCategory);
  const [additionalCategories, setAdditionalCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<EntryStatus>(readStoredStatus);

  // Single-item fields
  const [title, setTitle] = useState('');
  const [keepOpen, setKeepOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [platform, setPlatform] = useState('');
  const [date, setDate] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [issuer, setIssuer] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [credentialId, setCredentialId] = useState('');
  const [url, setUrl] = useState('');
  const [genre, setGenre] = useState('');
  const [releaseYear, setReleaseYear] = useState('');
  const [rating, setRating] = useState<number | undefined>(undefined);
  const [sessionCount, setSessionCount] = useState(0);

  // Batch fields
  const [batchText, setBatchText] = useState('');
  const [splitCommas, setSplitCommas] = useState(false);
  const [extractYear, setExtractYear] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [removedKeys, setRemovedKeys] = useState<Set<string>>(new Set());
  const [showShared, setShowShared] = useState(false);
  const [sharedPlatform, setSharedPlatform] = useState('');
  const [sharedTagsText, setSharedTagsText] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!quickCaptureOpen) return;
    const nextMode = quickCaptureDefaults.mode ?? 'single';
    const nextCat = quickCaptureDefaults.category ?? readStoredCategory();
    const nextStatus = quickCaptureDefaults.status ?? readStoredStatus();

    setMode(nextMode);
    setCategory(nextCat);
    setAdditionalCategories([]);
    setStatus(nextStatus);
    setTitle('');
    setPlatform(quickCaptureDefaults.platform ?? '');
    setDate('');
    setTagsText('');
    setNotes('');
    setIssuer('');
    setSkillsText('');
    setCredentialId('');
    setUrl('');
    setGenre('');
    setReleaseYear('');
    setRating(undefined);
    setShowDetails(false);
    setSessionCount(0);

    setBatchText(quickCaptureDefaults.initialBatchText ?? '');
    setSplitCommas(false);
    setExtractYear(isMediaCategory(nextCat));
    setSkipDuplicates(true);
    setRemovedKeys(new Set());
    setShowShared(false);
    setSharedPlatform(quickCaptureDefaults.platform ?? '');
    setSharedTagsText('');

    setTimeout(() => {
      if (nextMode === 'batch') {
        batchRef.current?.focus();
      } else {
        titleRef.current?.focus();
      }
    }, 40);
  }, [quickCaptureOpen, quickCaptureDefaults]);

  const handleCategoryChange = (next: Category) => {
    setCategory(next);
    setAdditionalCategories((prev) => prev.filter((c) => c !== next));
    setExtractYear(isMediaCategory(next));
    try {
      localStorage.setItem(LAST_CATEGORY_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleStatusChange = (next: EntryStatus) => {
    setStatus(next);
    try {
      localStorage.setItem(LAST_STATUS_KEY, next);
    } catch {
      // ignore
    }
  };

  const media = isMediaCategory(category);
  const learning = isLearningCategory(category);
  const catMeta = CATEGORY_MAP[category];

  // Existing titles for duplicate checking in the selected category
  const existingTitlesSet = useMemo(() => {
    const s = new Set<string>();
    for (const e of entries) {
      if (e.category === category) {
        s.add(e.title.trim().toLowerCase());
      }
    }
    return s;
  }, [entries, category]);

  const parsedBatch = useMemo(
    () =>
      parseBulkTitles(batchText, {
        splitCommas,
        extractYear: media && extractYear,
      }),
    [batchText, splitCommas, extractYear, media]
  );

  const previewItems = useMemo(() => {
    return parsedBatch.items
      .filter((item) => !removedKeys.has(item.key))
      .map((item) => ({
        ...item,
        isDuplicate: existingTitlesSet.has(item.title.toLowerCase()),
      }));
  }, [parsedBatch.items, removedKeys, existingTitlesSet]);

  const itemsToCreate = useMemo(
    () => (skipDuplicates ? previewItems.filter((i) => !i.isDuplicate) : previewItems),
    [previewItems, skipDuplicates]
  );

  const duplicateCount = previewItems.filter((i) => i.isDuplicate).length;

  const handleSingleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      titleRef.current?.focus();
      toast.error('Please enter a title.');
      return;
    }

    setSubmitting(true);
    try {
      const parsedYear = releaseYear ? Number.parseInt(releaseYear, 10) : undefined;
      const effectiveDate = date || undefined;
      const cleanedAdditional = additionalCategories.filter((c) => c !== category);
      await addEntry({
        title: cleanTitle,
        category,
        additionalCategories: cleanedAdditional.length > 0 ? cleanedAdditional : undefined,
        status,
        platform: platform.trim() || undefined,
        issuer: issuer.trim() || undefined,
        skills: skillsText.trim() ? parseTags(skillsText) : undefined,
        credentialId: credentialId.trim() || undefined,
        url: url.trim() || undefined,
        genre: genre.trim() || undefined,
        releaseYear:
          parsedYear && !Number.isNaN(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
            ? parsedYear
            : undefined,
        rating,
        startDate:
          effectiveDate && (status === 'in_progress' || status === 'planned')
            ? effectiveDate
            : undefined,
        completionDate:
          effectiveDate && status === 'completed' ? effectiveDate : undefined,
        notes: notes.trim() || undefined,
        tags: parseTags(tagsText),
      });

      if (keepOpen) {
        setSessionCount((c) => c + 1);
        setTitle('');
        setNotes('');
        setCredentialId('');
        setUrl('');
        setReleaseYear('');
        setRating(undefined);
        toast.success(`Added "${cleanTitle}".`);
        setTimeout(() => titleRef.current?.focus(), 20);
      } else {
        toast.success(`Saved "${cleanTitle}" — add details anytime from your library.`);
        closeQuickCapture();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (itemsToCreate.length === 0) {
      toast.error('Paste at least one new title to add.');
      return;
    }

    setSubmitting(true);
    try {
      const sharedTags = parseTags(sharedTagsText);
      const sharedPlat = sharedPlatform.trim() || undefined;

      const cleanedAdditional = additionalCategories.filter((c) => c !== category);
      const created = await addEntriesBulk(
        itemsToCreate.map((item) => ({
          title: item.title,
          category,
          additionalCategories: cleanedAdditional.length > 0 ? cleanedAdditional : undefined,
          status,
          releaseYear: item.releaseYear,
          platform: sharedPlat,
          tags: sharedTags,
        }))
      );

      const skippedMsg =
        skipDuplicates && duplicateCount > 0
          ? ` (${duplicateCount} existing skipped)`
          : '';
      toast.success(
        `Added ${created.length} ${created.length === 1 ? catMeta.singular.toLowerCase() : catMeta.label.toLowerCase()}${skippedMsg}.`
      );
      closeQuickCapture();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add entries.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSinglePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (text && text.includes('\n')) {
      const check = parseBulkTitles(text, { splitCommas: false, extractYear: media });
      if (check.items.length > 1) {
        e.preventDefault();
        setBatchText(text);
        setRemovedKeys(new Set());
        setMode('batch');
        toast.info(`Switched to Add many with ${check.items.length} titles.`);
        setTimeout(() => batchRef.current?.focus(), 40);
      }
    }
  };

  return (
    <Dialog open={quickCaptureOpen} onOpenChange={(open) => !open && closeQuickCapture()}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        {/* Header with Single / Batch mode switcher */}
        <DialogHeader className="border-b border-border px-6 pb-4 pt-5 space-y-3">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-2xl font-normal">Quick capture</DialogTitle>
              <DialogDescription>
                {mode === 'single'
                  ? 'Just drop a name now. Enrich details whenever you feel like it.'
                  : 'Paste a list of names — we will create a separate record for each.'}
              </DialogDescription>
            </div>
          </div>

          <div className="inline-flex w-fit items-center rounded-lg border border-border bg-surface-muted/70 p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('single');
                setTimeout(() => titleRef.current?.focus(), 30);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'single'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Single title
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('batch');
                setTimeout(() => batchRef.current?.focus(), 30);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'batch'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Add many
            </button>
          </div>
        </DialogHeader>

        {mode === 'single' ? (
          <form
            onSubmit={handleSingleSubmit}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleSingleSubmit();
              }
            }}
          >
            <div className="space-y-4 px-6 py-5">
              {/* Name input — primary focus */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="qc-title">Title *</Label>
                  {sessionCount > 0 && (
                    <span className="text-[11px] font-medium text-accent">
                      {sessionCount} added this session
                    </span>
                  )}
                </div>
                <Input
                  ref={titleRef}
                  id="qc-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onPaste={handleSinglePaste}
                  placeholder={
                    media
                      ? 'Type a title (or paste multiple lines)...'
                      : learning
                        ? 'e.g. AWS Cloud Practitioner'
                        : 'Type a name and press Enter...'
                  }
                  className="h-11 text-[16px] font-medium"
                  required
                />
              </div>

              {/* Compact Category + Status row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qc-category">Category</Label>
                  <Select
                    value={category}
                    onValueChange={(val) => handleCategoryChange(val as Category)}
                  >
                    <SelectTrigger id="qc-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        return (
                          <SelectItem key={cat.value} value={cat.value}>
                            <span className="flex items-center gap-2">
                              <Icon className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.7} />
                              {cat.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="qc-status">Status</Label>
                  <Select
                    value={status}
                    onValueChange={(val) => handleStatusChange(val as EntryStatus)}
                  >
                    <SelectTrigger id="qc-status">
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

              {/* Collapsed optional details toggle */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowDetails((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink cursor-pointer"
                >
                  {showDetails ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {showDetails ? 'Hide optional details' : 'Add details (optional)'}
                </button>

                {showDetails && (
                  <div className="mt-3 space-y-3 rounded-lg border border-border bg-surface-muted/35 p-4 animate-curio-in">
                    <div className="space-y-1.5">
                      <Label>Also in categories</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.filter((c) => c.value !== category).map((cat) => {
                          const active = additionalCategories.includes(cat.value);
                          return (
                            <button
                              key={cat.value}
                              type="button"
                              onClick={() =>
                                setAdditionalCategories((prev) =>
                                  active ? prev.filter((c) => c !== cat.value) : [...prev, cat.value]
                                )
                              }
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-accent/35 bg-accent-soft text-accent'
                                  : 'border-border bg-surface text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {cat.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="qc-platform">Platform / Source</Label>
                        <Input
                          id="qc-platform"
                          value={platform}
                          onChange={(e) => setPlatform(e.target.value)}
                          placeholder={
                            media
                              ? 'e.g. Cinema, MUBI, Netflix'
                              : learning
                                ? 'e.g. Cisco, AWS, Kaggle'
                                : 'e.g. Book, Blog, Life'
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="qc-date">
                            {status === 'completed' ? 'Date completed' : 'Date'}
                          </Label>
                          <button
                            type="button"
                            onClick={() => setDate(todayIso())}
                            className="text-[11px] text-accent hover:underline cursor-pointer"
                          >
                            Today
                          </button>
                        </div>
                        <Input
                          id="qc-date"
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                        />
                      </div>
                    </div>

                    {learning && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="qc-issuer">Issuing organisation</Label>
                          <Input
                            id="qc-issuer"
                            value={issuer}
                            onChange={(e) => setIssuer(e.target.value)}
                            placeholder="e.g. Cisco, AWS, ServiceNow"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="qc-cred">Credential ID</Label>
                          <Input
                            id="qc-cred"
                            value={credentialId}
                            onChange={(e) => setCredentialId(e.target.value)}
                            placeholder="Optional"
                            className="font-mono text-xs"
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label htmlFor="qc-skills">Skills acquired</Label>
                          <Input
                            id="qc-skills"
                            value={skillsText}
                            onChange={(e) => setSkillsText(e.target.value)}
                            placeholder="e.g. Networking, IAM, Python"
                          />
                        </div>
                      </div>
                    )}

                    {media && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="qc-genre">Genre</Label>
                          <Input
                            id="qc-genre"
                            value={genre}
                            onChange={(e) => setGenre(e.target.value)}
                            placeholder="e.g. Drama, Sci-Fi"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="qc-year">Release year</Label>
                          <Input
                            id="qc-year"
                            type="number"
                            min={1880}
                            max={2100}
                            value={releaseYear}
                            onChange={(e) => setReleaseYear(e.target.value)}
                            placeholder="e.g. 2024"
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label>Personal rating</Label>
                          <div>
                            <RatingInput value={rating} onChange={setRating} />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="qc-tags">Tags (comma separated)</Label>
                      <Input
                        id="qc-tags"
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                        placeholder="e.g. cloud, rewatch, 2026"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="qc-notes">Notes</Label>
                      <Textarea
                        id="qc-notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="One sentence to remember this by..."
                        className="min-h-[64px]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="qc-url">External URL</Label>
                      <Input
                        id="qc-url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-muted/35 px-6 py-3.5">
              <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepOpen}
                  onChange={(e) => setKeepOpen(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)] cursor-pointer"
                />
                Keep open to add more
              </label>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={closeQuickCapture}>
                  {sessionCount > 0 ? 'Done' : 'Cancel'}
                </Button>
                <Button type="submit" disabled={submitting}>
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Saving...' : 'Save'}
                  <CornerDownLeft className="hidden h-3 w-3 opacity-70 sm:inline" />
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleBatchSubmit}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleBatchSubmit();
              }
            }}
          >
            <div className="space-y-4 px-6 py-5">
              {/* Category + Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qb-category">Category for all items</Label>
                  <Select
                    value={category}
                    onValueChange={(val) => handleCategoryChange(val as Category)}
                  >
                    <SelectTrigger id="qb-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        return (
                          <SelectItem key={cat.value} value={cat.value}>
                            <span className="flex items-center gap-2">
                              <Icon className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.7} />
                              {cat.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="qb-status">Default status</Label>
                  <Select
                    value={status}
                    onValueChange={(val) => handleStatusChange(val as EntryStatus)}
                  >
                    <SelectTrigger id="qb-status">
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

              {/* Multi-title textarea */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="qb-text">
                    {catMeta.label} list (one per line)
                  </Label>
                  {batchText && (
                    <button
                      type="button"
                      onClick={() => {
                        setBatchText('');
                        setRemovedKeys(new Set());
                      }}
                      className="text-[11px] text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <Textarea
                  ref={batchRef}
                  id="qb-text"
                  value={batchText}
                  onChange={(e) => {
                    setBatchText(e.target.value);
                    if (removedKeys.size > 0) setRemovedKeys(new Set());
                  }}
                  placeholder={
                    media
                      ? 'Inception (2010)\nInterstellar (2014)\nPast Lives\nThe Good, the Bad and the Ugly'
                      : 'Intro to SQL\nPython for Data Analysis\nNetworking Basics'
                  }
                  className="min-h-[140px] font-sans text-sm leading-relaxed"
                />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11.5px] text-ink-secondary">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={splitCommas}
                      onChange={(e) => setSplitCommas(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)] cursor-pointer"
                    />
                    Also split by comma
                  </label>
                  {media && (
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={extractYear}
                        onChange={(e) => setExtractYear(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)] cursor-pointer"
                      />
                      Detect (year)
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)] cursor-pointer"
                    />
                    Skip already archived
                  </label>
                </div>
                <p className="text-[11px] text-ink-muted">
                  Bullet points (<code className="font-mono">-</code>, <code className="font-mono">*</code>) and numbered lists (<code className="font-mono">1.</code>) are stripped automatically.
                </p>
              </div>

              {/* Live preview */}
              {previewItems.length > 0 && (
                <div className="space-y-2 rounded-lg border border-border bg-bg/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-ink">
                      {itemsToCreate.length} ready to add
                      {duplicateCount > 0 && (
                        <span className="ml-1.5 font-normal text-ochre">
                          · {duplicateCount} already in {catMeta.label}
                        </span>
                      )}
                      {parsedBatch.intraBatchDuplicates > 0 && (
                        <span className="ml-1.5 font-normal text-ink-muted">
                          · {parsedBatch.intraBatchDuplicates} repeated line
                          {parsedBatch.intraBatchDuplicates === 1 ? '' : 's'} merged
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pt-0.5">
                    {previewItems.slice(0, 60).map((item) => {
                      const dimmed = skipDuplicates && item.isDuplicate;
                      return (
                        <span
                          key={item.key}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${
                            dimmed
                              ? 'border-dashed border-ochre/40 bg-ochre-soft/45 text-ink-muted line-through'
                              : 'border-border bg-surface text-ink'
                          }`}
                        >
                          <span className="max-w-[190px] truncate">{item.title}</span>
                          {item.releaseYear && (
                            <span className="font-mono text-[10px] text-ink-muted">
                              {item.releaseYear}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setRemovedKeys((prev) => {
                                const next = new Set(prev);
                                next.add(item.key);
                                return next;
                              })
                            }
                            className="ml-0.5 text-ink-muted hover:text-danger cursor-pointer"
                            aria-label={`Remove ${item.title}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })}
                    {previewItems.length > 60 && (
                      <span className="px-1.5 py-0.5 text-xs text-ink-muted">
                        +{previewItems.length - 60} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Optional shared fields */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowShared((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink cursor-pointer"
                >
                  {showShared ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {showShared ? 'Hide shared details' : 'Apply shared platform or tags (optional)'}
                </button>

                {showShared && (
                  <div className="mt-2.5 space-y-3 rounded-lg border border-border bg-surface-muted/35 p-3.5 animate-curio-in">
                    <div className="space-y-1.5">
                      <Label>Also in categories (applies to all)</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.filter((c) => c.value !== category).map((cat) => {
                          const active = additionalCategories.includes(cat.value);
                          return (
                            <button
                              key={cat.value}
                              type="button"
                              onClick={() =>
                                setAdditionalCategories((prev) =>
                                  active ? prev.filter((c) => c !== cat.value) : [...prev, cat.value]
                                )
                              }
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-accent/35 bg-accent-soft text-accent'
                                  : 'border-border bg-surface text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {cat.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="qb-platform">Platform / Source</Label>
                      <Input
                        id="qb-platform"
                        value={sharedPlatform}
                        onChange={(e) => setSharedPlatform(e.target.value)}
                        placeholder={media ? 'e.g. Netflix, Letterboxd import' : 'e.g. Coursera, Kaggle'}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="qb-tags">Tags (comma separated)</Label>
                      <Input
                        id="qb-tags"
                        value={sharedTagsText}
                        onChange={(e) => setSharedTagsText(e.target.value)}
                        placeholder="e.g. backlog, 2025"
                      />
                    </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-surface-muted/35 px-6 py-3.5">
              <span className="hidden items-center gap-1.5 text-[11px] text-ink-muted sm:inline-flex">
                <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                  ⌘↵
                </kbd>
                to add all
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={closeQuickCapture}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting || itemsToCreate.length === 0}>
                  <Layers className="h-4 w-4" />
                  {submitting
                    ? 'Adding...'
                    : itemsToCreate.length === 0
                      ? 'Add items'
                      : `Add ${itemsToCreate.length} ${
                          itemsToCreate.length === 1
                            ? catMeta.singular.toLowerCase()
                            : catMeta.label.toLowerCase()
                        }`}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
