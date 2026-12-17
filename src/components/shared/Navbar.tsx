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
    <header className="sticky top-0 z-50 border-b border-[#cfe2b8] bg-primary-olive-gradient text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo (On Green Gradient -> White Text) */}
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-on-green">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white ring-1 ring-white/40">
            <Sprout className="h-5 w-5 text-white" />
          </span>
          <span>GreenBasket</span>
        </Link>

        {/* Desktop Nav Links (On Green Gradient -> White Text) */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-semibold text-on-green transition hover:opacity-85">
            Home
          </Link>
          <Link href="/shop" className="text-sm font-semibold text-on-green transition hover:opacity-85">
            Shop
          </Link>

          {user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="flex items-center gap-1.5 text-sm font-semibold text-on-green transition hover:opacity-85"
              >
                <LayoutDashboard className="h-4 w-4 text-white" />
                Dashboard
              </Link>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-white/50 bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-on-green transition hover:bg-white/25"
                >
                  <User className="h-4 w-4 text-white" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-white" />
                </button>

                {/* White Dropdown Card -> Black Text */}
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#cfe2b8] bg-white p-1.5 text-[#0f1710] shadow-lg">
                    <div className="border-b border-[#eef5e3] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#0f1710]">{user.name}</p>
                      <p className="truncate text-xs text-[#0f1710]/75">{user.role.replace('_', ' ')}</p>
                    </div>
                    <Link
                      href={getDashboardPath(user.role)}
                      onClick={() => setDropdownOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#0f1710] hover:bg-[#eef5e3]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#0f1710]" />
                      My Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#0f1710] hover:bg-[#eef5e3]"
                    >
                      <LogOut className="h-4 w-4 text-[#0f1710]" />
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
                className="rounded-lg border border-white/60 bg-white/15 px-4 py-2 text-sm font-semibold text-on-green transition hover:bg-white/25"
              >
                Login
              </Link>
              <Link href="/register" className="btn-primary-green rounded-lg border border-white/60 px-4 py-2 text-sm">
                Register
              </Link>
            </div>
          )}

          {/* Cart Icon */}
          <Link
            href="/dashboard/customer?tab=cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white transition hover:bg-white/25"
          >
            <ShoppingCart className="h-5 w-5 text-white" />
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-[#0f1710]">
              {cartCount}
            </span>
          </Link>
        </nav>

        {/* Mobile Cart + Menu Button */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/dashboard/customer?tab=cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white"
          >
            <ShoppingCart className="h-4 w-4 text-white" />
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#0f1710]">
              {cartCount}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-white/60 bg-white/15 p-2 text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* White Mobile Drawer -> Black Text */}
      {mobileMenuOpen && (
        <div className="border-t border-[#cfe2b8] bg-white px-4 py-4 text-[#0f1710] md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#0f1710] hover:bg-[#eef5e3]"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#0f1710] hover:bg-[#eef5e3]"
            >
              Shop
            </Link>
            {user ? (
              <>
                <Link
                  href={getDashboardPath(user.role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#0f1710] hover:bg-[#eef5e3]"
                >
                  Dashboard ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#0f1710] hover:bg-[#eef5e3]"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg border border-[#cfe2b8] bg-white py-2 text-center text-sm font-semibold text-[#0f1710]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-primary-green flex-1 rounded-lg py-2 text-center text-sm"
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
