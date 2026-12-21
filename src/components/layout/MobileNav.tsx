import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Film,
  LayoutDashboard,
  Library,
  Lock,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useTheme } from '@/contexts/ThemeContext';
import { isCloudModeActive, logoutCloud } from '@/db/cloudSync';
import { cn } from '@/utils/cn';
import { CurioLogoMark, NAV_ITEMS } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/button';

export function MobileNav() {
  const { openQuickCapture, openSearch } = useApp();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const bottomItems = [
    { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/library', label: 'Library', icon: Library },
    { to: '/watchlist', label: 'Watchlist', icon: Film },
  ];

  return (
    <>
      {/* Top mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-bg/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <NavLink to="/" className="flex items-center gap-2">
            <CurioLogoMark className="h-6 w-6" />
            <span className="font-serif text-lg font-medium text-ink">Curio</span>
          </NavLink>
        </div>

        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="iconSm" onClick={openSearch} aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            onClick={() => openQuickCapture()}
            className="h-8 gap-1 px-2.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </header>

      {/* Slide-out navigation drawer */}
      <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-[#14120E]/45 backdrop-blur-[1px]" />
          <DialogPrimitive.Content
            className="fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-border bg-sidebar p-4 shadow-2xl focus:outline-none"
            aria-describedby={undefined}
          >
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <CurioLogoMark />
                <div>
                  <DialogPrimitive.Title className="font-serif text-xl font-medium text-ink leading-none">
                    Curio
                  </DialogPrimitive.Title>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-ink-muted mt-0.5">
                    Personal Archive
                  </p>
                </div>
              </div>
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" size="iconSm" aria-label="Close navigation">
                  <X className="h-4 w-4" />
                </Button>
              </DialogPrimitive.Close>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-surface text-ink border border-border shadow-xs'
                          : 'text-ink-secondary hover:bg-surface-muted hover:text-ink border border-transparent'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-border space-y-2">
              <Button
                className="w-full"
                onClick={() => {
                  setDrawerOpen(false);
                  openQuickCapture();
                }}
              >
                <Plus className="h-4 w-4" />
                Quick capture
              </Button>
              {isCloudModeActive() && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    void logoutCloud().then(() => window.location.reload());
                  }}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Lock archive
                </Button>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Bottom quick nav bar */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-border bg-sidebar/95 px-2 pb-[max(env(safe-area-inset-bottom),0.4rem)] pt-1.5 backdrop-blur-md lg:hidden"
        aria-label="Mobile quick navigation"
      >
        {bottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <Icon className="h-4 w-4" strokeWidth={1.8} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => openQuickCapture()}
          className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium text-ink-secondary cursor-pointer"
          aria-label="Quick capture"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-accent-fg shadow-xs">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
          <span className="text-[10px]">Capture</span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
        >
          <Menu className="h-4 w-4" strokeWidth={1.8} />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
