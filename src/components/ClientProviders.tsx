'use client';

import React, { Suspense } from 'react';
import { DeviceProvider } from '@/context/DeviceContext';
import { AdminProvider } from '@/context/AdminContext';
import Header from './Header';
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#2B2A26] selection:bg-[#5B6B3A] selection:text-white">
      <Header />
      <div className="flex-1 flex flex-col">
        {children}
      </div>
      <Footer />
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
