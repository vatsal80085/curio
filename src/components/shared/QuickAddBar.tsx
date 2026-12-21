import { useState } from 'react';
import { Layers, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { addEntry } from '@/db/database';
import type { Category, EntryStatus } from '@/types/archive';
import { parseBulkTitles } from '@/utils/bulkParse';
import { CATEGORY_MAP, STATUS_OPTIONS, isMediaCategory } from '@/utils/categories';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface QuickAddBarProps {
  categories: Category[];
  defaultCategory: Category;
  defaultStatus?: EntryStatus;
  placeholder?: string;
}

export function QuickAddBar({
  categories,
  defaultCategory,
  defaultStatus = 'completed',
  placeholder,
}: QuickAddBarProps) {
  const { openQuickCapture } = useApp();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [status, setStatus] = useState<EntryStatus>(defaultStatus);
  const [saving, setSaving] = useState(false);

  const media = isMediaCategory(category);
  const meta = CATEGORY_MAP[category];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = title.trim();
    if (!raw) return;

    // Optional year extraction when typing e.g. "Arrival (2016)" inline for media
    const parsed = parseBulkTitles(raw, { splitCommas: false, extractYear: media });
    const first = parsed.items[0];
    if (!first) return;

    setSaving(true);
    try {
      await addEntry({
        title: first.title,
        category,
        status,
        releaseYear: first.releaseYear,
        tags: [],
      });
      setTitle('');
      toast.success(`Added "${first.title}".`);
    } catch {
      toast.error('Could not add entry.');
    } finally {
      setSaving(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (text && text.includes('\n')) {
      const check = parseBulkTitles(text, { splitCommas: false, extractYear: media });
      if (check.items.length > 1) {
        e.preventDefault();
        openQuickCapture({
          mode: 'batch',
          category,
          status,
          initialBatchText: text,
        });
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="editorial-card flex flex-col gap-2 rounded-xl p-2 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 pl-2">
        <Plus className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onPaste={handlePaste}
          placeholder={
            placeholder ||
            `Add a ${meta.singular.toLowerCase()} by name (or paste multiple lines)...`
          }
          className="h-10 sm:h-9 min-w-0 flex-1 bg-transparent text-base sm:text-sm text-ink placeholder:text-ink-muted focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
        {categories.length > 1 && (
          <div className="flex-1 min-w-[125px] sm:flex-none sm:w-[140px]">
            <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
              <SelectTrigger className="h-8 border-border/80 bg-surface-muted/50 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {CATEGORY_MAP[cat].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex-1 min-w-[115px] sm:flex-none sm:w-[126px]">
          <Select value={status} onValueChange={(v) => setStatus(v as EntryStatus)}>
            <SelectTrigger className="h-8 border-border/80 bg-surface-muted/50 text-xs">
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

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs text-ink-secondary hover:text-ink"
          onClick={() =>
            openQuickCapture({
              mode: 'batch',
              category,
              status,
              initialBatchText: title.trim() || undefined,
            })
          }
          title="Paste multiple names at once"
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Add many</span>
        </Button>

        <Button
          type="submit"
          size="sm"
          disabled={saving || !title.trim()}
          className="h-8 px-3 text-xs"
        >
          Add
        </Button>
      </div>
    </form>
  );
}
