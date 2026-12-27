'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { arSA, enUS } from '@clerk/localizations';
import { useAppSettings, type Locale, type ThemeMode } from '@/i18n/LocaleProvider';

const ClerkEnabledContext = createContext<boolean>(false);

export function useClerkEnabled(): boolean {
  return useContext(ClerkEnabledContext);
}

/**
 * Builds a Qawam Precision Cobalt & Signal Vermilion Clerk Core 2 appearance object
 * synchronized with Qawam's Light (Alabaster) / Dark (Obsidian CAD) themes and EN/AR typography.
 */
export function buildQawamClerkAppearance(theme: ThemeMode, locale: Locale) {
  const isDark = theme === 'dark';
  const isAr = locale === 'ar';

  return {
    baseTheme: isDark ? dark : undefined,
    layout: {
      socialButtonsPlacement: 'top' as const,
      socialButtonsVariant: 'blockButton' as const,
      shimmer: true,
    },
    variables: {
      colorPrimary: isDark ? '#6382FF' : '#1B3BF5',
      colorTextOnPrimaryBackground: '#FFFFFF',
      colorBackground: isDark ? '#121622' : '#FFFFFF',
      colorInputBackground: isDark ? '#0A0D14' : '#F6F7FA',
      colorInputText: isDark ? '#F2F5FA' : '#0D111D',
      colorText: isDark ? '#F2F5FA' : '#0D111D',
      colorTextSecondary: isDark ? '#B4BDCE' : '#444C5E',
      colorNeutral: isDark ? '#F2F5FA' : '#0D111D',
      colorDanger: isDark ? '#F87171' : '#B91C1C',
      colorSuccess: isDark ? '#2FD4A4' : '#0E7C5F',
      colorWarning: isDark ? '#F59E0B' : '#B45309',
      borderRadius: '0.625rem',
      fontSize: '0.9375rem',
      fontFamily: isAr
        ? 'var(--font-ibm-arabic), var(--font-ibm-sans), system-ui, sans-serif'
        : 'var(--font-ibm-sans), var(--font-ibm-arabic), system-ui, sans-serif',
      fontFamilyButtons: isAr
        ? 'var(--font-ibm-arabic), var(--font-ibm-sans), system-ui, sans-serif'
        : 'var(--font-ibm-sans), var(--font-ibm-arabic), system-ui, sans-serif',
    },
    elements: {
      rootBox: 'w-full',
      cardBox: 'w-full shadow-none',
      card: 'w-full bg-surface border border-hairline rounded-2xl shadow-[var(--shadow-card)] p-6 sm:p-7',
      headerTitle: 'hidden',
      headerSubtitle: 'hidden',
      socialButtonsBlockButton:
        'min-h-[44px] border border-hairline bg-canvas text-ink-primary hover:bg-subtle transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]',
      formFieldLabel: 'text-sm font-medium text-ink-primary mb-1.5',
      formFieldInput:
        'min-h-[44px] bg-canvas border border-hairline text-ink-primary placeholder:text-ink-muted focus:border-brand focus:ring-2 focus:ring-brand-soft transition-[border-color,box-shadow] duration-150',
      formButtonPrimary:
        'min-h-[44px] bg-brand hover:bg-brand-hover text-white font-medium text-sm shadow-none transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]',
      footerActionLink: 'text-brand hover:text-brand-hover font-medium',
      identityPreviewEditButton: 'text-brand hover:text-brand-hover',
      formFieldAction: 'text-brand hover:text-brand-hover font-medium',
      dividerLine: 'bg-hairline',
      dividerText: 'text-ink-muted text-xs',
      footer: 'bg-transparent border-t border-hairline pt-4 mt-4',
      userButtonPopoverCard:
        'bg-surface border border-hairline shadow-[var(--hud-shadow)] rounded-xl',
    },
  };
}

export function QawamClerkProvider({
  publishableKey,
  children,
}: {
  publishableKey?: string;
  children: React.ReactNode;
}) {
  const { locale, theme } = useAppSettings();
  const isEnabled = Boolean(publishableKey && publishableKey.trim().length > 0);

  const appearance = useMemo(
    () => buildQawamClerkAppearance(theme, locale),
    [theme, locale]
  );

  if (!isEnabled) {
    return (
      <ClerkEnabledContext.Provider value={false}>
        {children}
      </ClerkEnabledContext.Provider>
    );
  }

  return (
    <ClerkEnabledContext.Provider value={true}>
      <ClerkProvider
        publishableKey={publishableKey}
        localization={locale === 'ar' ? arSA : enUS}
        appearance={appearance}
        signInUrl="/login"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
        afterSignOutUrl="/login"
      >
        {children}
      </ClerkProvider>
    </ClerkEnabledContext.Provider>
  );
}
