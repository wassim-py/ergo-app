'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  SignIn,
  SignUp,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  Moon,
  Sun,
} from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useAppSettings } from '@/i18n/LocaleProvider';
import {
  buildQawamClerkAppearance,
  useClerkEnabled,
} from '@/components/auth/QawamClerkProvider';
import { ErgonomicBlueprintArt } from '@/components/auth/ErgonomicBlueprintArt';

export interface AuthPortalShellProps {
  mode: 'sign-in' | 'sign-up';
  authPath: '/login' | '/sign-in' | '/sign-up';
}

function AuthCardSkeleton() {
  return (
    <div
      className="w-full rounded-2xl border border-hairline bg-surface p-7 space-y-5 shadow-[var(--shadow-card)]"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-11 rounded-lg bg-subtle animate-pulse" />
      <div className="space-y-2">
        <div className="h-3.5 w-24 rounded bg-subtle animate-pulse" />
        <div className="h-11 rounded-lg bg-subtle animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-20 rounded bg-subtle animate-pulse" />
        <div className="h-11 rounded-lg bg-subtle animate-pulse" />
      </div>
      <div className="h-11 rounded-lg bg-brand-soft animate-pulse" />
    </div>
  );
}

/**
 * Fallback credentials form used only before Clerk keys are synced to `.env.local`.
 * Preserves full WCAG 2.2 AA accessible authentication (associated labels,
 * autocomplete, paste support, preserved inputs on error, 44px touch targets).
 */
function LocalFallbackForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { locale, t } = useAppSettings();
  const isAr = locale === 'ar';
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const endpoint = mode === 'sign-in' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'sign-in'
          ? { email, password }
          : { email, password, name, role: 'ENGINEER' };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data?.error ||
            (isAr
              ? 'تعذر تسجيل الدخول. تحقق من البيانات وحاول مجدداً.'
              : 'Unable to sign in. Check your credentials and try again.')
        );
        return;
      }
      const role = data?.user?.role;
      router.push(role === 'DIRECTORATE' ? '/directorate' : role === 'FACTORY' ? '/factory' : '/');
      router.refresh();
    } catch {
      setError(
        isAr
          ? 'تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.'
          : 'Could not reach the server. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        role="status"
        className="rounded-xl border border-hairline bg-subtle px-4 py-3.5 text-xs text-ink-secondary leading-relaxed"
      >
        <p className="font-semibold text-ink-primary">{t.auth.configPendingTitle}</p>
        <p className="mt-1">{t.auth.configPendingBody}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate={false}
        className="rounded-2xl border border-hairline bg-surface p-6 sm:p-7 space-y-4 shadow-[var(--shadow-card)]"
      >
        {mode === 'sign-up' && (
          <div>
            <label
              htmlFor="qawam-auth-name"
              className="block text-sm font-medium text-ink-primary mb-1.5"
            >
              {isAr ? 'الاسم الكامل' : 'Full name'}
            </label>
            <input
              id="qawam-auth-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isAr ? 'د. آمال بن سالم' : 'Dr. Amel Bensalem'}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-hairline bg-canvas text-base sm:text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand transition-[border-color] duration-150"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="qawam-auth-email"
            className="block text-sm font-medium text-ink-primary mb-1.5"
          >
            {isAr ? 'البريد الإلكتروني' : 'Email address'}
          </label>
          <input
            id="qawam-auth-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="engineer@qawam.io"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-hairline bg-canvas text-base sm:text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand transition-[border-color] duration-150"
          />
        </div>

        <div>
          <label
            htmlFor="qawam-auth-password"
            className="block text-sm font-medium text-ink-primary mb-1.5"
          >
            {isAr ? 'كلمة المرور' : 'Password'}
          </label>
          <div className="relative">
            <input
              id="qawam-auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] ps-3.5 pe-12 py-2.5 rounded-lg border border-hairline bg-canvas text-base sm:text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand transition-[border-color] duration-150"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword
                  ? isAr
                    ? 'إخفاء كلمة المرور'
                    : 'Hide password'
                  : isAr
                  ? 'إظهار كلمة المرور'
                  : 'Show password'
              }
              className="absolute inset-y-0 end-0 flex items-center justify-center w-11 text-ink-muted hover:text-ink-primary transition-colors touch-manipulation"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[44px] rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-medium touch-manipulation transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
        >
          {busy
            ? t.common.loading
            : mode === 'sign-in'
            ? t.common.signIn
            : t.common.signUp}
        </button>
      </form>
    </div>
  );
}

export function AuthPortalShell({ mode, authPath }: AuthPortalShellProps) {
  const { locale, t, toggleLocale, theme, toggleTheme } = useAppSettings();
  const isAr = locale === 'ar';
  const clerkEnabled = useClerkEnabled();

  const appearance = useMemo(
    () => buildQawamClerkAppearance(theme, locale),
    [theme, locale]
  );

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const heading = mode === 'sign-in' ? t.auth.signInHeading : t.auth.signUpHeading;
  const subtitle = mode === 'sign-in' ? t.auth.signInSubtitle : t.auth.signUpSubtitle;

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-canvas text-ink-primary">
      {/* Start Column — Precision Cobalt Architectural Drafting Plate */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between bg-[#0B122A] text-[#F2F5FA] border-e border-white/10 p-10 xl:p-12">
        <div className="space-y-10">
          {/* Single-language Brand Lockup */}
          <Link
            href="/"
            className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[#6382FF] rounded-lg"
          >
            <BrandLogo size="md" variant="badge" />
            <div className="min-w-0">
              <div className="font-display font-bold text-xl leading-none tracking-tight text-[#F2F5FA] flex items-center gap-1.5">
                <span>{isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}</span>
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#FF6B42] shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="text-xs font-mono text-[#9BA7C4] mt-1">
                {BRAND_CONFIG.domain}
              </div>
            </div>
          </Link>

          {/* Editorial Headline (no kicker/eyebrow) + Concise Copy */}
          <div className="space-y-4">
            <p className="font-display text-3xl xl:text-[2.35rem] font-bold leading-[1.12] tracking-[-0.03em] text-[#F2F5FA]">
              {t.auth.heroHeadline}
            </p>
            <p className="text-sm xl:text-[0.95rem] leading-relaxed text-[#B4BDCE] max-w-[44ch]">
              {t.auth.heroSubcopy}
            </p>
          </div>

          {/* Authored 1:1 Parametric Blueprint Focal Visual */}
          <div className="transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]">
            <ErgonomicBlueprintArt caption={t.auth.diagramCaption} />
          </div>
        </div>

        {/* Quiet Typographic Stakeholder Baseline (zero card grid) */}
        <div className="pt-8 border-t border-white/10 space-y-2.5">
          <p className="text-xs font-medium text-[#9BA7C4]">
            {t.auth.stakeholdersLabel}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium text-[#E4EAF7]">
            <span>{t.roles.ENGINEER}</span>
            <span className="text-[#6382FF]" aria-hidden="true">·</span>
            <span>{t.roles.DIRECTORATE}</span>
            <span className="text-[#6382FF]" aria-hidden="true">·</span>
            <span>{t.roles.FACTORY}</span>
          </div>
        </div>
      </aside>

      {/* End Column — Focused Authentication Workspace */}
      <div className="lg:col-span-7 xl:col-span-7 flex flex-col min-h-dvh">
        {/* Top Utility Bar */}
        <header className="flex items-center justify-between gap-3 px-5 sm:px-10 py-4 border-b border-hairline lg:border-b-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-2 -ms-2 rounded-lg text-sm font-medium text-ink-secondary hover:text-ink-primary transition-colors touch-manipulation"
          >
            <BackIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.auth.backToWorkspace}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink-primary hover:bg-subtle touch-manipulation transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
            >
              <Languages className="w-3.5 h-3.5 text-brand shrink-0" aria-hidden="true" />
              <span>{t.common.language}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'light'
                  ? isAr
                    ? 'تفعيل الوضع الداكن'
                    : 'Switch to dark theme'
                  : isAr
                  ? 'تفعيل الوضع الفاتح'
                  : 'Switch to light theme'
              }
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink-primary hover:bg-subtle touch-manipulation transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-signal shrink-0" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4 text-signal shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Centered Auth Container */}
        <main className="flex-1 flex flex-col justify-center px-5 sm:px-10 py-8 sm:py-12">
          <div className="w-full max-w-[420px] mx-auto space-y-6">
            {/* Mobile-only Brand Header */}
            <div className="flex lg:hidden items-center gap-2.5">
              <BrandLogo size="sm" variant="badge" />
              <span className="font-display font-bold text-lg tracking-tight text-ink-primary">
                {isAr ? BRAND_CONFIG.name.ar : BRAND_CONFIG.name.en}
              </span>
              <span
                className="w-1.5 h-1.5 rounded-full bg-signal-graphic"
                aria-hidden="true"
              />
            </div>

            {/* Auth Heading & Context */}
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.025em] text-ink-primary">
                {heading}
              </h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {subtitle}
              </p>
            </div>

            {/* Live Clerk Auth or Local Pre-Key Fallback */}
            {clerkEnabled ? (
              <Suspense fallback={<AuthCardSkeleton />}>
                <ClerkLoading>
                  <AuthCardSkeleton />
                </ClerkLoading>
                <ClerkFailed>
                  <LocalFallbackForm mode={mode} />
                </ClerkFailed>
                <ClerkLoaded>
                  <SignedIn>
                    <div className="rounded-2xl border border-hairline bg-surface p-6 sm:p-7 space-y-5 shadow-[var(--shadow-card)]">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-ergo-soft text-ergo shrink-0">
                            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div>
                            <div className="font-semibold text-base text-ink-primary">
                              {t.auth.signedInTitle}
                            </div>
                            <p className="text-xs text-ink-secondary mt-0.5">
                              {t.auth.signedInSubtitle}
                            </p>
                          </div>
                        </div>
                        <UserButton afterSignOutUrl="/login" />
                      </div>
                      <Link
                        href="/"
                        className="flex items-center justify-center w-full min-h-[44px] rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium touch-manipulation transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
                      >
                        {t.auth.continueToWorkspace}
                      </Link>
                    </div>
                  </SignedIn>

                  <SignedOut>
                    {mode === 'sign-in' ? (
                      <SignIn
                        path={authPath}
                        routing="path"
                        signUpUrl="/sign-up"
                        fallbackRedirectUrl="/"
                        appearance={appearance}
                      />
                    ) : (
                      <SignUp
                        path="/sign-up"
                        routing="path"
                        signInUrl="/login"
                        fallbackRedirectUrl="/"
                        appearance={appearance}
                      />
                    )}
                  </SignedOut>
                </ClerkLoaded>
              </Suspense>
            ) : (
              <LocalFallbackForm mode={mode} />
            )}

            {/* Mode Switch Link */}
            <div className="pt-2 text-center">
              <Link
                href={mode === 'sign-in' ? '/sign-up' : '/login'}
                className="inline-flex items-center justify-center min-h-[44px] px-3 text-sm font-medium text-brand hover:text-brand-hover transition-colors"
              >
                {mode === 'sign-in' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
