import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  HelpCircle,
  Users,
  Award,
  BarChart3,
  Database,
  Settings,
  UserCircle,
  Bell,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { Breadcrumbs, BreadcrumbItem } from '@/components/layout/Breadcrumbs';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';
import { LiveNotification, notificationService } from '@/services/notifications/notificationService';

interface NavGroup {
  groupLabel: string;
  items: { label: string; to: string; icon: React.ComponentType<{ className?: string }> }[];
}

const ADMIN_NAV: NavGroup[] = [
  {
    groupLabel: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    ],
  },
  {
    groupLabel: 'Assessment Operations',
    items: [
      { label: 'Examinations', to: '/admin/exams', icon: FileText },
      { label: 'Question Bank', to: '/admin/questions', icon: HelpCircle },
      { label: 'Results', to: '/admin/results', icon: Award },
    ],
  },
  {
    groupLabel: 'Institution & Cloud',
    items: [
      { label: 'Students', to: '/admin/students', icon: Users },
      { label: 'Cloud Database', to: '/admin/database', icon: Database },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
];

const STUDENT_NAV: NavGroup[] = [
  {
    groupLabel: 'Academic Portal',
    items: [
      { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
      { label: 'Examinations', to: '/student/exams', icon: FileText },
      { label: 'Results', to: '/student/results', icon: Award },
      { label: 'Profile', to: '/student/profile', icon: UserCircle },
    ],
  },
];

interface AppShellProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  title,
  breadcrumbs,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  actions,
  children,
}) => {
  const { user, logout, backendMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);

  const loadNotifications = useCallback(() => {
    if (!user) return;
    notificationService.listNotifications(user).then(setNotifications);
  }, [user]);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, [loadNotifications, location.pathname]);

  const navGroups = user?.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0F2942] text-slate-200">
      <div
        className={cn(
          'flex h-16 items-center border-b border-slate-700/70 px-4',
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <Link to={user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}>
          {collapsed && !isMobile ? (
            <div className="flex h-8 w-8 items-center justify-center rounded bg-white text-[#0F2942] font-bold text-sm">
              P
            </div>
          ) : (
            <Logo size="sm" variant="light" />
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-slate-300 hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Sidebar Navigation">
        {navGroups.map((group) => (
          <div key={group.groupLabel}>
            {(!collapsed || isMobile) && (
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.groupLabel}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.to ||
                  (item.to !== '/admin/dashboard' &&
                    item.to !== '/student/dashboard' &&
                    location.pathname.startsWith(item.to + '/'));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => isMobile && setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-300 hover:bg-[#163859] hover:text-white',
                      collapsed && !isMobile && 'justify-center px-2'
                    )}
                    title={collapsed && !isMobile ? item.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-700/70 p-3">
        {(!collapsed || isMobile) && user && (
          <div className="mb-2 rounded-md bg-[#163859] px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-slate-300">{user.email}</p>
            <span className="mt-1.5 inline-block rounded bg-[#0F2942] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-300">
              {user.role === 'admin' ? 'Administrator' : `Student · ${user.studentId}`}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-red-600/20 hover:text-red-200 transition-colors',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-slate-200 transition-all duration-200',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{SidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {SidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {backendMode === 'demo' && (
          <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span>
                <strong>Demo Sandbox Mode:</strong> Running with local browser simulation &amp;
                sample data because Firebase project credentials are not configured in{' '}
                <code className="font-mono">.env</code>.
              </span>
            </div>
            <Badge variant="warning" className="hidden sm:inline-flex shrink-0">
              Sample Data
            </Badge>
          </div>
        )}

        {/* Straight Horizontal Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Toggle sidebar"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <Breadcrumbs items={breadcrumbs} />
              <h1 className="truncate text-base font-semibold text-[#0F2942]">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onSearchChange && (
              <div className="relative hidden md:block w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {backendMode !== 'demo' && (
              <Badge variant="success" className="hidden sm:inline-flex gap-1">
                <ShieldCheck className="h-3 w-3" />
                {backendMode === 'emulator' ? 'Firebase Emulator' : 'Firebase Live'}
              </Badge>
            )}

            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative rounded-md border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between px-2.5 py-2">
                  <DropdownMenuLabel className="p-0">PROCTORA Notifications</DropdownMenuLabel>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (user) {
                          notificationService.markAllRead(
                            user.uid,
                            notifications.map((n) => n.id)
                          );
                        }
                        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                      }}
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-slate-500">
                    No new notifications right now.
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (user) notificationService.markRead(user.uid, n.id);
                          setNotifications((prev) =>
                            prev.map((item) =>
                              item.id === n.id ? { ...item, read: true } : item
                            )
                          );
                          if (n.linkTo) navigate(n.linkTo);
                        }}
                        className={`w-full text-left px-3 py-2.5 border-b last:border-0 border-slate-100 hover:bg-slate-50 transition-colors ${
                          !n.read ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                            {!n.read && (
                              <span className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0" />
                            )}
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                      </button>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0F2942] text-xs font-bold text-white">
                    {user?.fullName?.slice(0, 2).toUpperCase() || 'PR'}
                  </div>
                  <div className="hidden sm:block max-w-[140px]">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 capitalize">{user?.role}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-slate-900 font-semibold">{user?.fullName}</div>
                  <div className="text-xs font-normal text-slate-500">{user?.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    navigate(user?.role === 'admin' ? '/admin/settings' : '/student/profile')
                  }
                >
                  <UserCircle className="h-4 w-4" />
                  <span>{user?.role === 'admin' ? 'Platform Settings' : 'My Profile'}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-700">
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Toolbar Actions (if any) */}
        {actions && (
          <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              {actions}
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <main className="flex-1 px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
