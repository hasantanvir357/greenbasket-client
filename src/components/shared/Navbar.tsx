'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Sprout, User, LogOut, LayoutDashboard, ChevronDown, Menu, X } from 'lucide-react';
import { AuthUser, clearAuthSession, getStoredUser } from '@/lib/api';

function readCartCountFromStorage(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cartRaw = localStorage.getItem('gb_cart');
    if (!cartRaw) return 0;
    const items = JSON.parse(cartRaw) as Array<{ quantity?: number }>;
    return items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  } catch {
    return 0;
  }
}

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [cartCount, setCartCount] = useState<number>(() => readCartCountFromStorage());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleSync = () => {
      setUser(getStoredUser());
      setCartCount(readCartCountFromStorage());
    };

    window.addEventListener('gb-auth-change', handleSync);
    window.addEventListener('gb-cart-change', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('gb-auth-change', handleSync);
      window.removeEventListener('gb-cart-change', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const getDashboardPath = (role?: string) => {
    if (role === 'admin') return '/dashboard/admin';
    if (role === 'store_manager') return '/dashboard/manager';
    return '/dashboard/customer';
  };

  const handleLogout = () => {
    clearAuthSession();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#cfe3c2] bg-olive-gradient/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#182b1d]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8fb369]/50 bg-white/85 text-[#2b7a4b] shadow-sm">
            <Sprout className="h-5 w-5" />
          </span>
          <span>
            Green<span className="text-[#2b7a4b]">Basket</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-semibold text-[#182b1d] transition hover:text-[#21613b]">
            Home
          </Link>
          <Link href="/shop" className="text-sm font-semibold text-[#182b1d] transition hover:text-[#21613b]">
            Shop
          </Link>

          {user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="flex items-center gap-1.5 text-sm font-semibold text-[#182b1d] transition hover:text-[#21613b]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#2b7a4b]" />
                Dashboard
              </Link>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-[#a8c983] bg-white/90 px-3 py-1.5 text-sm font-semibold text-[#182b1d] transition hover:bg-white"
                >
                  <User className="h-4 w-4 text-[#2b7a4b]" />
                  <span className="max-w-30 truncate">{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-[#4f6654]" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#cfe3c2] bg-white p-1.5 shadow-lg">
                    <div className="border-b border-[#ebf5e3] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#182b1d]">{user.name}</p>
                      <p className="truncate text-xs text-[#4f6654]">{user.role.replace('_', ' ')}</p>
                    </div>
                    <Link
                      href={getDashboardPath(user.role)}
                      onClick={() => setDropdownOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#182b1d] hover:bg-[#ebf5e3]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#2b7a4b]" />
                      My Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg border border-[#8fb369] bg-white/85 px-4 py-2 text-sm font-semibold text-[#182b1d] transition hover:bg-white"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#2b7a4b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#21613b]"
              >
                Register
              </Link>
            </div>
          )}

          {/* Cart Icon with Dynamic Count */}
          <Link
            href="/dashboard/customer?tab=cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#8fb369] bg-white/90 text-[#182b1d] transition hover:bg-white"
          >
            <ShoppingCart className="h-5 w-5 text-[#2b7a4b]" />
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2b7a4b] px-1 text-xs font-bold text-white">
              {cartCount}
            </span>
          </Link>
        </nav>

        {/* Mobile Cart + Menu Button */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/dashboard/customer?tab=cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#8fb369] bg-white/90 text-[#2b7a4b]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2b7a4b] px-1 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-[#8fb369] bg-white/85 p-2 text-[#182b1d]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#cfe3c2] bg-[#f5fbf2] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#182b1d] hover:bg-[#ebf5e3]"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#182b1d] hover:bg-[#ebf5e3]"
            >
              Shop
            </Link>
            {user ? (
              <>
                <Link
                  href={getDashboardPath(user.role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#182b1d] hover:bg-[#ebf5e3]"
                >
                  Dashboard ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg border border-[#8fb369] bg-white py-2 text-center text-sm font-semibold text-[#182b1d]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg bg-[#2b7a4b] py-2 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
