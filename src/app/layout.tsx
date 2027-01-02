import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { OWNER_PROFILE } from '@/data/ecosystem';
import { publicEnv } from '@/lib/env';
import { SoundProvider } from '@/components/providers/SoundProvider';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import { NavigationChromeProvider } from '@/components/providers/NavigationChromeProvider';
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

const siteTitle = 'Tín Aka Dev — Vi mạch, Điện tử & Web';
const siteUrl = publicEnv.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: '%s | Tín Aka Dev',
  },
  description: OWNER_PROFILE.summary,
  applicationName: siteTitle,
  keywords: [
    'Tín Aka Dev',
    'Đinh Văn Tín',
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
    siteName: siteTitle,
    title: siteTitle,
    description: OWNER_PROFILE.summary,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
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

const INTRO_PREPAINT_SCRIPT = `try{if(location.pathname==='/'&&matchMedia('(min-width: 768px)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&sessionStorage.getItem('vt-intro-seen')!=='1'){var r=document.documentElement;r.classList.add('vt-intro-pending');setTimeout(function(){r.classList.remove('vt-intro-pending')},2500)}}catch(e){}`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html
      lang="vi"
      translate="no"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: INTRO_PREPAINT_SCRIPT }} />
      </head>
      <body className="relative bg-obsidian font-sans text-ink-primary antialiased selection:bg-skyaccent/25 selection:text-ink-primary">
        <div className="ambient-canopy" aria-hidden="true" />
        <div className="film-grain" aria-hidden="true" />
        <SoundProvider>
          <SmoothScrollProvider>
            <NavigationChromeProvider>{children}</NavigationChromeProvider>
          </SmoothScrollProvider>
        </SoundProvider>
      </body>
    </html>
  );
}
