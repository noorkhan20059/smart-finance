import React, { useEffect, useRef, useState } from 'react';
import type { AlertItem, AppSettings, NavView } from '../types/finance';
import { getInitials } from '../utils/format';

interface ShellProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  alerts: AlertItem[];
  onMarkAllAlertsRead: () => void;
  onPrimaryCta: () => void;
  onResetDemo: () => void;
  settings: AppSettings;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavView; label: string; icon: string; hasAiBadge?: boolean }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'income', label: 'Income', icon: 'trending_up' },
  { id: 'expenses', label: 'Expenses', icon: 'receipt_long' },
  { id: 'budgets', label: 'Budgets', icon: 'pie_chart' },
  { id: 'savings', label: 'Savings goals', icon: 'savings' },
  { id: 'reports', label: 'Reports & analytics', icon: 'bar_chart' },
  { id: 'recurring', label: 'Recurring', icon: 'event_repeat' },
  { id: 'debt', label: 'Debt & loans', icon: 'credit_score' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const Shell: React.FC<ShellProps> = ({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  alerts,
  onMarkAllAlertsRead,
  onPrimaryCta,
  onResetDemo,
  settings,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const unreadCount = alerts.filter((a) => !a.read).length;
  const searchPlaceholder =
    activeView === 'savings'
      ? 'Search goals by name or description...'
      : 'Search transactions, categories, or amounts...';

  const ctaLabel = activeView === 'savings' ? 'Create goal' : 'Add transaction';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-x-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-light-surface-dim/70 dark:bg-dark-surface-dim/70 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Responsive Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 min-h-screen bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between transition-transform duration-surface-enter ease-surface-enter lg:translate-x-0 lg:static lg:shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-lg">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                onNavigate('dashboard');
                setSidebarOpen(false);
              }}
              className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded"
            >
              <div className="w-9 h-9 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  neurology
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                  SmartFin AI
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                  Wealth Intelligence
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Quick Add Primary CTA */}
          <button
            type="button"
            onClick={() => {
              onPrimaryCta();
              setSidebarOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg transition-opacity duration-state-change ease-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>{ctaLabel}</span>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded text-left transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-light-primary-container/15 dark:bg-dark-primary-container/40 text-light-primary dark:text-dark-primary font-label text-label-lg'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-md'
                  }`}
                >
                  <span className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.hasAiBadge && (
                    <span className="px-gutter-xs py-gutter-xs rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                      AI
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Demo Mode Indicator */}
        <div className="p-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <div className="p-gutter-sm rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[16px] text-info" aria-hidden="true">
                science
              </span>
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                Demo ledger active
              </span>
            </div>
            <button
              type="button"
              onClick={onResetDemo}
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
            >
              Reset
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Glassmorphic Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 px-gutter-md sm:px-gutter-lg bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm sm:gap-gutter-md">
          <div className="flex items-center gap-gutter-md flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>

            {/* Global Search */}
            <label className="relative flex items-center w-full max-w-md">
              <span className="sr-only">Search</span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-10 pr-gutter-md py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant font-body text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
              />
            </label>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            {/* Currency Badge */}
            <span className="hidden sm:inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
              {settings.currency} (Rs.)
            </span>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {/* Notification Center */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Open notifications"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  notifications
                </span>
                {unreadCount > 0 && (
                  <span
                    role="status"
                    aria-label="Unread notifications"
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-light-error dark:bg-dark-error"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm z-50 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Alerts
                    </span>
                    <button
                      type="button"
                      onClick={onMarkAllAlertsRead}
                      className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    {alerts.map((a) => (
                      <div
                        key={a.id}
                        className={`p-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container flex items-start justify-between gap-gutter-xs ${
                          a.read ? 'opacity-60' : ''
                        }`}
                      >
                        <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {a.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="User profile menu"
                className="inline-flex items-center gap-gutter-sm pl-gutter-xs pr-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center font-label text-label-sm">
                  {getInitials(settings.userName)}
                </span>
                <span className="hidden md:inline font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {settings.userName}
                </span>
                <span
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs z-50 shadow-lg">
                  <div className="px-gutter-sm py-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {settings.userName}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {settings.userEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setProfileOpen(false);
                    }}
                    className="px-gutter-sm py-gutter-xs rounded font-body text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center gap-gutter-sm text-left"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      person
                    </span>
                    <span>Profile &amp; preferences</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setProfileOpen(false);
                    }}
                    className="px-gutter-sm py-gutter-xs rounded font-body text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center gap-gutter-sm text-left"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      admin_panel_settings
                    </span>
                    <span>System configuration</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        {children}
      </div>
    </div>
  );
};
