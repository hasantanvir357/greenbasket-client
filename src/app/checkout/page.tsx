'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, ShieldCheck, ShoppingCart } from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import CheckoutPanel from '@/components/checkout/CheckoutPanel';
import OrderSuccessCard from '@/components/checkout/OrderSuccessCard';
import { OrderRecord, STRIPE_ENABLED, verifyStripeSession } from '@/lib/api';
import { CartItem, clearCart, readCart } from '@/lib/cart';

function CheckoutContent() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [stripeNote, setStripeNote] = useState('');
  // The Stripe return must be handled exactly once, even if the effect re-runs
  // while the verification request is still in flight.
  const stripeReturnHandled = useRef(false);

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

  /**
   * Stripe return leg: `/checkout?payment=success&session_id=...&orderId=...`
   * (or `?payment=cancelled`). Verify exactly once, strip the query so a
   * refresh cannot re-run it, then show the confirmation.
   */
  useEffect(() => {
    if (stripeReturnHandled.current) return;

    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    if (payment !== 'success' && payment !== 'cancelled') return;

    stripeReturnHandled.current = true;
    const sessionId = (params.get('session_id') || '').split('?')[0];
    const orderId = params.get('orderId') || '';
    router.replace('/checkout');

    let active = true;

    // Same guarded pattern as the other pages: no state is written until the
    // effect body has yielded, so the route transition can settle first.
    const settle = async () => {
      await Promise.resolve();
      if (!active) return;

      if (payment === 'cancelled') {
        setStripeNote('Stripe payment was cancelled — your basket is untouched.');
        return;
      }
      if (!sessionId) {
        setStripeNote('Stripe did not return a session id, so the payment could not be verified.');
        return;
      }

      setVerifying(true);
      try {
        const order = await verifyStripeSession(sessionId, orderId || undefined);
        if (!active) return;
        if (order) {
          setPlacedOrder(order);
          clearCart();
        } else {
          setStripeNote(
            'Payment received, but the order could not be verified. Check My Orders before paying again.',
          );
        }
      } catch (err) {
        if (active) setStripeNote(err instanceof Error ? err.message : 'Could not verify the Stripe payment.');
      } finally {
        if (active) setVerifying(false);
      }
    };

    void settle();

    return () => {
      active = false;
    };
  }, [router]);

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
            {STRIPE_ENABLED
              ? 'Choose Cash on Delivery, Virtual Card or pay securely with Stripe.'
              : 'Choose Cash on Delivery or pay with a Virtual Card.'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
        {stripeNote && !placedOrder && (
          <div className="mb-6 rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-3 text-sm font-semibold text-[#0f1710]">
            {stripeNote}
          </div>
        )}

        {placedOrder ? (
          <OrderSuccessCard
            order={placedOrder}
            onViewOrders={() => router.push('/dashboard/customer?tab=orders')}
          />
        ) : verifying ? (
          <div className="rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-10 text-center">
            <Loader2 className="mx-auto mb-3 h-9 w-9 animate-spin text-[#235731]" />
            <h2 className="text-lg font-bold text-[#0f1710]">Confirming your payment…</h2>
            <p className="mt-1 text-sm text-[#0f1710]/75">
              Verifying the Stripe checkout session — this only takes a moment.
            </p>
          </div>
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
