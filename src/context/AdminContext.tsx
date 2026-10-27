'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export interface AdminUserSession {
  id: string;
  username: string;
  role: 'owner' | 'admin';
}

interface AdminContextType {
  isAdmin: boolean;
  isOwner: boolean;
  adminUser: AdminUserSession | null;
  isLoading: boolean;
  refreshAdmin: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType>({
  isAdmin: false,
  isOwner: false,
  adminUser: null,
  isLoading: true,
  refreshAdmin: async () => {},
});

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAdminAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/me');
      if (res.ok) {
        const data = await res.json();
        if (data.admin) {
          setAdminUser(data.admin);
          return;
        }
      }
      setAdminUser(null);
    } catch {
      setAdminUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAdminAuth();
  }, [checkAdminAuth]);

  const isAdmin = Boolean(adminUser);
  const isOwner = adminUser?.role === 'owner';

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        isOwner,
        adminUser,
        isLoading,
        refreshAdmin: checkAdminAuth,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
