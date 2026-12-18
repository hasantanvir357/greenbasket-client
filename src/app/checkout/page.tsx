'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldCheck, ShoppingCart } from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import CheckoutPanel from '@/components/checkout/CheckoutPanel';
import OrderSuccessCard from '@/components/checkout/OrderSuccessCard';
import { OrderRecord } from '@/lib/api';
import { CartItem, readCart } from '@/lib/cart';

function CheckoutContent() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    window.addEventListener('gb-cart-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gb-cart-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const handleOrderPlaced = (order: OrderRecord) => {
    setPlacedOrder(order);
    setItems(readCart());
  };

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-9 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/shop"
            className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-white transition hover:-translate-x-0.5"
          >
            <ArrowLeft className="h-4 w-4 text-white" />
            Back to Shop
          </Link>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-on-green">
            <ShoppingCart className="h-7 w-7 text-white" />
            Checkout
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-on-green">
            <ShieldCheck className="h-4 w-4 text-white" />
            Choose Cash on Delivery or pay with a Virtual Card.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
        {placedOrder ? (
          <OrderSuccessCard
            order={placedOrder}
            onViewOrders={() => router.push('/dashboard/customer?tab=orders')}
          />
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-10 text-center">
            <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-[#0f1710]/55" />
            <h2 className="text-lg font-bold text-[#0f1710]">Your basket is empty</h2>
            <p className="mt-1 text-sm text-[#0f1710]/75">Add some fresh groceries before checking out.</p>
            <Link
              href="/shop"
              className="btn-primary-green mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
            >
              Browse Shop
            </Link>
          </div>
        ) : (
          <CheckoutPanel items={items} showItems onOrderPlaced={handleOrderPlaced} />
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute allowedRoles={['customer', 'store_manager']}>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
