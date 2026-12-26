'use client';

import React from 'react';
import { Printer } from 'lucide-react';
import { useAppSettings } from '@/i18n/LocaleProvider';

export function PrintButton() {
  const { t } = useAppSettings();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ergo text-white text-xs font-medium active:scale-[0.98]"
    >
      <Printer className="w-3.5 h-3.5" />
      <span>{t.common.printPdf}</span>
    </button>
  );
}
