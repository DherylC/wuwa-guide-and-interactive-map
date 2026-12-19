import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import {
  Archive,
  BookOpen,
  Compass,
  Database,
  GearSix,
  Lightning,
  List,
  Sparkle,
  UsersThree,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { SyncStatusState } from '../../db/sync.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';
import { ScrollToTopButton } from '../ui/ScrollToTopButton.tsx';

interface AppShellProps {
  syncState: SyncStatusState;
}

const NAV_ITEMS = [
  { to: '/resonators', label: 'Resonators', icon: UsersThree },
  { to: '/compendium', label: 'Compendium', icon: BookOpen },
  { to: '/archive', label: 'Archive', icon: Archive },
  { to: '/convene', label: 'Convene', icon: Sparkle },
  { to: '/tacet-sim', label: 'Tacet Field', icon: Lightning },
  { to: '/map', label: 'Map', icon: Compass },
  { to: '/settings', label: 'Settings', icon: GearSix },
];

export function AppShell({ syncState }: AppShellProps) {
  const location = useLocation();
  const isMapRoute = location.pathname.startsWith('/map');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.key, location.pathname, location.search, location.hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-[#09090b]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink
              to="/"
              className="flex items-center font-display text-base font-semibold tracking-tight text-zinc-50 hover:text-amber-300"
            >
              <span>WooWa</span>
            </NavLink>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-zinc-800/90 text-zinc-50'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                    )
                  }
                >
                  <Icon size={16} weight="regular" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {syncState.status === 'syncing' ? (
              <span className={cn(Type.monoSmall, 'flex items-center gap-1.5 text-cyan-300')}>
                <Database size={14} />
                Syncing cache…
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#111114] text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 md:hidden"
            >
              {menuOpen ? <X size={18} /> : <List size={18} />}
            </button>
          </div>
        </div>

        <div
          id="mobile-nav-menu"
          className={cn(
            'grid overflow-hidden border-t border-zinc-900 transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none md:hidden',
            menuOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-3 py-2">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-[40px] items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-zinc-800 text-zinc-50'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                    )
                  }
                >
                  <Icon size={16} weight="regular" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {syncState.status === 'error' && syncState.error ? (
        <div className="border-b border-rose-500/30 bg-rose-950/30 px-4 py-2 text-xs text-rose-200">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <WarningCircle size={15} className="shrink-0 text-rose-400" />
            <span>{syncState.error}</span>
          </div>
        </div>
      ) : null}

      <main className="flex-1">
        <Outlet />
      </main>

      {!isMapRoute ? <ScrollToTopButton /> : null}
    </div>
  );
}
