import type { Metadata, Viewport } from 'next';
import { Cairo, Lalezar } from 'next/font/google';
import './globals.css';
import ClientProviders from '@/components/ClientProviders';
import { brand } from '@/config/brand';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

const lalezar = Lalezar({
  subsets: ['arabic'],
  weight: ['400'],
  variable: '--font-lalezar',
  display: 'swap',
});

function resolveAppUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  const normalized = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
  try {
    return new URL(normalized);
  } catch {
    return new URL('http://localhost:3000');
  }
}

export const metadata: Metadata = {
  metadataBase: resolveAppUrl(),
  title: {
    default: `${brand.name} - ${brand.tagline}`,
    template: `%s | ${brand.name}`,
  },
  description: brand.welcomeMessage,
  keywords: [
    'مدرستي',
    'لوحة إعلانات مدرسية',
    'مفقودات ومقترحات',
    'شكاوى المدرسة',
    'Madrasty School Board',
    'school bulletin board',
  ],
  authors: [{ name: 'Ahmed codes', url: 'https://ahmedcodes.online' }],
  creator: 'Ahmed codes',
  openGraph: {
    title: `${brand.name} - ${brand.tagline}`,
    description: brand.welcomeMessage,
    url: '/',
    siteName: brand.name,
    locale: 'ar_EG',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${brand.name} - ${brand.tagline}`,
    description: brand.welcomeMessage,
    creator: '@ahmedcodes',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/icon.svg', sizes: '180x180' },
    ],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: brand.name,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#5B6B3A', // Olive theme color for PWA
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${lalezar.variable}`}>
      <body className="min-h-screen font-sans antialiased text-[#2B2A26] bg-[#F6F1E7]">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
