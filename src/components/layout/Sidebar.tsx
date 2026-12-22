import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
  SquareKanban,
  UserCircle,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/format';
import { Avatar } from '../ui/Avatar';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const mainNav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'All Tasks', icon: CheckSquare },
  { to: '/kanban', label: 'Kanban Board', icon: SquareKanban },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/team', label: 'Team Members', icon: Users },
];

const accountNav = [
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { sidebarCollapsed, toggleSidebarCollapsed, profile, tasks, projects, pushToast } = useAppData();
  const { user, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const pendingCount = tasks.filter((t) => t.status !== 'Completed').length;

  const displayName = userProfile?.fullName || user?.displayName || profile.name;
  const displayEmail = userProfile?.email || user?.email || profile.email;
  const displayPhoto = userProfile?.photoURL || user?.photoURL || '';
  const displayInitials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || profile.avatarInitials;

  const handleLogout = async () => {
    try {
      await logout();
      if (isMobileCloseNeeded(mobileOpen)) {
        onCloseMobile();
      }
      pushToast({ title: 'Signed out', description: 'You have been logged out.', type: 'info' });
      navigate('/login', { replace: true });
    } catch (err) {
      pushToast({
        title: 'Sign out failed',
        description: err instanceof Error ? err.message : 'Unable to sign out.',
        type: 'error',
      });
    }
  };

  function isMobileCloseNeeded(open: boolean) {
    return open;
  }

  const navContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Brand */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-slate-200 dark:border-slate-800',
            collapsed ? 'justify-center px-2' : 'justify-between px-4',
          )}
        >
          <NavLink
            to="/"
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  TaskFlow
                </span>
                <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Workspace
                </span>
              </div>
            )}
          </NavLink>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label="Collapse sidebar"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation */}
        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            {!collapsed && (
              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Workspace
              </p>
            )}
            <nav className="space-y-1">
              {mainNav.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={isMobile ? onCloseMobile : undefined}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100',
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                  {!collapsed && label === 'All Tasks' && pendingCount > 0 && (
                    <span className="ml-auto rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {pendingCount}
                    </span>
                  )}
                  {!collapsed && label === 'Projects' && (
                    <span className="ml-auto rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {projects.length}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div>
            {!collapsed && (
              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Account
              </p>
            )}
            <nav className="space-y-1">
              {accountNav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={isMobile ? onCloseMobile : undefined}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100',
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                title={collapsed ? 'Sign out' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-slate-600 transition-all duration-150 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400',
                  collapsed && 'justify-center px-0',
                )}
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">Sign out</span>}
              </button>
            </nav>
          </div>
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="flex justify-center border-t border-slate-200 py-3 dark:border-slate-800">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* User footer */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <NavLink
            to="/profile"
            onClick={isMobile ? onCloseMobile : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800',
              collapsed && 'justify-center',
            )}
          >
            <Avatar
              initials={displayInitials}
              src={displayPhoto}
              gradient={profile.avatarColor}
              size="sm"
              status="Online"
            />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {displayEmail}
                </p>
              </div>
            )}
          </NavLink>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:block dark:border-slate-800 dark:bg-slate-950/80',
          sidebarCollapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 border-r border-slate-200 bg-white shadow-2xl animate-slide-in-right dark:border-slate-800 dark:bg-slate-950">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
