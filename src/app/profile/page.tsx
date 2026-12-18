'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Mail, ShieldCheck, Store, User, IdCard } from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import BrandWordmark from '@/components/shared/BrandWordmark';
import ProductImage from '@/components/shared/ProductImage';
import { AuthUser, clearAuthSession, getStoredUser } from '@/lib/api';

const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  store_manager: 'Store Manager',
  manager: 'Store Manager',
  admin: 'Administrator',
};

function getDashboardPath(role?: string) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'store_manager' || role === 'manager') return '/dashboard/manager';
  return '/dashboard/customer';
}

function ProfileContent() {
  const router = useRouter();
  const user: AuthUser | null = getStoredUser();

  const handleLogout = () => {
    clearAuthSession();
    router.push('/login');
  };

  if (!user) return null;

  const dashboardPath = getDashboardPath(user.role);

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-9 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold text-on-green">My Profile</h1>
          <p className="mt-1 text-sm text-on-green">Your GreenBasket account details in one place.</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#cfe2b8] bg-white shadow-xs">
          <div className="bg-soft-olive-gradient px-6 py-6">
            <BrandWordmark tone="light" size="md" />
          </div>

          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
            <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#cfe2b8] bg-white">
              <ProductImage
                src={user.photoURL}
                alt={user.name}
                fill
                className="object-cover"
                sizes="96px"
              />
            </span>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-extrabold text-[#0f1710]">{user.name}</h2>
              <p className="mt-1 flex items-center gap-2 break-all text-sm text-[#0f1710]/75">
                <Mail className="h-4 w-4 shrink-0" />
                {user.email}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-white" />
                  {ROLE_LABELS[user.role] || user.role}
                </span>
                {user.assignedStore ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-bold text-[#0f1710]">
                    <Store className="h-3.5 w-3.5" />
                    {user.assignedStore}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-bold text-[#0f1710]">
                  <IdCard className="h-3.5 w-3.5" />
                  ID: {user._id}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[#eef5e3] p-6 sm:grid-cols-3">
            <Link
              href={dashboardPath}
              className="btn-primary-green inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm"
            >
              <LayoutDashboard className="h-4 w-4 text-white" />
              My Dashboard
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] bg-white px-4 py-3 text-sm font-bold text-[#0f1710] transition hover:bg-[#eef5e3]"
            >
              <User className="h-4 w-4" />
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['customer', 'store_manager', 'admin']}>
      <ProfileContent />
    </ProtectedRoute>
  );
}
