import { useEffect, useState } from 'react';
import { Paperclip, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { addEntry, updateEntry } from '@/db/database';
import type { ArchiveEntry, Category, EntryStatus } from '@/types/archive';
import {
  CATEGORIES,
  STATUS_OPTIONS,
  isLearningCategory,
  isMediaCategory,
} from '@/utils/categories';
import { formatTags, parseTags } from '@/utils/cn';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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

interface EntryFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: ArchiveEntry | null;
  defaultCategory?: Category;
  onSaved?: (savedId?: string) => void;
}

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024; // 2MB local IndexedDB friendly

export function EntryFormModal({
  open,
  onOpenChange,
  entry,
  defaultCategory = 'personal_activity',
  onSaved,
}: EntryFormModalProps) {
  const isEditing = !!entry;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [additionalCategories, setAdditionalCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<EntryStatus>('planned');
  const [platform, setPlatform] = useState('');
  const [issuer, setIssuer] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [credentialId, setCredentialId] = useState('');
  const [credentialUrl, setCredentialUrl] = useState('');
  const [certificateFileName, setCertificateFileName] = useState<string | undefined>();
  const [certificateDataUrl, setCertificateDataUrl] = useState<string | undefined>();
  const [genre, setGenre] = useState('');
  const [releaseYear, setReleaseYear] = useState('');
  const [rating, setRating] = useState<number | undefined>();
  const [startDate, setStartDate] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [url, setUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (entry) {
      setTitle(entry.title);
      setCategory(entry.category);
      setAdditionalCategories(entry.additionalCategories || []);
      setStatus(entry.status);
      setPlatform(entry.platform || '');
      setIssuer(entry.issuer || '');
      setSkillsText(entry.skills ? formatTags(entry.skills) : '');
      setCredentialId(entry.credentialId || '');
      setCredentialUrl(entry.credentialUrl || '');
      setCertificateFileName(entry.certificateFileName);
      setCertificateDataUrl(entry.certificateDataUrl);
      setGenre(entry.genre || '');
      setReleaseYear(entry.releaseYear ? String(entry.releaseYear) : '');
      setRating(entry.rating);
      setStartDate(entry.startDate || '');
      setCompletionDate(entry.completionDate || '');
      setDescription(entry.description || '');
      setNotes(entry.notes || '');
      setTagsText(formatTags(entry.tags || []));
      setUrl(entry.url || '');
      setImageUrl(entry.imageUrl || '');
    } else {
      setTitle('');
      setCategory(defaultCategory);
      setAdditionalCategories([]);
      setStatus('planned');
      setPlatform('');
      setIssuer('');
      setSkillsText('');
      setCredentialId('');
      setCredentialUrl('');
      setCertificateFileName(undefined);
      setCertificateDataUrl(undefined);
      setGenre('');
      setReleaseYear('');
      setRating(undefined);
      setStartDate('');
      setCompletionDate('');
      setDescription('');
      setNotes('');
      setTagsText('');
      setUrl('');
      setImageUrl('');
    }
  }, [open, entry, defaultCategory]);

  const media = isMediaCategory(category);
  const learning = isLearningCategory(category);

  const handleCertificateFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setCertificateFileName(file.name);
      setCertificateDataUrl(undefined);
      toast.info('File reference saved. Files larger than 2 MB are stored as a filename reference only to keep offline storage nimble.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCertificateFileName(file.name);
        setCertificateDataUrl(reader.result);
        toast.success(`Attached "${file.name}" locally.`);
      }
    };
    reader.onerror = () => toast.error('Could not read the selected file.');
    reader.readAsDataURL(file);
  };

  const handlePosterFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error('Please pick an image smaller than 2 MB for offline storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        toast.success('Cover image saved locally.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      toast.error('Title is required.');
      return;
    }
    const parsedYear = releaseYear ? Number.parseInt(releaseYear, 10) : undefined;
    const cleanedAdditional = additionalCategories.filter((c) => c !== category);
    const payload = {
      title: cleanTitle,
      category,
      additionalCategories: cleanedAdditional.length > 0 ? cleanedAdditional : undefined,
      status,
      platform: platform.trim() || undefined,
      issuer: issuer.trim() || undefined,
      skills: skillsText.trim() ? parseTags(skillsText) : undefined,
      credentialId: credentialId.trim() || undefined,
      credentialUrl: credentialUrl.trim() || undefined,
      certificateFileName,
      certificateDataUrl,
      genre: genre.trim() || undefined,
      releaseYear:
        parsedYear && !Number.isNaN(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
          ? parsedYear
          : undefined,
      rating,
      startDate: startDate || undefined,
      completionDate: completionDate || undefined,
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      tags: parseTags(tagsText),
      url: url.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
    };

    setSaving(true);
    try {
      if (entry) {
        await updateEntry(entry.id, payload);
        toast.success('Entry updated.');
        onSaved?.(entry.id);
      } else {
        const created = await addEntry(payload);
        toast.success('Entry added to archive.');
        onSaved?.(created.id);
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit archive entry' : 'Add archive entry'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update any details you would like to keep alongside this record.'
              : 'All fields are optional except the title and category.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ef-title">Title *</Label>
              <Input
                id="ef-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Enter a title"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    const next = v as Category;
                    setCategory(next);
                    setAdditionalCategories((prev) => prev.filter((c) => c !== next));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as EntryStatus)}>
                  <SelectTrigger>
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

              <div className="space-y-1.5">
                <Label htmlFor="ef-platform">Platform / Source</Label>
                <Input
                  id="ef-platform"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  placeholder="e.g. Cisco, Coursera, Netflix"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Also in categories (optional)</Label>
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
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-accent/35 bg-accent-soft text-accent'
                          : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ef-start">Start date</Label>
                <Input
                  id="ef-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ef-complete">
                  {media ? 'Date watched' : 'Completion date'}
                </Label>
                <Input
                  id="ef-complete"
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {learning && (
            <div className="space-y-3.5 rounded-lg border border-border bg-surface-muted/35 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                Learning & Credential Details
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ef-issuer">Issuing organisation</Label>
                  <Input
                    id="ef-issuer"
                    value={issuer}
                    onChange={(e) => setIssuer(e.target.value)}
                    placeholder="e.g. Cisco, AWS, ServiceNow, Kaggle"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ef-cred-id">Credential ID</Label>
                  <Input
                    id="ef-cred-id"
                    value={credentialId}
                    onChange={(e) => setCredentialId(e.target.value)}
                    placeholder="Optional credential identifier"
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ef-cred-url">Credential verification URL</Label>
                  <Input
                    id="ef-cred-url"
                    value={credentialUrl}
                    onChange={(e) => setCredentialUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ef-skills">Skills acquired (comma separated)</Label>
                  <Input
                    id="ef-skills"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="e.g. Networking, Cloud IAM, SQL"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Certificate file attachment (local)</Label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-muted">
                      <Upload className="h-3.5 w-3.5 text-ink-muted" />
                      {certificateFileName ? 'Replace file' : 'Attach certificate'}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="sr-only"
                        onChange={(e) => handleCertificateFile(e.target.files?.[0])}
                      />
                    </label>
                    {certificateFileName && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-ink-secondary">
                        <Paperclip className="h-3 w-3" />
                        <span className="max-w-[200px] truncate">{certificateFileName}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCertificateFileName(undefined);
                            setCertificateDataUrl(undefined);
                          }}
                          className="ml-1 text-ink-muted hover:text-danger cursor-pointer"
                          aria-label="Remove attachment"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {media && (
            <div className="space-y-3.5 rounded-lg border border-border bg-surface-muted/35 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                Media Details
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ef-genre">Genre</Label>
                  <Input
                    id="ef-genre"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="e.g. Sci-Fi Drama, Mystery"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ef-year">Release year</Label>
                  <Input
                    id="ef-year"
                    type="number"
                    min={1880}
                    max={2100}
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    placeholder="2024"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Personal rating</Label>
                <div>
                  <RatingInput value={rating} onChange={setRating} />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="ef-desc">Short description</Label>
              <Textarea
                id="ef-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this about?"
                className="min-h-[68px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ef-notes">Personal notes & reflections</Label>
              <Textarea
                id="ef-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Thoughts, key takeaways, or why you want to remember this..."
                className="min-h-[88px]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ef-tags">Tags (comma separated)</Label>
                <Input
                  id="ef-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="networking, favorite, 2026"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ef-url">External URL</Label>
                <Input
                  id="ef-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ef-image">Poster / cover image URL or local file</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="ef-image"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={
                    imageUrl.startsWith('data:')
                      ? 'Local image attached'
                      : 'Optional image URL (fallback art works offline)'
                  }
                  className="flex-1"
                />
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted">
                  <Upload className="h-3.5 w-3.5 text-ink-muted" />
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handlePosterFile(e.target.files?.[0])}
                  />
                </label>
                {imageUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9"
                    onClick={() => setImageUrl('')}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add to archive'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
