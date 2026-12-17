'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Sprout, User, LogOut, LayoutDashboard, ChevronDown, Menu, X } from 'lucide-react';
import { AuthUser, clearAuthSession, getStoredUser } from '@/lib/api';

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const syncState = () => {
    setUser(getStoredUser());
    try {
      const cartRaw = localStorage.getItem('gb_cart');
      if (!cartRaw) {
        setCartCount(0);
        return;
      }
      const items = JSON.parse(cartRaw) as Array<{ quantity?: number }>;
      const totalQty = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
      setCartCount(totalQty);
    } catch {
      setCartCount(0);
    }
  };

  useEffect(() => {
    syncState();
    window.addEventListener('gb-auth-change', syncState);
    window.addEventListener('gb-cart-change', syncState);
    window.addEventListener('storage', syncState);
    return () => {
      window.removeEventListener('gb-auth-change', syncState);
      window.removeEventListener('gb-cart-change', syncState);
      window.removeEventListener('storage', syncState);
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
    <header className="sticky top-0 z-50 border-b border-[#d8e3cf] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#235731]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-gradient text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </span>
          <span>
            Green<span className="text-[#6b8e23]">Basket</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-[#1b2a1e] transition hover:text-[#2e6f40]">
            Home
          </Link>
          <Link href="/shop" className="text-sm font-medium text-[#1b2a1e] transition hover:text-[#2e6f40]">
            Shop
          </Link>

          {user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="flex items-center gap-1.5 text-sm font-medium text-[#1b2a1e] transition hover:text-[#2e6f40]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#588157]" />
                Dashboard
              </Link>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-[#d8e3cf] bg-[#f3f8ec] px-3 py-1.5 text-sm font-medium text-[#1b2a1e] transition hover:bg-[#e5f0d8]"
                >
                  <User className="h-4 w-4 text-[#2e6f40]" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-[#526355]" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#d8e3cf] bg-white p-1.5 shadow-lg">
                    <div className="border-b border-[#eef4e6] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#1b2a1e]">{user.name}</p>
                      <p className="truncate text-xs text-[#526355]">{user.role.replace('_', ' ')}</p>
                    </div>
                    <Link
                      href={getDashboardPath(user.role)}
                      onClick={() => setDropdownOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#1b2a1e] hover:bg-[#f3f8ec]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#2e6f40]" />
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
                className="rounded-lg border border-[#c8d8bc] px-4 py-2 text-sm font-medium text-[#235731] transition hover:bg-[#f3f8ec]"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-olive-gradient px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:opacity-95"
              >
                Register
              </Link>
            </div>
          )}

          {/* Cart Icon with Dynamic Count */}
          <Link
            href="/dashboard/customer?tab=cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#d8e3cf] bg-[#f7faf4] text-[#235731] transition hover:bg-[#e5f0d8]"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2e6f40] px-1 text-xs font-bold text-white">
              {cartCount}
            </span>
          </Link>
        </nav>

        {/* Mobile Cart + Menu Button */}
        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/dashboard/customer?tab=cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#d8e3cf] bg-[#f7faf4] text-[#235731]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2e6f40] px-1 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-[#d8e3cf] p-2 text-[#1b2a1e]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#d8e3cf] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#1b2a1e] hover:bg-[#f3f8ec]"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#1b2a1e] hover:bg-[#f3f8ec]"
            >
              Shop
            </Link>
            {user ? (
              <>
                <Link
                  href={getDashboardPath(user.role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#1b2a1e] hover:bg-[#f3f8ec]"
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
                  className="flex-1 rounded-lg border border-[#c8d8bc] py-2 text-center text-sm font-medium text-[#235731]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg bg-olive-gradient py-2 text-center text-sm font-medium text-white"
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
