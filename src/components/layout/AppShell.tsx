import type { ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNav } from '@/components/layout/MobileNav';
import { QuickCaptureModal } from '@/components/shared/QuickCaptureModal';
import { GlobalSearchModal } from '@/components/shared/GlobalSearchModal';
import { EntryDetailDrawer } from '@/components/shared/EntryDetailDrawer';
import { EntryFormModal } from '@/components/shared/EntryFormModal';
import { useApp } from '@/contexts/AppContext';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export function AppShell({ children }: { children: ReactNode }) {
  useKeyboardShortcuts();
  const { editingEntry, closeEditEntry } = useApp();

  return (
    <div className="flex min-h-screen w-full bg-bg text-ink">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav />
        <main className="flex-1 px-4 pb-24 pt-6 sm:px-7 md:px-10 lg:pb-14 lg:pt-9">
          <div className="mx-auto w-full max-w-[1160px] animate-curio-in">{children}</div>
        </main>
      </div>

      {/* Global overlays */}
      <QuickCaptureModal />
      <GlobalSearchModal />
      <EntryDetailDrawer />
      <EntryFormModal
        open={!!editingEntry}
        onOpenChange={(open) => !open && closeEditEntry()}
        entry={editingEntry}
      />
    </div>
  );
}
