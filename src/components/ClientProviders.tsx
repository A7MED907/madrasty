'use client';

import React, { Suspense } from 'react';
import { DeviceProvider } from '@/context/DeviceContext';
import { AdminProvider } from '@/context/AdminContext';
import Navbar from './Navbar';
import BottomNav from './BottomNav';
import Footer from './Footer';
import { usePathname } from 'next/navigation';

function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Desktop-First Admin Dashboard or Full-screen Gate page gets an unconstrained layout
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/closed')) {
    return (
      <div className="min-h-screen w-full bg-[#F6F1E7] text-[#2B2A26] selection:bg-[#5B6B3A] selection:text-white">
        {children}
      </div>
    );
  }

  // The rest of the site is strictly Mobile-First with student bottom nav & header
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F1E7] text-[#2B2A26] selection:bg-[#5B6B3A] selection:text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-28 pt-2">
        {children}
        <Footer />
      </main>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <DeviceProvider>
        <LayoutShell>{children}</LayoutShell>
      </DeviceProvider>
    </AdminProvider>
  );
}
