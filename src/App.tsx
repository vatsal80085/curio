import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { AppProvider } from '@/contexts/AppContext';
import { checkAuthStatus } from '@/db/cloudSync';
import { initializeDatabase, resetDatabaseInit } from '@/db/database';
import { AppShell } from '@/components/layout/AppShell';
import { LockScreen } from '@/components/shared/LockScreen';
import { OverviewPage } from '@/pages/OverviewPage';
import { LibraryPage } from '@/pages/LibraryPage';
import { LearningPage } from '@/pages/LearningPage';
import { WatchlistPage } from '@/pages/WatchlistPage';
import { JournalPage } from '@/pages/JournalPage';
import { TimelinePage } from '@/pages/TimelinePage';
import { CollectionsPage } from '@/pages/CollectionsPage';
import { SettingsPage } from '@/pages/SettingsPage';

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--surface)',
          color: 'var(--text)',
          border: '1px solid var(--border)',
          fontFamily: 'var(--font-sans)',
          fontSize: '13px',
        },
      }}
    />
  );
}

function AppContent() {
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const boot = useCallback(async () => {
    setReady(false);
    setInitError(null);
    try {
      const auth = await checkAuthStatus();
      if (auth.cloudEnabled && !auth.authenticated) {
        setLocked(true);
        setReady(true);
        return;
      }
      setLocked(false);
      resetDatabaseInit();
      await initializeDatabase({ cloudAuthenticated: auth.cloudEnabled && auth.authenticated });
      setReady(true);
    } catch (err) {
      console.error('Initialization failed:', err);
      setInitError(err instanceof Error ? err.message : 'Unable to open archive.');
    }
  }, []);

  useEffect(() => {
    void boot();
  }, [boot]);

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-6 text-center">
        <div className="editorial-card max-w-md rounded-xl p-8 space-y-3">
          <h1 className="font-serif text-2xl text-ink">Unable to open archive</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3 text-ink-muted">
          <span className="font-serif text-2xl text-ink tracking-tight">Curio</span>
          <span className="text-xs tracking-wide">Opening your archive...</span>
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <>
        <LockScreen onUnlocked={() => void boot()} />
        <ThemedToaster />
      </>
    );
  }

  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/learning" element={<LearningPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
      <ThemedToaster />
    </AppProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
