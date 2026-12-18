import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { WarmupBeacon } from '@/components/WarmupBeacon';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['600', '700'],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'PantryChef — Plan Meals From Your Kitchen',
  description:
    'Track pantry expiry dates, plan weekly meals, auto-generate smart shopping lists, and create GraphRAG recipes from ingredients you already have.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen bg-[#FAF9F5] text-[#16231B] antialiased pb-20 md:pb-8">
        <WarmupBeacon />
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
