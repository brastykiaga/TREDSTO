import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TREDSTO — Trading Operations Center',
  description: 'Know your bots. Know your money.',
  applicationName: 'TREDSTO',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'TREDSTO',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b0f14',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface text-slate-100">{children}</body>
    </html>
  );
}