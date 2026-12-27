import type { Metadata } from 'next';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './globals.css';
import { LocaleThemeProvider } from '@/i18n/LocaleProvider';
import { QawamClerkProvider } from '@/components/auth/QawamClerkProvider';
import { BRAND_CONFIG } from '@/config/brand';

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name.en} (${BRAND_CONFIG.name.ar}) — ${BRAND_CONFIG.tagline.en}`,
  description: `${BRAND_CONFIG.description.en}. ${BRAND_CONFIG.tagline.en}`,
  applicationName: BRAND_CONFIG.name.en,
  keywords: [
    'Qawam',
    'school furniture ergonomics',
    'ISO 5970',
    'EN 1729',
    'anthropometry',
    '3D parametric CAD',
    'DXF export',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" data-theme="light" suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen bg-canvas text-ink-primary">
        <LocaleThemeProvider>
          <QawamClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
            {children}
          </QawamClerkProvider>
        </LocaleThemeProvider>
      </body>
    </html>
  );
}
