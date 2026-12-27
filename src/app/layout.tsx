import type { Metadata } from 'next';
import {
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
  Space_Grotesk,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';
import { LocaleThemeProvider } from '@/i18n/LocaleProvider';
import { QawamClerkProvider } from '@/components/auth/QawamClerkProvider';
import { BRAND_CONFIG } from '@/config/brand';

const ibmSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-sans',
  display: 'swap',
  adjustFontFallback: false,
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-arabic',
  display: 'swap',
  adjustFontFallback: false,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
  adjustFontFallback: false,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  adjustFontFallback: false,
});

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
    <html
      lang="en"
      dir="ltr"
      data-theme="light"
      suppressHydrationWarning
      className={`${ibmSans.variable} ${ibmArabic.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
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
