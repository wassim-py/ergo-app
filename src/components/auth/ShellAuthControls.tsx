'use client';

import React from 'react';
import Link from 'next/link';
import { SignedIn, SignedOut, UserButton, useUser } from '@clerk/nextjs';
import { LogIn, UserPlus } from 'lucide-react';
import { useAppSettings } from '@/i18n/LocaleProvider';
import { useClerkEnabled } from '@/components/auth/QawamClerkProvider';

function ClerkSidebarIdentity() {
  const { user } = useUser();
  const { t } = useAppSettings();
  const displayName =
    user?.fullName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress ||
    t.common.account;
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-subtle">
      <UserButton afterSignOutUrl="/login" />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-ink-primary truncate">{displayName}</div>
        {email && (
          <div className="text-[11px] text-ink-muted truncate">{email}</div>
        )}
      </div>
    </div>
  );
}

export function ShellAuthControls({
  variant = 'sidebar',
  onNavigate,
}: {
  variant?: 'sidebar' | 'mobile';
  onNavigate?: () => void;
}) {
  const { t } = useAppSettings();
  const clerkEnabled = useClerkEnabled();

  if (variant === 'mobile') {
    if (!clerkEnabled) {
      return (
        <Link
          href="/login"
          onClick={onNavigate}
          aria-label={t.common.signIn}
          className="inline-flex items-center justify-center min-h-[36px] px-2.5 rounded-md bg-brand text-white text-xs font-medium active:scale-[0.97] transition-[transform,background-color] duration-150"
        >
          {t.common.signIn}
        </Link>
      );
    }

    return (
      <>
        <SignedIn>
          <UserButton afterSignOutUrl="/login" />
        </SignedIn>
        <SignedOut>
          <Link
            href="/login"
            onClick={onNavigate}
            className="inline-flex items-center justify-center min-h-[36px] px-2.5 rounded-md bg-brand text-white text-xs font-medium active:scale-[0.97] transition-[transform,background-color] duration-150"
          >
            {t.common.signIn}
          </Link>
        </SignedOut>
      </>
    );
  }

  const signedOutLinks = (
    <div className="grid grid-cols-2 gap-2">
      <Link
        href="/login"
        onClick={onNavigate}
        className="flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium touch-manipulation active:scale-[0.97] transition-[transform,background-color] duration-150 whitespace-nowrap"
      >
        <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{t.common.signIn}</span>
      </Link>
      <Link
        href="/sign-up"
        onClick={onNavigate}
        className="flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 py-2 rounded-lg border border-hairline bg-canvas hover:bg-subtle text-ink-primary text-xs font-medium touch-manipulation active:scale-[0.97] transition-[transform,background-color] duration-150 whitespace-nowrap"
      >
        <UserPlus className="w-3.5 h-3.5 shrink-0 text-brand" aria-hidden="true" />
        <span>{t.common.signUp}</span>
      </Link>
    </div>
  );

  if (!clerkEnabled) {
    return signedOutLinks;
  }

  return (
    <>
      <SignedIn>
        <ClerkSidebarIdentity />
      </SignedIn>
      <SignedOut>{signedOutLinks}</SignedOut>
    </>
  );
}
