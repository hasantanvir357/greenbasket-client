'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight, PackageOpen, Carrot, Apple, Milk, Flame, Beef, Wheat, CupSoda } from 'lucide-react';
import { apiRequest } from '@/lib/api';

export interface ProductItem {
  _id: string;
  name: string;
  description: string;
  category: string;
  storeName: string;
  unit: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  image: string;
  isFeatured?: boolean;
}

interface ProductsResponse {
  success: boolean;
  products: ProductItem[];
}

const CATEGORY_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Vegetables: Carrot,
  Fruits: Apple,
  Dairy: Milk,
  Spices: Flame,
  Meat: Beef,
  Bakery: Wheat,
  Beverages: CupSoda,
};

export default function FeaturedProducts() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadFeatured = async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<ProductsResponse>('/api/products?featured=true&limit=6');
        if (!active) return;
        if (data.products && data.products.length > 0) {
          setProducts(data.products);
        } else {
          const fallback = await apiRequest<ProductsResponse>('/api/products?limit=6');
          if (active) setProducts(fallback.products || []);
        }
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
                key={item._id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -5 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: idx * 0.04 }}
                className="flex flex-col justify-between rounded-2xl border border-[#cfe2b8] bg-white p-5 text-[#0f1710] shadow-sm hover:shadow-md"
              >
                <div>
                  <div className="relative mb-4 h-44 overflow-hidden rounded-xl bg-soft-olive-gradient">
                    <Image src={item.image} alt={item.name} fill unoptimized className="object-cover transition duration-300 hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 33vw" />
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
                <div className="mt-5 flex items-center justify-between border-t border-[#eef5e3] pt-4">
                  <div>
                    <span className="text-lg font-extrabold text-[#0f1710]">৳{effectivePrice}</span>
                    <span className="ml-1 text-xs text-[#0f1710]/70">/ {item.unit}</span>
                    {item.discountPrice && item.discountPrice > 0 && <span className="ml-2 text-xs text-[#0f1710]/50 line-through">৳{item.price}</span>}
                  </div>
                  <Link href={`/products/${item._id}`} className="btn-primary-green inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs">
                    <ShoppingBag className="h-3.5 w-3.5 text-white" />
                    Details
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}
