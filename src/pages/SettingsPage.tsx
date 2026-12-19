import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Keyboard,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useArchiveStats } from '@/hooks/useArchiveData';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import {
  clearAllData,
  clearDemoData,
  exportArchiveJson,
  importArchiveJson,
  restoreDemoData,
  validateBackupJson,
  type DuplicateMode,
} from '@/db/database';
import type { ThemeMode } from '@/types/archive';
import { todayIso } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface PendingImport {
  fileName: string;
  rawText: string;
  entriesCount: number;
  journalCount: number;
  collectionsCount: number;
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { displayName, setDisplayName } = useApp();
  const { stats } = useArchiveStats();
  const { canInstall, isInstalled, isOnline, promptInstall } = usePwaInstall();

  const [nameInput, setNameInput] = useState(displayName);
  const [duplicateMode, setDuplicateMode] = useState<DuplicateMode>('skip');
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [importing, setImporting] = useState(false);
  const [storageInfo, setStorageInfo] = useState<string | null>(null);
  const [clearDemoOpen, setClearDemoOpen] = useState(false);
  const [clearAllOpen, setClearAllOpen] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          const usedMb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
          const quotaMb = est.quota ? Math.round(est.quota / (1024 * 1024)) : null;
          setStorageInfo(quotaMb ? `${usedMb} MB used of ~${quotaMb} MB available` : `${usedMb} MB used`);
        })
        .catch(() => {});
    }
  }, [stats.totalArchived, stats.journalCount]);

  const handleExport = async () => {
    try {
      const backup = await exportArchiveJson();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `curio-archive-${todayIso()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Archive exported as JSON.');
    } catch {
      toast.error('Failed to export archive.');
    }
  };

  const handlePickImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const rawText = await file.text();
      const validated = validateBackupJson(rawText);
      setPendingImport({
        fileName: file.name,
        rawText,
        entriesCount: validated.entries.length,
        journalCount: validated.journal.length,
        collectionsCount: validated.collections.length,
      });
    } catch (err) {
      setPendingImport(null);
      toast.error(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    setImporting(true);
    try {
      const summary = await importArchiveJson(pendingImport.rawText, duplicateMode);
      const added = summary.entriesAdded + summary.journalAdded + summary.collectionsAdded;
      const updated = summary.entriesUpdated + summary.journalUpdated + summary.collectionsUpdated;
      const skipped = summary.entriesSkipped + summary.journalSkipped + summary.collectionsSkipped;
      toast.success(
        `Import complete: ${added} added, ${updated} updated, ${skipped} skipped.`
      );
      setPendingImport(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDisplayName(nameInput);
    toast.success(nameInput.trim() ? `Greeting updated to "${nameInput.trim()}".` : 'Greeting name cleared.');
  };

  const handleClearDemo = async () => {
    const res = await clearDemoData();
    const total = res.entriesRemoved + res.journalRemoved + res.collectionsRemoved;
    toast.success(`Removed ${total} demo records.`);
  };

  const handleRestoreDemo = async () => {
    await restoreDemoData();
    toast.success('Demo records restored.');
  };

  const handleClearAll = async () => {
    await clearAllData();
    toast.success('All local records cleared.');
  };

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="border-b border-border pb-6 space-y-1">
        <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">Settings</h1>
        <p className="text-sm text-ink-secondary">
          Appearance, portable backups, offline storage, and preferences for your private archive.
        </p>
      </header>

      {/* Appearance */}
      <section className="editorial-card rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-ink">Appearance</h2>
          <p className="text-xs text-ink-secondary">
            Choose between warm editorial paper (light) or quiet ink charcoal (dark).
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={`flex flex-col items-center justify-center gap-2 rounded-lg border px-4 py-3.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={1.7} />
                {opt.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSaveName} className="pt-4 border-t border-border flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="st-name">Greeting name (optional)</Label>
            <Input
              id="st-name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Leave blank for a simple greeting"
            />
          </div>
          <Button type="submit" variant="outline">
            Save name
          </Button>
        </form>
      </section>

      {/* Data Backup: Export / Import */}
      <section className="editorial-card rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-ink">Export &amp; Import Backup</h2>
          <p className="text-xs text-ink-secondary">
            Everything in Curio stays inside your browser&apos;s IndexedDB. Keep periodic JSON backups for peace of mind or to move between devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export archive (.json)
          </Button>

          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-muted">
            <Upload className="h-4 w-4 text-ink-muted" />
            Import JSON backup
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                void handlePickImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {pendingImport && (
          <div className="rounded-lg border border-accent/30 bg-accent-soft/45 p-4 space-y-3.5 animate-curio-in">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">Ready to import: {pendingImport.fileName}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Found {pendingImport.entriesCount} archive entries, {pendingImport.journalCount} journal
                  notes, and {pendingImport.collectionsCount} collections.
                </p>
              </div>
              <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5 w-full sm:w-64">
                <Label>If duplicates are found</Label>
                <Select
                  value={duplicateMode}
                  onValueChange={(v) => setDuplicateMode(v as DuplicateMode)}
                >
                  <SelectTrigger className="h-9 text-xs bg-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Skip duplicates (safe)</SelectItem>
                    <SelectItem value="overwrite">Update existing records</SelectItem>
                    <SelectItem value="duplicate">Import as new copies</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingImport(null)}
                >
                  Cancel
                </Button>
                <Button size="sm" onClick={handleConfirmImport} disabled={importing}>
                  {importing ? 'Importing...' : 'Confirm import'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Offline & Storage Status */}
      <section className="editorial-card rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-ink">Offline &amp; Storage</h2>
          <p className="text-xs text-ink-secondary">
            Curio works completely offline once loaded. Install it as a standalone app for quick access.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 px-3.5 py-3">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-accent shrink-0" />
            ) : (
              <WifiOff className="h-4 w-4 text-ochre shrink-0" />
            )}
            <div>
              <p className="font-medium text-ink">{isOnline ? 'Online' : 'Offline mode'}</p>
              <p className="text-ink-muted">Local database remains available anytime</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 px-3.5 py-3">
            <HardDrive className="h-4 w-4 text-ink-muted shrink-0" />
            <div>
              <p className="font-medium text-ink">IndexedDB storage</p>
              <p className="text-ink-muted">
                {storageInfo || `${stats.totalArchived} entries, ${stats.journalCount} notes`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {canInstall ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const ok = await promptInstall();
                if (ok) toast.success('Curio installed!');
              }}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Install Curio app
            </Button>
          ) : isInstalled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Installed as standalone app
            </span>
          ) : (
            <p className="text-xs text-ink-muted">
              Tip: Use your browser&apos;s &ldquo;Install app&rdquo; or &ldquo;Add to Home Screen&rdquo; menu when running a production build.
            </p>
          )}
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section className="editorial-card rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-ink-muted" />
          <h2 className="font-serif text-xl font-medium text-ink">Keyboard Shortcuts</h2>
        </div>

        <div className="divide-y divide-border text-sm">
          {[
            { keys: ['⌘', 'K'], alt: 'Ctrl K', desc: 'Open global search' },
            { keys: ['N'], alt: '⌘ ⇧ A', desc: 'Open quick capture modal' },
            { keys: ['⌘', '↵'], alt: 'Ctrl Enter', desc: 'Save inside quick capture' },
            { keys: ['Esc'], alt: '', desc: 'Close modal or detail panel' },
          ].map((s) => (
            <div key={s.desc} className="flex items-center justify-between py-2.5">
              <span className="text-ink-secondary">{s.desc}</span>
              <div className="flex items-center gap-1.5">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink"
                  >
                    {k}
                  </kbd>
                ))}
                {s.alt && <span className="ml-1 text-[11px] text-ink-muted">({s.alt})</span>}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Demo & Destructive Data Controls */}
      <section className="editorial-card rounded-xl p-6 space-y-4 border-danger/20">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-medium text-ink">Manage Archive Data</h2>
          <p className="text-xs text-ink-secondary">
            Remove sample demo records once you start logging your own archive, or reset local storage completely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {stats.hasDemoData ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setClearDemoOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear demo data ({stats.demoEntriesCount + stats.demoJournalCount + stats.demoCollectionsCount})
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={handleRestoreDemo}>
              <RotateCcw className="h-3.5 w-3.5" />
              Load sample demo records
            </Button>
          )}

          <Button
            variant="destructiveOutline"
            size="sm"
            onClick={() => setClearAllOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Erase all local data
          </Button>
        </div>
      </section>

      {/* About */}
      <footer className="pb-4 text-center text-xs text-ink-muted space-y-1">
        <p className="font-serif text-base text-ink-secondary">Curio</p>
        <p>A quiet, private, offline-first personal archive. No accounts, no cloud, no tracking.</p>
      </footer>

      <ConfirmDialog
        open={clearDemoOpen}
        onOpenChange={setClearDemoOpen}
        title="Clear all demo records?"
        description="Every record marked as Demo across your Library, Journal, and Collections will be removed. Anything you added or modified yourself stays intact."
        confirmLabel="Clear demo data"
        onConfirm={handleClearDemo}
      />

      <ConfirmDialog
        open={clearAllOpen}
        onOpenChange={setClearAllOpen}
        title="Erase your entire local archive?"
        description="This permanently deletes every entry, journal note, and collection stored in this browser. Consider exporting a JSON backup first."
        confirmLabel="Erase everything"
        onConfirm={handleClearAll}
      />
    </div>
  );
}
