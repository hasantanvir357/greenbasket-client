'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ShoppingCart, SlidersHorizontal, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { apiRequest, getStoredUser } from '@/lib/api';
import type { ProductItem } from '@/components/home/FeaturedProducts';

interface ShopApiResponse {
  success: boolean;
  products: ProductItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const CATEGORY_OPTIONS = ['All', 'Vegetables', 'Fruits', 'Dairy', 'Spices', 'Beverages', 'Bakery'];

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
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', '6');

        if (search.trim()) params.set('search', search.trim());
        if (category && category !== 'All') params.set('category', category);
        if (inStockOnly) params.set('inStock', 'true');
        if (discountedOnly) params.set('discounted', 'true');
        if (maxPrice.trim() && !Number.isNaN(Number(maxPrice))) {
          params.set('maxPrice', maxPrice.trim());
        }

        const data = await apiRequest<ShopApiResponse>(`/api/products?${params.toString()}`);

        if (!active) return;
        setProducts(data.products || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalItems(data.pagination?.total || 0);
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
      router.push(`/login?redirect=/shop`);
      return;
    }

    const effectivePrice = item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;

    try {
      const raw = localStorage.getItem('gb_cart');
      const cart: Array<{
        productId: string;
        name: string;
        price: number;
        unit: string;
        image: string;
        storeName: string;
        quantity: number;
      }> = raw ? JSON.parse(raw) : [];

      const existingIdx = cart.findIndex((c) => c.productId === item._id);
      if (existingIdx > -1) {
        cart[existingIdx].quantity += 1;
      } else {
        cart.push({
          productId: item._id,
          name: item.name,
          price: effectivePrice,
          unit: item.unit,
          image: item.image,
          storeName: item.storeName,
          quantity: 1,
        });
      }

      localStorage.setItem('gb_cart', JSON.stringify(cart));
      window.dispatchEvent(new Event('gb-cart-change'));
      setAddedId(item._id);
      setTimeout(() => setAddedId(null), 1400);
    } catch {
      // ignore storage write issues
    }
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Search Input */}
            <div className="relative md:col-span-5">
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

            {/* Category Select */}
            <div className="md:col-span-3">
              <select
                value={category}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f1710] focus:border-[#6cbd45] focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Max Price Filter */}
            <div className="md:col-span-2">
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
            <div className="md:col-span-2">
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
                  key={item._id}
                  className="flex flex-col justify-between rounded-2xl border border-[#cfe2b8] bg-white p-5 text-[#0f1710] shadow-xs transition hover:shadow-md"
                >
                  <div>
                    <div className="relative mb-4 h-44 overflow-hidden rounded-xl bg-soft-olive-gradient">
                      <Image src={item.image} alt={item.name} fill unoptimized className="object-cover" sizes="(max-width: 1024px) 100vw, 33vw" />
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
                        className="flex-1 rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-center text-xs font-bold text-[#0f1710] transition hover:bg-[#eef5e3]"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        disabled={item.stock <= 0}
                        onClick={() => handleAddToCart(item)}
                        className="btn-primary-green inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs disabled:opacity-50"
                      >
                        {addedId === item._id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-white" />
                            Added
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="h-3.5 w-3.5 text-white" />
                            Add to Cart
                          </>
                        )}
                      </button>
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
