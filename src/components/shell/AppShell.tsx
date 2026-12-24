'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Box,
  Building2,
  Database,
  Factory,
  Grid2x2,
  Languages,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { BrandLogo } from '@/components/brand/BrandLogo';

export type RoleType = 'ENGINEER' | 'DIRECTORATE' | 'FACTORY';

interface SessionUser {
  userId: string;
  email: string;
  name: string;
  nameAr: string | null;
  role: RoleType;
  organization: string | null;
}

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, t, toggleLocale, theme, toggleTheme } = useAppSettings();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, [pathname]);

  async function switchDemoRole(role: RoleType) {
    setSwitchingRole(true);
    try {
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (data?.user) {
        setUser(data.user);
        if (role === 'DIRECTORATE') router.push('/directorate');
        else if (role === 'FACTORY') router.push('/factory');
        else router.push('/');
        router.refresh();
      }
    } finally {
      setSwitchingRole(false);
    }
  }

  const navItems = [
    { href: '/', label: t.nav.overview, icon: LayoutDashboard, roles: ['ENGINEER', 'DIRECTORATE', 'FACTORY'] },
    { href: '/cohorts', label: t.nav.cohorts, icon: Database, roles: ['ENGINEER', 'DIRECTORATE'] },
    { href: '/analytics', label: t.nav.analytics, icon: BarChart3, roles: ['ENGINEER', 'DIRECTORATE'] },
    { href: '/studio', label: t.nav.studio, icon: Box, roles: ['ENGINEER', 'FACTORY'] },
    { href: '/classroom', label: t.nav.classroom, icon: Grid2x2, roles: ['ENGINEER', 'DIRECTORATE'] },
    { href: '/directorate', label: t.nav.directorate, icon: Building2, roles: ['ENGINEER', 'DIRECTORATE'] },
    { href: '/factory', label: t.nav.factory, icon: Factory, roles: ['ENGINEER', 'FACTORY'] },
  ];

  const activeRole: RoleType = user?.role ?? 'ENGINEER';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink-primary">
      {/* Mobile Header */}
      <header className="lg:hidden no-print sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b border-hairline bg-surface">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandLogo size="sm" variant="badge" />
          <span className="font-display font-bold text-base tracking-tight flex items-center gap-1.5">
            <span>{locale === 'ar' ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic" aria-hidden="true" />
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className="px-2.5 py-1.5 rounded-md bg-subtle text-xs font-medium active:scale-[0.98] transition-transform"
          >
            {t.common.language}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu"
            className="p-2 rounded-md bg-subtle"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Sidebar Navigation Rail */}
      <aside
        className={`no-print fixed lg:sticky top-0 inset-y-0 lg:h-screen start-0 z-30 w-64 shrink-0 border-e border-hairline bg-surface flex flex-col justify-between transition-transform duration-200 ease-qawam ${
          mobileMenuOpen ? 'translate-x-0' : 'max-lg:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Brand Identity Header */}
          <Link href="/" className="flex items-center gap-3 group px-1" onClick={() => setMobileMenuOpen(false)}>
            <BrandLogo size="md" variant="badge" />
            <div className="min-w-0">
              <div className="font-display font-bold text-lg leading-none tracking-tight text-ink-primary flex items-center gap-1.5 truncate">
                <span>{locale === 'ar' ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic shrink-0" aria-hidden="true" />
                <span className="text-xs font-sans font-medium text-ink-muted">
                  {locale === 'ar' ? BRAND_CONFIG.name.en : BRAND_CONFIG.name.ar}
                </span>
              </div>
              <div className="text-[11px] font-mono text-ink-muted truncate mt-1">
                ISO 5970 · EN 1729
              </div>
            </div>
          </Link>

          {/* 1-Click Demo Role Switcher (flat surface tint, zero nested card borders) */}
          <div className="rounded-xl bg-subtle p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-brand" />
                {t.common.demoRoleSwitcher}
              </span>
              {switchingRole && <span className="font-mono text-xs">...</span>}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['ENGINEER', 'DIRECTORATE', 'FACTORY'] as RoleType[]).map((r) => {
                const isActive = activeRole === r;
                const shortLabel =
                  r === 'ENGINEER'
                    ? locale === 'ar' ? 'مهندس' : 'Eng'
                    : r === 'DIRECTORATE'
                    ? locale === 'ar' ? 'مديرية' : 'Dir'
                    : locale === 'ar' ? 'مصنع' : 'Fac';
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={switchingRole}
                    onClick={() => switchDemoRole(r)}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors active:scale-[0.98] ${
                      isActive
                        ? 'bg-brand text-white shadow-sm'
                        : 'bg-surface text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="text-xs text-ink-muted leading-snug truncate">
              {user ? (locale === 'ar' && user.nameAr ? user.nameAr : user.name) : t.roles[activeRole]}
            </div>
          </div>

          {/* Spring-Animated Navigation Links */}
          <nav className="space-y-1 relative">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isCurrent =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const isPrimaryForRole = item.roles.includes(activeRole);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isCurrent
                      ? 'text-brand'
                      : isPrimaryForRole
                      ? 'text-ink-primary hover:bg-subtle/70'
                      : 'text-ink-muted hover:bg-subtle/70 hover:text-ink-primary'
                  }`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="sidebar-nav-pill"
                      transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
                      className="absolute inset-0 rounded-lg bg-brand-soft -z-0"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0 relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Utility Controls Footer */}
        <div className="p-3.5 border-t border-hairline space-y-2 shrink-0 bg-surface">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-subtle text-[11px] font-medium text-ink-primary hover:bg-canvas active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-brand shrink-0" />
              <span>{t.common.language}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-subtle text-[11px] font-medium text-ink-primary hover:bg-canvas active:scale-[0.98] transition-all whitespace-nowrap"
            >
              {theme === 'light' ? (
                <Moon className="w-3.5 h-3.5 text-signal shrink-0" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-signal shrink-0" />
              )}
              <span>{theme === 'light' ? t.common.darkMode : t.common.lightMode}</span>
            </button>
          </div>
          <Link
            href="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-subtle transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t.nav.login}</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0">
        {fullBleed ? (
          children
        ) : (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        )}
      </main>
    </div>
  );
}
