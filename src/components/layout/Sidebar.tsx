import { NavLink } from 'react-router-dom';
import {
  Award,
  BookMarked,
  Clock,
  Film,
  FolderOpen,
  LayoutDashboard,
  Library,
  Lock,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useTheme } from '@/contexts/ThemeContext';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { isCloudModeActive, logoutCloud } from '@/db/cloudSync';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/button';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/library', label: 'My Library', icon: Library },
  { to: '/learning', label: 'Learning & Certs', icon: Award },
  { to: '/watchlist', label: 'Watchlist', icon: Film },
  { to: '/journal', label: 'Journal', icon: BookMarked },
  { to: '/timeline', label: 'Timeline', icon: Clock },
  { to: '/collections', label: 'Collections', icon: FolderOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function CurioLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={cn('h-7 w-7 shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#23201C" className="dark:fill-[#EAE4D8]" />
      <path
        d="M23 13C21.7 11.35 19.7 10.3 17.4 10.3C13.53 10.3 10.4 13.75 10.4 18C10.4 22.25 13.53 25.7 17.4 25.7C19.75 25.7 21.8 24.55 23.1 22.8"
        stroke="#F7F4EE"
        className="dark:stroke-[#171613]"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="24" cy="18" r="2.1" fill="#8EA37C" className="dark:fill-[#526046]" />
    </svg>
  );
}

export function Sidebar() {
  const { openQuickCapture, openSearch } = useApp();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isOnline } = usePwaInstall();

  return (
    <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col border-r border-border bg-sidebar/95 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <CurioLogoMark />
          <div className="leading-none">
            <span className="block font-serif text-[21px] font-medium tracking-tight text-ink">
              Curio
            </span>
            <span className="block mt-0.5 text-[10px] uppercase tracking-[0.16em] text-ink-muted">
              Personal Archive
            </span>
          </div>
        </NavLink>
      </div>

      {/* Quick Capture CTA */}
      <div className="px-4 pb-3 space-y-2">
        <Button
          onClick={() => openQuickCapture()}
          className="w-full justify-between h-10 px-3.5 shadow-xs"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Quick capture
          </span>
          <kbd className="rounded bg-white/15 dark:bg-black/15 px-1.5 py-0.5 font-mono text-[10px] font-normal">
            N
          </kbd>
        </Button>

        <button
          type="button"
          onClick={openSearch}
          className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-surface/80 px-3 text-xs text-ink-muted transition-colors hover:border-border-strong hover:text-ink-secondary cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Search archive...
          </span>
          <kbd className="rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors',
                  isActive
                    ? 'bg-surface text-ink border border-border shadow-xs'
                    : 'text-ink-secondary hover:bg-surface-muted/80 hover:text-ink border border-transparent'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-colors',
                      isActive ? 'text-accent' : 'text-ink-muted group-hover:text-ink-secondary'
                    )}
                    strokeWidth={isActive ? 2 : 1.7}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer status & theme toggle */}
      <div className="border-t border-border px-4 py-3.5 space-y-2.5">
        {!isOnline && (
          <div className="flex items-center gap-2 rounded-md border border-ochre/30 bg-ochre-soft/70 px-2.5 py-1.5 text-[11px] font-medium text-ochre">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            Offline mode active
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isOnline ? 'bg-accent' : 'bg-ochre'
              )}
            />
            {isCloudModeActive() ? 'NeonDB · Private' : 'Local & private'}
          </div>
          <div className="flex items-center gap-1">
            {isCloudModeActive() && (
              <button
                type="button"
                onClick={() => {
                  void logoutCloud().then(() => window.location.reload());
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-ink-secondary transition-colors hover:border-border hover:bg-surface hover:text-ink cursor-pointer"
                aria-label="Lock archive"
                title="Lock archive"
              >
                <Lock className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            )}
            <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-ink-secondary transition-colors hover:border-border hover:bg-surface hover:text-ink cursor-pointer"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.7} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.7} />
            )}
          </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
