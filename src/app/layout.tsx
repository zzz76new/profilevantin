import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { OWNER_PROFILE } from '@/data/ecosystem';
import { publicEnv } from '@/lib/env';
import { SoundProvider } from '@/components/providers/SoundProvider';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = publicEnv.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${OWNER_PROFILE.fullName} — Profile & Ecosystem Hub`,
    template: `%s | ${OWNER_PROFILE.displayName}`,
  },
  description: OWNER_PROFILE.summary,
  applicationName: 'Profile Văn Tín',
  keywords: [
    'Đinh Văn Tín',
    'Văn Tín',
    'Vi mạch bán dẫn',
    'Điện tử',
    'Kỹ thuật phần mềm',
    'ZzzStream',
    'Ecosystem Hub',
  ],
  authors: [{ name: OWNER_PROFILE.fullName, url: siteUrl }],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: siteUrl,
    siteName: `${OWNER_PROFILE.fullName} — Ecosystem Hub`,
    title: `${OWNER_PROFILE.fullName} — Profile & Ecosystem Hub`,
    description: OWNER_PROFILE.summary,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${OWNER_PROFILE.fullName} — Profile & Ecosystem Hub`,
    description: OWNER_PROFILE.summary,
  },
  alternates: {
    canonical: siteUrl,
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    google: 'notranslate',
  },
};

export const viewport: Viewport = {
  themeColor: '#09090B',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      translate="no"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="relative bg-obsidian font-sans text-ink-primary antialiased selection:bg-skyaccent/25 selection:text-ink-primary">
        <div className="ambient-canopy" aria-hidden="true" />
        <div className="film-grain" aria-hidden="true" />
        <SoundProvider>
          <SmoothScrollProvider>{children}</SmoothScrollProvider>
        </SoundProvider>
      </body>
    </html>
  );
}
