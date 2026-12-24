'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Factory, KeyRound, Ruler, UserPlus } from 'lucide-react';
import { AppShell, type RoleType } from '@/components/shell/AppShell';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { BRAND_CONFIG } from '@/config/brand';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function LoginPage() {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('engineer@qawam.io');
  const [password, setPassword] = useState('qawam2026');
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleType>('ENGINEER');
  const [organization, setOrganization] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, role, organization }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Authentication failed');
        return;
      }
      const r: RoleType = data.user.role;
      router.push(r === 'DIRECTORATE' ? '/directorate' : r === 'FACTORY' ? '/factory' : '/');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function quickDemo(targetRole: RoleType) {
    setBusy(true);
    try {
      await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: targetRole }),
      });
      router.push(
        targetRole === 'DIRECTORATE'
          ? '/directorate'
          : targetRole === 'FACTORY'
          ? '/factory'
          : '/'
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto py-4 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 mb-2">
              <BrandLogo size="sm" variant="badge" />
              <span className="font-display font-bold text-base tracking-tight text-ink-primary">
                {isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-signal-graphic" aria-hidden="true" />
              <span className="text-xs font-mono text-ink-muted">{BRAND_CONFIG.domain}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-ink-primary">
              {isAr ? 'بوابة الأدوار والصلاحيات' : 'Role Access & Workspace Authentication'}
            </h1>
            <p className="text-sm text-ink-secondary">
              {isAr
                ? 'سجّل الدخول بحسابك أو انتقل فوراً بين واجهات المهندس، مديرية التربية، والمصنع.'
                : 'Sign in with your account credentials or launch directly into any of the three stakeholder workspaces.'}
            </p>
          </div>
        </div>

        {/* 1-Click Role Demo Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              r: 'ENGINEER' as RoleType,
              icon: Ruler,
              email: 'engineer@qawam.io',
              accent: 'bg-brand-soft text-brand',
            },
            {
              r: 'DIRECTORATE' as RoleType,
              icon: Building2,
              email: 'directorate@qawam.io',
              accent: 'bg-ergo-soft text-ergo',
            },
            {
              r: 'FACTORY' as RoleType,
              icon: Factory,
              email: 'factory@qawam.io',
              accent: 'bg-signal-soft text-signal',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.r}
                type="button"
                disabled={busy}
                onClick={() => quickDemo(card.r)}
                className="text-start rounded-xl border border-hairline bg-surface p-4 space-y-2.5 hover:border-strong transition-colors active:scale-[0.98] shadow-[var(--shadow-card)]"
              >
                <span className={`inline-flex p-2 rounded-lg ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <div className="font-semibold text-base text-ink-primary">{t.roles[card.r]}</div>
                <p className="text-xs text-ink-secondary leading-relaxed">{t.roles[`${card.r}_DESC` as keyof typeof t.roles]}</p>
                <div className="text-[11px] font-mono text-ink-muted pt-1">{card.email}</div>
              </button>
            );
          })}
        </div>

        {/* Credentials Form */}
        <div className="rounded-xl border border-hairline bg-surface p-6 max-w-lg shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 mb-4 border-b border-hairline pb-3">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                mode === 'login' ? 'bg-brand text-white' : 'bg-subtle text-ink-secondary'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {t.common.signIn}
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                mode === 'register' ? 'bg-brand text-white' : 'bg-subtle text-ink-secondary'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isAr ? 'حساب جديد' : 'Register'}
            </button>
          </div>

          <form onSubmit={submitAuth} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">
                      {t.common.demoRoleSwitcher}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as RoleType)}
                      className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                    >
                      <option value="ENGINEER">{t.roles.ENGINEER}</option>
                      <option value="DIRECTORATE">{t.roles.DIRECTORATE}</option>
                      <option value="FACTORY">{t.roles.FACTORY}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">
                      {isAr ? 'المؤسسة' : 'Organization'}
                    </label>
                    <input
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-hairline bg-canvas text-sm font-mono"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-danger-soft text-danger text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium active:scale-[0.98] transition-colors"
            >
              {busy ? t.common.loading : mode === 'login' ? t.common.signIn : isAr ? 'إنشاء الحساب' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
