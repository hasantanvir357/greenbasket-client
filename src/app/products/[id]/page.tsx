'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingCart, Store, PackageCheck, Minus, Plus, Check, Tag } from 'lucide-react';
import { apiRequest, getStoredUser } from '@/lib/api';
import type { ProductItem } from '@/components/home/FeaturedProducts';

interface SingleProductResponse {
  success: boolean;
  product: ProductItem;
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-96 animate-pulse rounded-3xl border border-[#cfe2b8] bg-[#eef5e3]" />
    </div>
  );
}

function ProductDetails() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params?.id;

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!productId) return;
    let active = true;

    const loadProduct = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError('');

      try {
        const data = await apiRequest<SingleProductResponse>(`/api/products/${productId}`);
        if (!active) return;
        setProduct(data.product);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load product details');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProduct();
    return () => {
      active = false;
    };
  }, [productId]);

  const handleAddToCart = () => {
    if (!product) return;
    const user = getStoredUser();
    if (!user) {
      router.push(`/login?redirect=/products/${product._id}`);
      return;
    }

    const effectivePrice = product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price;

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

      const idx = cart.findIndex((c) => c.productId === product._id);
      if (idx > -1) {
        cart[idx].quantity += quantity;
      } else {
        cart.push({
          productId: product._id,
          name: product.name,
          price: effectivePrice,
          unit: product.unit,
          image: product.image,
          storeName: product.storeName,
          quantity,
        });
      }

      localStorage.setItem('gb_cart', JSON.stringify(cart));
      window.dispatchEvent(new Event('gb-cart-change'));
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch {
      // ignore storage write issues
    }
  };

  if (loading) {
    return <ProductSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-[#0f1710]">
        <div className="rounded-2xl border border-[#cfe2b8] bg-white p-8 shadow-xs">
          <h1 className="text-xl font-bold text-[#0f1710]">Product not found</h1>
          <p className="mt-2 text-sm text-[#0f1710]/75">{error || 'This grocery item could not be loaded.'}</p>
          <Link
            href="/shop"
            className="btn-primary-green mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-white" />
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const effectivePrice = product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price;

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/shop"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0f1710] transition hover:-translate-x-0.5 hover:opacity-75"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 gap-8 rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-6 sm:p-8 lg:grid-cols-2"
        >
          {/* Product Image */}
          <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-[#cfe2b8] bg-white sm:h-96">
            <Image
              src={product.image}
              alt={product.name}
              fill
              unoptimized
              className="object-cover transition duration-500 hover:scale-105"
            />
          </div>

          {/* Details & Actions */}
          <div className="flex flex-col justify-between space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-on-green">
                  <Tag className="h-3 w-3 text-white" />
                  {product.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-semibold text-[#0f1710]">
                  <Store className="h-3.5 w-3.5" />
                  {product.storeName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-semibold text-[#0f1710]">
                  <PackageCheck className="h-3.5 w-3.5" />
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold text-[#0f1710] sm:text-4xl">{product.name}</h1>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#0f1710]">৳{effectivePrice}</span>
                <span className="text-sm font-medium text-[#0f1710]/70">/ {product.unit}</span>
                {product.discountPrice && product.discountPrice > 0 && (
                  <span className="text-base line-through text-[#0f1710]/50">৳{product.price}</span>
                )}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#0f1710]/80 sm:text-base">{product.description}</p>
            </div>

            {/* Quantity + Add to Cart */}
            <div className="space-y-4 border-t border-[#cfe2b8] pt-6">
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-[#0f1710]">Quantity:</span>
                <div className="inline-flex items-center rounded-xl border border-[#cfe2b8] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-[#0f1710] transition hover:bg-[#eef5e3]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-10 text-center text-sm font-bold text-[#0f1710]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => (product.stock > 0 ? Math.min(product.stock, q + 1) : q + 1))}
                    aria-label="Increase quantity"
                    className="p-2.5 text-[#0f1710] transition hover:bg-[#eef5e3]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <motion.button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary-green flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3.5 text-sm disabled:opacity-50"
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4 text-white" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 text-white" />
                    <span>Add to Cart — ৳{effectivePrice * quantity}</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails />
    </Suspense>
  );
}
