'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingCart, User, LogOut, LayoutDashboard, ChevronDown, Menu, X } from 'lucide-react';
import { AuthUser, clearAuthSession, getStoredUser } from '@/lib/api';
import { readCart } from '@/lib/cart';
import BrandWordmark from './BrandWordmark';

function countCartItems(): number {
  return readCart().reduce((sum, item) => sum + (item.quantity || 0), 0);
}

const CART_REDIRECT = `/login?redirect=${encodeURIComponent('/dashboard/customer?tab=cart')}`;

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setUser(getStoredUser());
      setCartCount(countCartItems());
    };

    sync();
    window.addEventListener('gb-auth-change', sync);
    window.addEventListener('gb-cart-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gb-auth-change', sync);
      window.removeEventListener('gb-cart-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Close the account menu on outside click / Escape. The trigger and the panel
  // both live inside a `[data-account-menu]` wrapper (desktop + mobile).
  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-account-menu]')) return;
      setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const getDashboardPath = useCallback((role?: string) => {
    if (role === 'admin') return '/dashboard/admin';
    if (role === 'store_manager' || role === 'manager') return '/dashboard/manager';
    return '/dashboard/customer';
  }, []);

  const closeMenus = () => {
    setMenuOpen(false);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    clearAuthSession();
    closeMenus();
    router.push('/login');
  };

  const dashboardPath = user ? getDashboardPath(user.role) : '/dashboard/customer';

  const accountMenu = (
    <div
      className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-[#cfe2b8] bg-white p-1.5 shadow-xl"
      role="menu"
      aria-label="Account menu"
    >
      <Link
        href="/profile"
        role="menuitem"
        onClick={closeMenus}
        className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f1710] transition hover:bg-[#eef5e3]"
      >
        <User className="h-4 w-4 text-[#235731]" />
        My Profile
      </Link>
      <Link
        href={dashboardPath}
        role="menuitem"
        onClick={closeMenus}
        className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f1710] transition hover:bg-[#eef5e3]"
      >
        <LayoutDashboard className="h-4 w-4 text-[#235731]" />
        My Dashboard
      </Link>
      <button
        type="button"
        role="menuitem"
        onClick={handleLogout}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#0f1710] transition hover:bg-[#eef5e3]"
      >
        <LogOut className="h-4 w-4 text-[#235731]" />
        Logout
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-[#5fa83a] bg-[linear-gradient(120deg,#87F450_0%,#6CBD45_45%,#7ab84f_75%,#a8dc7a_100%)] text-white opacity-100 shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandWordmark tone="dark" size="md" priority />

        {/* Top-level nav: Home, Shop, Cart */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className="inline-block text-sm font-bold text-white drop-shadow-[0_1px_1px_rgba(15,23,16,0.3)] transition hover:-translate-y-0.5 hover:text-[#ffffff]"
          >
            Home
          </Link>
          <Link
            href="/shop"
            className="inline-block text-sm font-bold text-white drop-shadow-[0_1px_1px_rgba(15,23,16,0.3)] transition hover:-translate-y-0.5 hover:text-[#ffffff]"
          >
            Shop
          </Link>

          {user ? (
            <>
              {/* Cart / account control -> account menu (My Profile, My Dashboard, Logout) */}
              <div className="relative" data-account-menu>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label={`Shopping Cart, ${cartCount} items`}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="btn-lift relative flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white hover:bg-white/30"
                  >
                    <ShoppingCart className="h-5 w-5 text-white" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-black text-[#0f1710]">
                      {cartCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="btn-lift flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white hover:bg-white/30"
                  >
                    <span className="flex items-center">
                      <User className="h-5 w-5 text-white" />
                      <ChevronDown className={`h-3.5 w-3.5 text-white transition ${menuOpen ? 'rotate-180' : ''}`} />
                    </span>
                  </button>
                </div>

                {menuOpen && accountMenu}
              </div>
            </>
          ) : (
            <>
              <Link
                href={CART_REDIRECT}
                aria-label="Shopping Cart"
                className="btn-lift relative flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white hover:bg-white/30"
              >
                <ShoppingCart className="h-5 w-5 text-white" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-black text-[#0f1710]">
                  {cartCount}
                </span>
              </Link>

              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="btn-lift rounded-lg border border-white/70 bg-white/20 px-4 py-2 text-sm font-bold text-white hover:bg-white/30"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="btn-lift rounded-lg border border-[#1b4332]/20 bg-[#14532d] px-4 py-2 text-sm font-bold text-white hover:bg-[#0f3d24]"
                >
                  Register
                </Link>
              </div>
            </>
          )}
        </nav>

        {/* Mobile: cart + menu toggle */}
        <div className="flex items-center gap-3 md:hidden">
          {user ? (
            <div className="relative" data-account-menu>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={`Shopping Cart, ${cartCount} items`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="btn-lift relative flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white"
              >
                <ShoppingCart className="h-4 w-4 text-white" />
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-black text-[#0f1710]">
                  {cartCount}
                </span>
              </button>
              {menuOpen && accountMenu}
            </div>
          ) : (
            <Link
              href={CART_REDIRECT}
              aria-label="Shopping Cart"
              className="btn-lift relative flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white"
            >
              <ShoppingCart className="h-4 w-4 text-white" />
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-black text-[#0f1710]">
                {cartCount}
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="btn-lift rounded-lg border border-white/70 bg-white/20 p-2 text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#cfe2b8] bg-white px-4 py-4 text-[#0f1710] md:hidden">
          <div className="flex flex-col gap-2">
            <Link href="/" onClick={closeMenus} className="rounded-lg px-3 py-2.5 text-sm font-bold text-[#0f1710] hover:bg-[#eef5e3]">
              Home
            </Link>
            <Link href="/shop" onClick={closeMenus} className="rounded-lg px-3 py-2.5 text-sm font-bold text-[#0f1710] hover:bg-[#eef5e3]">
              Shop
            </Link>

            {user ? (
              <>
                <Link href="/profile" onClick={closeMenus} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold text-[#0f1710] hover:bg-[#eef5e3]">
                  <User className="h-4 w-4 text-[#235731]" />
                  My Profile
                </Link>
                <Link href={dashboardPath} onClick={closeMenus} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold text-[#0f1710] hover:bg-[#eef5e3]">
                  <LayoutDashboard className="h-4 w-4 text-[#235731]" />
                  My Dashboard
                </Link>
                <button type="button" onClick={handleLogout} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-bold text-[#0f1710] hover:bg-[#eef5e3]">
                  <LogOut className="h-4 w-4 text-[#235731]" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={closeMenus}
                  className="btn-lift flex-1 rounded-lg border border-[#cfe2b8] bg-white py-2.5 text-center text-sm font-bold text-[#0f1710]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenus}
                  className="btn-lift flex-1 rounded-lg bg-[#14532d] py-2.5 text-center text-sm font-bold text-white"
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
