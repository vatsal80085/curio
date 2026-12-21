export type Category =
  | 'movie'
  | 'web_series'
  | 'documentary'
  | 'animated'
  | 'course'
  | 'certification'
  | 'book'
  | 'article'
  | 'technical_exploration'
  | 'personal_activity'
  | 'other';

export type EntryStatus = 'planned' | 'in_progress' | 'completed' | 'dropped';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CollectionAccent = 'olive' | 'warm' | 'slate' | 'ochre' | 'stone';

export interface ArchiveEntry {
  id: string;
  title: string;
  /** Primary category */
  category: Category;
  /** Optional extra categories (e.g. a record that is both a course and certification) */
  additionalCategories?: Category[];
  status: EntryStatus;
  platform?: string;
  /** Issuing organisation for certifications / courses */
  issuer?: string;
  /** Acquired skills for courses / certifications */
  skills?: string[];
  credentialId?: string;
  credentialUrl?: string;
  certificateFileName?: string;
  /** Optional local data URL for small certificate files or images */
  certificateDataUrl?: string;
  /** Media-specific fields (Movies, Web Series, Documentaries) */
  genre?: string;
  releaseYear?: number;
  rating?: number;
  /** Dates in ISO YYYY-MM-DD format */
  startDate?: string;
  completionDate?: string;
  description?: string;
  notes?: string;
  tags: string[];
  url?: string;
  imageUrl?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  /** ISO YYYY-MM-DD */
  date: string;
  title?: string;
  didToday?: string;
  explored?: string;
  learned?: string;
  tomorrow?: string;
  thoughts?: string;
  mood?: string;
  tags: string[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  entryIds: string[];
  accent: CollectionAccent;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SettingRecord {
  key: string;
  value: string;
}

export interface CurioBackup {
  app: 'curio';
  version: number;
  exportedAt: string;
  entries: ArchiveEntry[];
  journal: JournalEntry[];
  collections: Collection[];
}
