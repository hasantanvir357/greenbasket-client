'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { AuthUser, getStoredUser } from '@/lib/api';

export type UserRole = 'customer' | 'store_manager' | 'admin';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: Array<UserRole>;
}

function getDashboardByRole(role: string) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'store_manager' || role === 'manager') return '/dashboard/manager';
  return '/dashboard/customer';
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorizedUser, setAuthorizedUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const verifyAccess = () => {
      if (!active) return;

      const user = getStoredUser();

      if (!user) {
        setAuthorizedUser(null);
        setChecking(true);
        router.replace(`/login?redirect=${encodeURIComponent(pathname || '/')}`);
        return;
      }

      // The API stores managers as `manager`; legacy clients used `store_manager`.
      const currentRole: UserRole = user.role === 'manager' ? 'store_manager' : (user.role as UserRole);
      if (!allowedRoles.includes(currentRole)) {
        setAuthorizedUser(null);
        setChecking(true);
        router.replace(getDashboardByRole(user.role));
        return;
      }

      setAuthorizedUser(user);
      setChecking(false);
    };

    verifyAccess();
    window.addEventListener('gb-auth-change', verifyAccess);
    window.addEventListener('storage', verifyAccess);
    return () => {
      active = false;
      window.removeEventListener('gb-auth-change', verifyAccess);
      window.removeEventListener('storage', verifyAccess);
    };
  }, [allowedRoles, pathname, router]);

  if (checking || !authorizedUser) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center text-[#0f1710]">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-olive-gradient text-white shadow-sm">
          <ShieldCheck className="h-6 w-6 animate-pulse text-white" />
        </div>
        <p className="text-sm font-bold text-[#0f1710]">Verifying access permissions...</p>
      </div>
    );
  }

  return <>{children}</>;
}
