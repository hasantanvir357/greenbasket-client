'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ShoppingCart, SlidersHorizontal, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { getStoredUser } from '@/lib/api';
import { addToCart } from '@/lib/cart';
import ProductImage from '@/components/shared/ProductImage';
import { CATEGORY_ICON, type ProductItem } from '@/components/home/FeaturedProducts';
import { SHOP_CATEGORIES, fetchProductsPage } from '@/lib/products';

const CATEGORY_LIST = ['All', ...SHOP_CATEGORIES.map((cat) => cat.name)];

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCategory = searchParams.get('category');
  const urlDiscounted = searchParams.get('discounted') === 'true';

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedDiscounted, setSelectedDiscounted] = useState<boolean | null>(null);
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  const category = selectedCategory ?? urlCategory ?? 'All';
  const discountedOnly = selectedDiscounted ?? urlDiscounted;

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authResolved, setAuthResolved] = useState(false);
  const [canShop, setCanShop] = useState(false);

  useEffect(() => {
    const sync = () => {
      const role = getStoredUser()?.role;
      setCanShop(!role || role === 'customer');
      setAuthResolved(true);
    };
    sync();
    window.addEventListener('gb-auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gb-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Per-card "Added ✓" state. Each product id keeps its own timer so clicking
  // one card never flips the badge on any other card.
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState('');
  const addTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timers = addTimers.current;
    return () => {
      Object.values(timers).forEach((timer) => clearTimeout(timer));
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const markAdded = (id: string) => {
    setAddedIds((prev) => new Set(prev).add(id));
    if (addTimers.current[id]) clearTimeout(addTimers.current[id]);
    addTimers.current[id] = setTimeout(() => {
      delete addTimers.current[id];
      setAddedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 1600);

    setToast('Added to cart');
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast('');
      toastTimer.current = null;
    }, 2200);
  };

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError('');

      try {
        const data = await fetchProductsPage({
          search: search.trim() || undefined,
          category,
          inStock: inStockOnly || undefined,
          discounted: discountedOnly || undefined,
          maxPrice: maxPrice.trim() && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : undefined,
          page,
          limit: 6,
        });

        if (!active) return;
        setProducts(data.products);
        setTotalPages(data.totalPages);
        setTotalItems(data.total);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load shop items');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, inStockOnly, discountedOnly, maxPrice, page]);

  const handleAddToCart = (item: ProductItem) => {
    const user = getStoredUser();
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent('/shop')}`);
      return;
    }

    const productId = item._id;
    if (!productId) return;

    const effectivePrice = item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;

    addToCart(
      {
        productId,
        name: item.name,
        price: effectivePrice,
        unit: item.unit,
        image: item.image,
        storeName: item.storeName,
      },
      1,
    );

    markAdded(productId);
  };

  return (
    <div className="bg-white text-[#0f1710]">
      {/* Header Banner */}
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold text-on-green sm:text-4xl">GreenBasket Grocery Shop</h1>
          <p className="mt-2 text-sm text-on-green sm:text-base">
            Search fresh groceries, filter by category or discount, and add items to your cart.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search & Filter Bar */}
        <div className="mb-8 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-5 text-[#0f1710]">
          {/* Category Filter Pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            {CATEGORY_LIST.map((cat) => {
              const Icon = CATEGORY_ICON[cat] || CATEGORY_ICON.All;
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  className={`btn-lift inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                    active
                      ? 'border-transparent bg-primary-olive-gradient text-white shadow-sm'
                      : 'border-[#cfe2b8] bg-white text-[#0f1710] hover:border-[#a8dc7a]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-white' : 'text-[#6CBD45]'}`} />
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Search Input */}
            <div className="relative md:col-span-6">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search vegetables, fruits, milk, spices..."
                className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/50 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>

            {/* Max Price Filter */}
            <div className="md:col-span-3">
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max price (৳)"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm text-[#0f1710] placeholder:text-[#0f1710]/50 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>

            {/* Reset */}
            <div className="md:col-span-3">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('All');
                  setInStockOnly(false);
                  setSelectedDiscounted(false);
                  setMaxPrice('');
                  setPage(1);
                  router.replace('/shop');
                }}
                className="w-full rounded-xl border border-[#cfe2b8] bg-white px-4 py-2.5 text-sm font-semibold text-[#0f1710] transition hover:bg-[#eef5e3]"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {/* Toggle Pills + Result Count */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#cfe2b8]/70 pt-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f1710]">
                <SlidersHorizontal className="h-4 w-4" />
                Quick Filters:
              </span>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#cfe2b8] bg-white px-3.5 py-1 text-xs font-semibold text-[#0f1710]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#6cbd45]"
                />
                In Stock Only
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#cfe2b8] bg-white px-3.5 py-1 text-xs font-semibold text-[#0f1710]">
                <input
                  type="checkbox"
                  checked={discountedOnly}
                  onChange={(e) => {
                    setSelectedDiscounted(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#6cbd45]"
                />
                Discounted Items
              </label>
            </div>

            <p className="text-xs font-semibold text-[#0f1710]/75">
              Showing {products.length} of {totalItems} items
            </p>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl border border-[#cfe2b8] bg-white p-5" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#cfe2b8] bg-white p-10 text-center text-[#0f1710]">
            <p className="text-base font-bold">Could not load products</p>
            <p className="mt-1 text-sm text-[#0f1710]/75">{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-10 text-center text-[#0f1710]">
            <p className="text-base font-bold">No matching groceries found</p>
            <p className="mt-1 text-sm text-[#0f1710]/75">
              Try changing your search keyword or clearing active filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((item) => {
              const effectivePrice = item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;

              return (
                <div
                  key={item._id || item.name}
                  className="flex flex-col justify-between rounded-2xl border border-[#cfe2b8] bg-white p-5 text-[#0f1710] shadow-xs transition hover:shadow-md"
                >
                  <div>
                    <div className="relative mb-4 h-44 overflow-hidden rounded-xl bg-soft-olive-gradient">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 33vw"
                      />
                      {item.stock <= 0 && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0f1710]/55">
                          <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-black uppercase tracking-wide text-red-600 shadow-sm">
                            Stock Out
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-primary-olive-gradient px-2.5 py-0.5 font-bold text-on-green">
                        {item.category}
                      </span>
                      <span className="font-medium text-[#0f1710]/70">
                        {item.stock > 0 ? `Stock: ${item.stock}` : 'Out of Stock'}
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-lg font-bold text-[#0f1710]">{item.name}</h2>
                    <p className="mt-1 line-clamp-2 text-sm text-[#0f1710]/75">{item.description}</p>
                    <p className="mt-2 text-xs font-medium text-[#0f1710]/65">Store: {item.storeName}</p>
                  </div>

                  <div className="mt-5 border-t border-[#eef5e3] pt-4">
                    <div className="mb-3 flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-[#0f1710]">৳{effectivePrice}</span>
                      <span className="text-xs text-[#0f1710]/70">/ {item.unit}</span>
                      {item.discountPrice && item.discountPrice > 0 && (
                        <span className="text-xs line-through text-[#0f1710]/50">৳{item.price}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/products/${item._id}`}
                        className={`rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-center text-xs font-bold text-[#0f1710] transition hover:bg-[#eef5e3] ${authResolved && canShop ? 'flex-1' : 'w-full'}`}
                      >
                        Details
                      </Link>
                      {authResolved && canShop && (
                        <button
                          type="button"
                          disabled={item.stock <= 0 || addedIds.has(item._id)}
                          onClick={() => handleAddToCart(item)}
                          className="btn-primary-green inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs disabled:opacity-50"
                        >
                          {addedIds.has(item._id) ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-white" />
                              Added ✓
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5 text-white" />
                              Add to Cart
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#cfe2b8] bg-white px-4 py-2 text-sm font-semibold text-[#0f1710] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>

            <span className="rounded-xl bg-primary-olive-gradient px-4 py-2 text-sm font-bold text-on-green">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#cfe2b8] bg-white px-4 py-2 text-sm font-semibold text-[#0f1710] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-xl border border-[#6cbd45] bg-[#14532d] px-4 py-3 text-sm font-bold text-white shadow-lg">
            <Check className="h-4 w-4 text-white" />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#0f1710]">Loading shop...</div>}
    >
      <ShopContent />
    </Suspense>
  );
}
