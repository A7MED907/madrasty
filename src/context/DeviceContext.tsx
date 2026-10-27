'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DeviceSession } from '@/types/database';

interface DeviceContextType {
  device: DeviceSession | null;
  isLoading: boolean;
  updateDisplayName: (name: string) => void;
  refreshDevice: () => Promise<void>;
}

const DeviceContext = createContext<DeviceContextType | undefined>(undefined);

export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const [device, setDevice] = useState<DeviceSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const syncDevice = useCallback(async (forcedClassCode?: string) => {
    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('madrasty_device_token') : null;
      const storedName = typeof window !== 'undefined' ? localStorage.getItem('madrasty_display_name') : null;

      // Extract ?c=2B from URL if present
      let qrClassCode = forcedClassCode;
      let shouldStripParam = false;
      if (!qrClassCode && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const codeInUrl = params.get('c');
        if (codeInUrl) {
          qrClassCode = codeInUrl;
          shouldStripParam = true;
        }
      }

      const res = await fetch(`/api/device/sync${qrClassCode ? `?c=${encodeURIComponent(qrClassCode)}` : ''}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(storedToken ? { 'x-device-token': storedToken } : {}),
        },
        body: JSON.stringify({
          displayName: storedName || undefined,
          classCode: qrClassCode,
        }),
      });

      if (res.ok) {
        const data: DeviceSession = await res.json();
        setDevice(data);
        if (typeof window !== 'undefined') {
          if (data.token) localStorage.setItem('madrasty_device_token', data.token);
          if (data.deviceId) localStorage.setItem('madrasty_device_id', data.deviceId);
          if (data.displayName) localStorage.setItem('madrasty_display_name', data.displayName);

          // Strip ?c= param from URL after binding
          if (shouldStripParam) {
            const url = new URL(window.location.href);
            url.searchParams.delete('c');
            const cleanSearch = url.searchParams.toString();
            const cleanUrl = url.pathname + (cleanSearch ? `?${cleanSearch}` : '') + url.hash;
            window.history.replaceState({}, '', cleanUrl);
          }
        }
      }
    } catch (err) {
      console.error('Failed to sync device session:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    syncDevice();
  }, [syncDevice]);

  const updateDisplayName = (name: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('madrasty_display_name', name);
    }
    setDevice((prev) => (prev ? { ...prev, displayName: name } : null));
  };

  return (
    <DeviceContext.Provider
      value={{
        device,
        isLoading,
        updateDisplayName,
        refreshDevice: syncDevice,
      }}
    >
      {children}
    </DeviceContext.Provider>
  );
}

export function useDevice() {
  const context = useContext(DeviceContext);
  if (!context) {
    throw new Error('useDevice must be used within a DeviceProvider');
  }
  return context;
}
