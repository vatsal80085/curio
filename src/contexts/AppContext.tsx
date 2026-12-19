import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ArchiveEntry, Category, EntryStatus } from '@/types/archive';
import { getSetting, setSetting } from '@/db/database';

export interface QuickCaptureDefaults {
  category?: Category;
  status?: EntryStatus;
  platform?: string;
  mode?: 'single' | 'batch';
  initialBatchText?: string;
}

interface AppContextValue {
  quickCaptureOpen: boolean;
  quickCaptureDefaults: QuickCaptureDefaults;
  openQuickCapture: (defaults?: QuickCaptureDefaults) => void;
  closeQuickCapture: () => void;

  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  toggleSearch: () => void;

  selectedEntryId: string | null;
  openEntryDetail: (id: string) => void;
  closeEntryDetail: () => void;

  editingEntry: ArchiveEntry | null;
  openEditEntry: (entry: ArchiveEntry) => void;
  closeEditEntry: () => void;

  displayName: string;
  setDisplayName: (name: string) => Promise<void>;

  demoBannerDismissed: boolean;
  dismissDemoBanner: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [quickCaptureDefaults, setQuickCaptureDefaults] = useState<QuickCaptureDefaults>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<ArchiveEntry | null>(null);
  const [displayName, setDisplayNameState] = useState('');
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);

  useEffect(() => {
    getSetting('displayName').then((name) => {
      if (name) setDisplayNameState(name);
    });
    getSetting('demoBannerDismissed').then((val) => {
      if (val === 'true') setDemoBannerDismissed(true);
    });
  }, []);

  const openQuickCapture = useCallback((defaults: QuickCaptureDefaults = {}) => {
    setQuickCaptureDefaults(defaults);
    setQuickCaptureOpen(true);
  }, []);

  const closeQuickCapture = useCallback(() => {
    setQuickCaptureOpen(false);
  }, []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const toggleSearch = useCallback(() => setSearchOpen((prev) => !prev), []);

  const openEntryDetail = useCallback((id: string) => {
    setSelectedEntryId(id);
  }, []);

  const closeEntryDetail = useCallback(() => {
    setSelectedEntryId(null);
  }, []);

  const openEditEntry = useCallback((entry: ArchiveEntry) => {
    setSelectedEntryId(null);
    setEditingEntry(entry);
  }, []);

  const closeEditEntry = useCallback(() => {
    setEditingEntry(null);
  }, []);

  const setDisplayName = useCallback(async (name: string) => {
    const clean = name.trim();
    setDisplayNameState(clean);
    await setSetting('displayName', clean);
  }, []);

  const dismissDemoBanner = useCallback(() => {
    setDemoBannerDismissed(true);
    setSetting('demoBannerDismissed', 'true').catch(() => {});
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      quickCaptureOpen,
      quickCaptureDefaults,
      openQuickCapture,
      closeQuickCapture,
      searchOpen,
      openSearch,
      closeSearch,
      toggleSearch,
      selectedEntryId,
      openEntryDetail,
      closeEntryDetail,
      editingEntry,
      openEditEntry,
      closeEditEntry,
      displayName,
      setDisplayName,
      demoBannerDismissed,
      dismissDemoBanner,
    }),
    [
      quickCaptureOpen,
      quickCaptureDefaults,
      openQuickCapture,
      closeQuickCapture,
      searchOpen,
      openSearch,
      closeSearch,
      toggleSearch,
      selectedEntryId,
      openEntryDetail,
      closeEntryDetail,
      editingEntry,
      openEditEntry,
      closeEditEntry,
      displayName,
      setDisplayName,
      demoBannerDismissed,
      dismissDemoBanner,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
