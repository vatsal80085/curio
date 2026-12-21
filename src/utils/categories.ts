import {
  Award,
  BookOpen,
  Clapperboard,
  Compass,
  FileText,
  Film,
  GraduationCap,
  MoreHorizontal,
  Sparkles,
  Tv,
  type LucideIcon,
} from 'lucide-react';
import type { Category, CollectionAccent, EntryStatus } from '@/types/archive';

export interface CategoryMeta {
  value: Category;
  label: string;
  singular: string;
  shortLabel: string;
  group: 'media' | 'learning' | 'reading' | 'life';
  icon: LucideIcon;
  toneClass: string;
  softBgClass: string;
  dotColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    value: 'movie',
    label: 'Movies',
    singular: 'Movie',
    shortLabel: 'Movie',
    group: 'media',
    icon: Film,
    toneClass: 'text-slate',
    softBgClass: 'bg-slate-soft text-slate',
    dotColor: 'bg-slate',
  },
  {
    value: 'web_series',
    label: 'Web Series',
    singular: 'Web Series',
    shortLabel: 'Series',
    group: 'media',
    icon: Tv,
    toneClass: 'text-slate',
    softBgClass: 'bg-slate-soft text-slate',
    dotColor: 'bg-slate',
  },
  {
    value: 'documentary',
    label: 'Documentaries',
    singular: 'Documentary',
    shortLabel: 'Doc',
    group: 'media',
    icon: Clapperboard,
    toneClass: 'text-slate',
    softBgClass: 'bg-slate-soft text-slate',
    dotColor: 'bg-slate',
  },
  {
    value: 'animated',
    label: 'Animated Movies & Shows',
    singular: 'Animated',
    shortLabel: 'Animated',
    group: 'media',
    icon: Sparkles,
    toneClass: 'text-slate',
    softBgClass: 'bg-slate-soft text-slate',
    dotColor: 'bg-slate',
  },
  {
    value: 'course',
    label: 'Courses',
    singular: 'Course',
    shortLabel: 'Course',
    group: 'learning',
    icon: GraduationCap,
    toneClass: 'text-accent',
    softBgClass: 'bg-accent-soft text-accent',
    dotColor: 'bg-accent',
  },
  {
    value: 'certification',
    label: 'Certifications',
    singular: 'Certification',
    shortLabel: 'Cert',
    group: 'learning',
    icon: Award,
    toneClass: 'text-ochre',
    softBgClass: 'bg-ochre-soft text-ochre',
    dotColor: 'bg-ochre',
  },
  {
    value: 'book',
    label: 'Books',
    singular: 'Book',
    shortLabel: 'Book',
    group: 'reading',
    icon: BookOpen,
    toneClass: 'text-warm',
    softBgClass: 'bg-warm-soft text-warm',
    dotColor: 'bg-warm',
  },
  {
    value: 'article',
    label: 'Articles',
    singular: 'Article',
    shortLabel: 'Article',
    group: 'reading',
    icon: FileText,
    toneClass: 'text-warm',
    softBgClass: 'bg-warm-soft text-warm',
    dotColor: 'bg-warm',
  },
  {
    value: 'technical_exploration',
    label: 'Technical Explorations',
    singular: 'Technical Exploration',
    shortLabel: 'Exploration',
    group: 'learning',
    icon: Compass,
    toneClass: 'text-accent',
    softBgClass: 'bg-accent-soft text-accent',
    dotColor: 'bg-accent',
  },
  {
    value: 'personal_activity',
    label: 'Personal Activities',
    singular: 'Personal Activity',
    shortLabel: 'Activity',
    group: 'life',
    icon: Sparkles,
    toneClass: 'text-ink-secondary',
    softBgClass: 'bg-surface-muted text-ink-secondary',
    dotColor: 'bg-ink-secondary',
  },
  {
    value: 'other',
    label: 'Other',
    singular: 'Other',
    shortLabel: 'Other',
    group: 'life',
    icon: MoreHorizontal,
    toneClass: 'text-ink-muted',
    softBgClass: 'bg-surface-muted text-ink-secondary',
    dotColor: 'bg-ink-muted',
  },
];

export const CATEGORY_MAP: Record<Category, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c])
) as Record<Category, CategoryMeta>;

export const MEDIA_CATEGORIES: Category[] = ['movie', 'web_series', 'documentary', 'animated'];
export const LEARNING_CATEGORIES: Category[] = [
  'certification',
  'course',
  'book',
  'technical_exploration',
];

export function isMediaCategory(category: Category): boolean {
  return MEDIA_CATEGORIES.includes(category);
}

export function isLearningCategory(category: Category): boolean {
  return category === 'certification' || category === 'course';
}

export function getEntryCategories(entry: {
  category: Category;
  additionalCategories?: Category[];
}): Category[] {
  const seen = new Set<Category>([entry.category]);
  if (entry.additionalCategories) {
    for (const cat of entry.additionalCategories) {
      seen.add(cat);
    }
  }
  return Array.from(seen);
}

export function entryHasCategory(
  entry: { category: Category; additionalCategories?: Category[] },
  category: Category
): boolean {
  return (
    entry.category === category ||
    Boolean(entry.additionalCategories?.includes(category))
  );
}

export function entryHasAnyCategory(
  entry: { category: Category; additionalCategories?: Category[] },
  categories: Category[]
): boolean {
  return categories.some((cat) => entryHasCategory(entry, cat));
}

export function getStatusLabel(status: EntryStatus, category?: Category): string {
  if (category && isMediaCategory(category)) {
    switch (status) {
      case 'planned':
        return 'Want to Watch';
      case 'in_progress':
        return 'Watching';
      case 'completed':
        return 'Watched';
      case 'dropped':
        return 'Dropped';
    }
  }
  switch (status) {
    case 'planned':
      return 'Planned';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    case 'dropped':
      return 'Dropped';
  }
}

export const STATUS_OPTIONS: { value: EntryStatus; label: string; mediaLabel: string }[] = [
  { value: 'planned', label: 'Planned', mediaLabel: 'Want to Watch' },
  { value: 'in_progress', label: 'In Progress', mediaLabel: 'Watching' },
  { value: 'completed', label: 'Completed', mediaLabel: 'Watched' },
  { value: 'dropped', label: 'Dropped', mediaLabel: 'Dropped' },
];

export function getStatusBadgeClass(status: EntryStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-accent-soft text-accent border border-accent/20';
    case 'in_progress':
      return 'bg-ochre-soft text-ochre border border-ochre/20';
    case 'planned':
      return 'bg-surface-muted text-ink-secondary border border-border';
    case 'dropped':
      return 'bg-danger-soft text-danger border border-danger/20';
  }
}

export const COLLECTION_ACCENTS: Record<
  CollectionAccent,
  { label: string; swatch: string; border: string; bg: string; text: string }
> = {
  olive: {
    label: 'Olive',
    swatch: 'bg-accent',
    border: 'border-accent/25',
    bg: 'bg-accent-soft',
    text: 'text-accent',
  },
  warm: {
    label: 'Umber',
    swatch: 'bg-warm',
    border: 'border-warm/25',
    bg: 'bg-warm-soft',
    text: 'text-warm',
  },
  slate: {
    label: 'Slate',
    swatch: 'bg-slate',
    border: 'border-slate/25',
    bg: 'bg-slate-soft',
    text: 'text-slate',
  },
  ochre: {
    label: 'Brass',
    swatch: 'bg-ochre',
    border: 'border-ochre/25',
    bg: 'bg-ochre-soft',
    text: 'text-ochre',
  },
  stone: {
    label: 'Stone',
    swatch: 'bg-ink-secondary',
    border: 'border-border-strong',
    bg: 'bg-surface-muted',
    text: 'text-ink-secondary',
  },
};
