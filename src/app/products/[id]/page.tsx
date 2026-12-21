'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingBag, ShoppingCart, Store, PackageCheck, Minus, Plus, Check, Tag, Zap, ListChecks } from 'lucide-react';
import { getStoredUser } from '@/lib/api';
import { addToCart } from '@/lib/cart';
import { fetchProductById } from '@/lib/products';
import ProductImage from '@/components/shared/ProductImage';
import type { ProductItem } from '@/components/home/FeaturedProducts';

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
  const [toast, setToast] = useState('');
  const addTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [canShop, setCanShop] = useState(false);

  useEffect(() => {
    return () => {
      if (addTimer.current) clearTimeout(addTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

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

  useEffect(() => {
    if (!productId) return;
    let active = true;

    const loadProduct = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError('');

      try {
        const loaded = await fetchProductById(productId);
        if (!active) return;
        setProduct(loaded);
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

  const requireLogin = (): boolean => {
    if (getStoredUser()) return true;
    router.push(`/login?redirect=${encodeURIComponent(`/products/${productId}`)}`);
    return false;
  };

  const addCurrentToCart = (): boolean => {
    if (!product) return false;
    const effectivePrice =
      product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price;

    addToCart(
      {
        productId: product._id,
        name: product.name,
        price: effectivePrice,
        unit: product.unit,
        image: product.image,
        storeName: product.storeName,
      },
      quantity,
    );
    return true;
  };

  const handleAddToCart = () => {
    if (!product || product.stock <= 0 || added || !requireLogin()) return;
    if (!addCurrentToCart()) return;

    setAdded(true);
    if (addTimer.current) clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => {
      setAdded(false);
      addTimer.current = null;
    }, 1600);

    setToast('Added to cart');
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast('');
      toastTimer.current = null;
    }, 2200);
  };

  /** Adds the item, then sends the shopper straight to checkout. */
  const handleBuyNow = () => {
    if (!product || product.stock <= 0 || !requireLogin()) return;
    if (!addCurrentToCart()) return;
    router.push('/checkout');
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
            <ProductImage
              src={product.image}
              alt={product.name}
              fill
              className="object-cover transition duration-500 hover:scale-105"
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
            {product.stock <= 0 && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0f1710]/55">
                <span className="rounded-lg bg-white px-4 py-2 text-base font-black uppercase tracking-wide text-red-600 shadow-sm">
                  Stock Out
                </span>
              </div>
            )}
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

            {/* Quantity + Add to Cart: customers/guests only; staff see Details only. */}
            <div className="space-y-4 border-t border-[#cfe2b8] pt-6">
              {authResolved && canShop ? (
                <>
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

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <motion.button
                      type="button"
                      disabled={product.stock <= 0 || added}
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
                          <span>Add to Cart</span>
                        </>
                      )}
                    </motion.button>

                    <motion.button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={handleBuyNow}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#14532d] bg-[#14532d] py-3.5 text-sm font-bold text-white transition hover:bg-[#0f3d24] disabled:opacity-50"
                    >
                      <Zap className="h-4 w-4 text-white" />
                      <span>Buy Now</span>
                    </motion.button>
                  </div>

                  <p className="text-center text-xs text-[#0f1710]/70">
                    Buy Now adds this item to your basket and takes you straight to checkout.
                  </p>
                </>
              ) : (
                <Link
                  href="/shop"
                  className="btn-primary-green inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3.5 text-sm"
                >
                  <ShoppingBag className="h-4 w-4 text-white" />
                  Details
                </Link>
              )}
            </div>
          </div>
        </motion.div>

        {/* Full specifications */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="mt-8 rounded-3xl border border-[#cfe2b8] bg-white p-6 shadow-xs sm:p-8"
        >
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0f1710] sm:text-xl">
            <ListChecks className="h-5 w-5 text-[#2e6f40]" />
            Product Specifications
          </h2>

          <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Product ID', value: product._id || '—' },
              { label: 'Category', value: product.category },
              { label: 'Store / Vendor', value: product.storeName },
              { label: 'Selling Unit', value: `per ${product.unit}` },
              { label: 'Regular Price', value: `৳${product.price}` },
              {
                label: 'Selling Price',
                value: `৳${effectivePrice}${product.discountPrice && product.discountPrice > 0 ? ` (save ৳${product.price - product.discountPrice})` : ''}`,
              },
              { label: 'Discount', value: product.discountPrice && product.discountPrice > 0 ? `৳${product.price - product.discountPrice} off` : 'No discount' },
              { label: 'Stock Available', value: `${product.stock} ${product.unit}` },
              { label: 'Availability', value: product.stock > 0 ? 'In stock' : 'Out of stock' },
              { label: 'Featured Item', value: product.isFeatured ? 'Yes' : 'No' },
              { label: 'Approval Status', value: product.approvalStatus || 'approved' },
              { label: 'Delivery', value: 'Fast doorstep delivery' },
            ].map((spec) => (
              <div key={spec.label} className="border-b border-dashed border-[#eef5e3] py-2">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#0f1710]/55">{spec.label}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#0f1710]">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-4">
            <h3 className="text-sm font-extrabold text-[#0f1710]">Description</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#0f1710]/80">{product.description}</p>
          </div>
        </motion.div>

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

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails />
    </Suspense>
  );
}
