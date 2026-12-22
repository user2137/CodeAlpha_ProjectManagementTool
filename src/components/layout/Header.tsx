import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, FolderKanban, Menu, Moon, Plus, Search, Sun, X, CheckSquare } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../hooks/useAuth';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onQuickCreateTask: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu, onQuickCreateTask }) => {
  const { theme, toggleTheme } = useTheme();
  const { globalSearch, setGlobalSearch, projects, tasks, profile, activities } = useAppData();
  const { user, userProfile } = useAuth();
  const displayName = userProfile?.fullName || user?.displayName || profile.name;
  const displayPhoto = userProfile?.photoURL || user?.photoURL || '';
  const displayInitials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || profile.avatarInitials;
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { projects: [], tasks: [] };
    return {
      projects: projects
        .filter(
          (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
        )
        .slice(0, 4),
      tasks: tasks
        .filter((t) => t.title.toLowerCase().includes(q) || t.tags.some((tag) => tag.toLowerCase().includes(q)))
        .slice(0, 5),
    };
  }, [globalSearch, projects, tasks]);

  const hasQuery = globalSearch.trim().length > 0;
  const totalMatches = searchResults.projects.length + searchResults.tasks.length;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-[#090d16]/85">
      {/* Left: mobile menu + search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search projects, tasks, tags..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setGlobalSearch('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Live search dropdown */}
          {searchFocused && hasQuery && (
            <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-fade-in dark:border-slate-700 dark:bg-slate-900">
              {totalMatches === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No results found for &ldquo;{globalSearch}&rdquo;
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto p-2">
                  {searchResults.projects.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Projects
                      </p>
                      {searchResults.projects.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={() => {
                            navigate(`/projects/${p.id}`);
                            setSearchFocused(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                        >
                          <FolderKanban className="h-4 w-4 shrink-0" style={{ color: p.color }} />
                          <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {p.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.tasks.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Tasks
                      </p>
                      {searchResults.tasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onMouseDown={() => {
                            navigate('/tasks');
                            setSearchFocused(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                        >
                          <CheckSquare className="h-4 w-4 shrink-0 text-indigo-500" />
                          <span className="truncate text-slate-700 dark:text-slate-200">{t.title}</span>
                          <span className="ml-auto shrink-0 text-[11px] text-slate-400">{t.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onQuickCreateTask} className="hidden sm:inline-flex">
          <Plus className="h-4 w-4" />
          New Task
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? (
            <Sun className="h-[18px] w-[18px] text-amber-400" />
          ) : (
            <Moon className="h-[18px] w-[18px]" />
          )}
        </Button>

        {/* Notifications popover */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Toggle notifications"
            className="relative"
          >
            <Bell className="h-[18px] w-[18px]" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-950" />
          </Button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-11 z-40 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-fade-in dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {Math.min(activities.length, 4)} recent
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activities.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-400">
                      No recent activity yet.
                    </div>
                  ) : (
                    activities.slice(0, 4).map((item) => (
                      <div key={item.id} className="px-4 py-3 text-xs">
                        <p className="text-slate-700 dark:text-slate-300">
                          <span className="font-medium text-slate-900 dark:text-white">
                            {item.action}
                          </span>{' '}
                          {item.description}
                        </p>
                        <p className="mt-0.5 text-slate-400">
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="ml-1 hidden cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:inline-flex"
          title={displayName}
        >
          <Avatar
            initials={displayInitials}
            src={displayPhoto}
            gradient={profile.avatarColor}
            size="sm"
          />
        </button>
      </div>
    </header>
  );
};
