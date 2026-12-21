'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight, PackageOpen, ShoppingBasket, Carrot, Fish, Egg, Milk, Apple, Beef, Flame, Wheat, CupSoda, ShoppingCart, Check } from 'lucide-react';
import { getStoredUser } from '@/lib/api';
import { addToCart } from '@/lib/cart';
import ProductImage from '@/components/shared/ProductImage';
import { fetchProductsPage, type ProductItem } from '@/lib/products';

export type { ProductItem };

const CATEGORY_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  All: ShoppingBasket,
  Vegetables: Carrot,
  Meats: Beef,
  Fish: Fish,
  Eggs: Egg,
  Milk: Milk,
  'Seasonal Fruits': Apple,
  // Legacy API categories
  Fruits: Apple,
  Meat: Beef,
  Dairy: Milk,
  Spices: Flame,
  Bakery: Wheat,
  Beverages: CupSoda,
};

export { CATEGORY_ICON };

export default function FeaturedProducts() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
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

  // Independent per-card "Added ✓" state (one timer per product id).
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

  const handleAddToCart = (item: ProductItem) => {
    if (!getStoredUser()) {
      router.push(`/login?redirect=${encodeURIComponent('/')}`);
      return;
    }
    if (!item._id) return;

    const effectivePrice = item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;
    addToCart(
      {
        productId: item._id,
        name: item.name,
        price: effectivePrice,
        unit: item.unit,
        image: item.image,
        storeName: item.storeName,
      },
      1,
    );
    markAdded(item._id);
  };

  useEffect(() => {
    let active = true;
    const loadFeatured = async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError('');
      try {
        const data = await fetchProductsPage({ limit: 6 });
        if (active) setProducts(data.products);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load products');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-white">
            Featured Selection
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0f1710] sm:text-3xl">Fresh Picks for Your Basket</h2>
          <p className="mt-1 text-sm text-[#0f1710]/75">Live items fetched from GreenBasket inventory.</p>
        </div>

        <Link href="/shop" className="btn-primary-green inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm">
          View All in Shop
          <ArrowRight className="h-4 w-4 text-white" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl border border-[#cfe2b8] bg-white p-5" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#cfe2b8] bg-white p-8 text-center text-[#0f1710]">
          <PackageOpen className="mx-auto mb-3 h-10 w-10 text-[#6CBD45]" />
          <p className="font-semibold">Products unavailable right now</p>
          <p className="mt-1 text-sm text-[#0f1710]/75">{error}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-[#cfe2b8] bg-white p-8 text-center text-[#0f1710]">
          <p className="font-semibold">No products found yet</p>
          <p className="mt-1 text-sm text-[#0f1710]/75">Add products from the store dashboard or seed your MongoDB collection to display items here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((item, idx) => {
            const effectivePrice = item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;
            const CatIcon = CATEGORY_ICON[item.category] || Carrot;
            return (
              <motion.div
                key={item._id || item.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -5 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: idx * 0.04 }}
                className="flex flex-col justify-between rounded-2xl border border-[#cfe2b8] bg-white p-5 text-[#0f1710] shadow-sm hover:shadow-md"
              >
                <div>
                  <div className="relative mb-4 h-44 overflow-hidden rounded-xl bg-soft-olive-gradient">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover transition duration-300 hover:scale-[1.03]"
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
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-olive-gradient px-2.5 py-1 font-bold text-white">
                      <CatIcon className="h-3.5 w-3.5 text-white" />
                      {item.category}
                    </span>
                    <span className="font-medium text-[#0f1710]/70">{item.storeName}</span>
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-[#0f1710]">{item.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#0f1710]/75">{item.description}</p>
                </div>
                <div className="mt-5 space-y-3 border-t border-[#eef5e3] pt-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-lg font-extrabold text-[#0f1710]">৳{effectivePrice}</span>
                      <span className="ml-1 text-xs text-[#0f1710]/70">/ {item.unit}</span>
                      {item.discountPrice && item.discountPrice > 0 && (
                        <span className="ml-2 text-xs text-[#0f1710]/50 line-through">৳{item.price}</span>
                      )}
                    </div>
                    <span className={`text-xs font-bold ${item.stock > 0 ? 'text-[#2e6f40]' : 'text-red-600'}`}>
                      {item.stock > 0 ? `Stock ${item.stock}` : 'Out of stock'}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/products/${item._id}`}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-xs font-bold text-[#0f1710] transition hover:bg-[#eef5e3] ${authResolved && canShop ? 'flex-1' : 'w-full'}`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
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
              </motion.div>
            );
          })}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-xl border border-[#6cbd45] bg-[#14532d] px-4 py-3 text-sm font-bold text-white shadow-lg">
          <Check className="h-4 w-4 text-white" />
          {toast}
        </div>
      )}
    </section>
  );
}
