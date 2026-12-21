'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ShoppingCart,
  Package,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  ArrowRight,
  XCircle,
  FlaskConical,
} from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import ProductImage from '@/components/shared/ProductImage';
import CheckoutPanel from '@/components/checkout/CheckoutPanel';
import OrderSuccessCard from '@/components/checkout/OrderSuccessCard';
import { apiRequest, OrderRecord, fetchMyOrders } from '@/lib/api';
import { CartItem, readCart, writeCart } from '@/lib/cart';

type DashboardOrder = OrderRecord & { isSample?: boolean; cancelReason?: string };

const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered by mistake',
  'Found a better price',
  'Delivery address is wrong',
  'মন বদলেছে',
  'ভুল করে অর্ডার দিয়েছি',
  'কম দামে অন্য পণ্য পেয়েছি',
  'ডেলিভারি ঠিকানা ভুল',
] as const;

/**
 * Clearly labelled demo history so the Orders tab is never empty while the
 * MongoDB orders load. These are local-only and never hit the API.
 */
const SAMPLE_ORDERS: DashboardOrder[] = [
  {
    _id: 'SAMPLE-1001',
    isSample: true,
    items: [
      { productId: 'sample-veg-1', name: 'Seasonal Mango Box', price: 315, quantity: 1 },
      { productId: 'sample-milk-1', name: 'Fresh Full Cream Milk', price: 88, quantity: 2 },
    ],
    totalAmount: 491,
    deliveryAddress: 'House 12, Road 5, Dhanmondi, Dhaka',
    status: 'delivered',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    customerName: 'Sample Shopper',
    createdAt: '2026-09-18T10:15:00.000Z',
  },
  {
    _id: 'SAMPLE-1002',
    isSample: true,
    items: [{ productId: 'sample-meat-1', name: 'Chicken Breast Cut', price: 295, quantity: 2 }],
    totalAmount: 590,
    deliveryAddress: 'Flat B4, Mirpur DOHS, Dhaka',
    status: 'confirmed',
    paymentMethod: 'virtual_card',
    paymentStatus: 'paid',
    customerName: 'Sample Shopper',
    createdAt: '2026-10-02T16:40:00.000Z',
  },
  {
    _id: 'SAMPLE-1003',
    isSample: true,
    items: [
      { productId: 'sample-fish-1', name: 'Fresh Rui Fish', price: 350, quantity: 1 },
      { productId: 'sample-egg-1', name: 'Farm Fresh Eggs', price: 11, quantity: 12 },
    ],
    totalAmount: 482,
    deliveryAddress: 'Road 9, Gulshan 1, Dhaka',
    status: 'delivered',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    customerName: 'Sample Shopper',
    createdAt: '2026-10-21T09:05:00.000Z',
  },
];

const CANCELABLE = new Set(['pending', 'confirmed']);

function readCartFromStorage(): CartItem[] {
  return readCart();
}

function CustomerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get('tab');

  // Derived straight from the URL — no effect, no state drift when links push
  // `?tab=orders` / `?tab=cart`.
  const activeTab: 'cart' | 'orders' = urlTab === 'orders' ? 'orders' : 'cart';

  const [cart, setCart] = useState<CartItem[]>(() => readCartFromStorage());
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [sampleOrders, setSampleOrders] = useState<DashboardOrder[]>(SAMPLE_ORDERS);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<DashboardOrder | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(CANCEL_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const syncCart = () => setCart(readCartFromStorage());
    window.addEventListener('gb-cart-change', syncCart);
    return () => window.removeEventListener('gb-cart-change', syncCart);
  }, []);

  useEffect(() => {
    if (activeTab !== 'orders') return;
    let active = true;

    const loadOrders = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoadingOrders(true);
      setError('');
      try {
        const list = await fetchMyOrders();
        if (active) setOrders(list);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load your orders');
        }
      } finally {
        if (active) setLoadingOrders(false);
      }
    };

    void loadOrders();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const saveCart = (updated: CartItem[]) => {
    setCart(updated);
    writeCart(updated);
  };

  const updateQty = (productId: string, delta: number) => {
    const updated = cart
      .map((item) => (item.productId === productId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item))
      .filter((item) => item.quantity > 0);
    saveCart(updated);
  };

  const removeItem = (productId: string) => {
    saveCart(cart.filter((item) => item.productId !== productId));
  };

  const openCancelModal = (order: DashboardOrder) => {
    setCancelTarget(order);
    setSelectedReason(CANCEL_REASONS[0]);
    setCustomReason('');
    setError('');
    setMessage('');
  };

  /** Cancels a live MongoDB order; sample rows are simply removed locally. */
  const handleCancel = async () => {
    const order = cancelTarget;
    if (!order) return;

    const cancelReason = [selectedReason.trim(), customReason.trim()].filter(Boolean).join(' — ');
    if (!cancelReason) {
      setError('Please select a reason or write a custom note.');
      return;
    }

    if (order.isSample) {
      setSampleOrders((prev) => prev.filter((entry) => entry._id !== order._id));
      setMessage('Sample order removed.');
      setCancelTarget(null);
      return;
    }

    setCancellingId(order._id);
    setError('');
    setMessage('');
    try {
      const data = await apiRequest<{ order?: Partial<OrderRecord> }>(`/api/orders/${order._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ cancelReason }),
      });
      setOrders((prev) =>
        prev.map((entry) =>
          entry._id === order._id
            ? { ...entry, status: data?.order?.status || 'cancelled', cancelReason }
            : entry,
        ),
      );
      setMessage('Order cancelled successfully. Reserved stock has been restored.');
      setCancelTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel this order');
    } finally {
      setCancellingId(null);
    }
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setPlacedOrder(order);
    setCart(readCart());
  };

  const goToTab = (tab: 'cart' | 'orders') => {
    setPlacedOrder(null);
    setMessage('');
    setError('');
    router.push(`/dashboard/customer?tab=${tab}`);
  };

  const showOrdersTab = () => goToTab('orders');

  const renderOrderRow = (order: DashboardOrder) => {
    const canCancel = !order.isSample && CANCELABLE.has(String(order.status));

    return (
      <div
        key={order._id}
        className={`rounded-2xl border p-5 shadow-xs ${
          order.isSample ? 'border-dashed border-[#a8dc7a] bg-[#fbfdf8]' : 'border-[#cfe2b8] bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef5e3] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-[#0f1710]/65">Order ID: {order._id}</p>
            {order.isSample && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#a8dc7a] bg-[#eef5e3] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#235731]">
                <FlaskConical className="h-3 w-3" />
                Sample / Demo Order
              </span>
            )}
          </div>
          <span className="rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold uppercase text-on-green">
            {order.status || 'pending'}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="min-w-0">
            <p className="text-[#0f1710]/80">
              {order.items?.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
            </p>
            <p className="mt-1 text-xs text-[#0f1710]/60">
              Delivery: {order.deliveryAddress || '—'}
              {order.createdAt ? ` • ${new Date(order.createdAt).toLocaleDateString()}` : ''}
            </p>
            {String(order.status).toLowerCase() === 'cancelled' && order.cancelReason && (
              <p className="mt-1 text-xs font-semibold text-red-700">Cancel reason: {order.cancelReason}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <p className="text-base font-extrabold text-[#0f1710]">৳{order.totalAmount}</p>
            {canCancel && (
              <button
                type="button"
                onClick={() => openCancelModal(order)}
                disabled={cancellingId === order._id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" />
                {cancellingId === order._id ? 'Cancelling...' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const isDelivered = (order: DashboardOrder) => String(order.status).toLowerCase() === 'delivered';

  const renderHistoryGroup = (
    title: string,
    hint: string,
    liveRows: DashboardOrder[],
    demoRows: DashboardOrder[],
    emptyText: string,
  ) => {
    const rows = [...liveRows, ...demoRows];
    return (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0f1710]">{title}</h2>
          <p className="text-xs font-semibold text-[#0f1710]/60">
            {rows.length} order(s) • {hint}
          </p>
        </div>

        {loadingOrders ? (
          <div className="h-40 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-8 text-center">
            <Package className="mx-auto mb-3 h-9 w-9 text-[#0f1710]/55" />
            <p className="font-bold text-[#0f1710]">{emptyText}</p>
            <p className="mt-1 text-sm text-[#0f1710]/75">
              Live orders and labelled sample orders are grouped here by status.
            </p>
          </div>
        ) : (
          <div className="space-y-4">{rows.map(renderOrderRow)}</div>
        )}
      </section>
    );
  };

  return (
    <div className="bg-white text-[#0f1710]">
      {/* Header Banner */}
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold text-on-green">Customer Dashboard</h1>
          <p className="mt-1 text-sm text-on-green">
            Welcome back. Manage your grocery basket, check out, and track your orders.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Tab Switcher */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => goToTab('cart')}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === 'cart'
                ? 'btn-primary-green border border-[#cfe2b8]'
                : 'border border-[#cfe2b8] bg-white text-[#0f1710] hover:bg-[#eef5e3]'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            My Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
          </button>

          <button
            type="button"
            onClick={() => goToTab('orders')}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === 'orders'
                ? 'btn-primary-green border border-[#cfe2b8]'
                : 'border border-[#cfe2b8] bg-white text-[#0f1710] hover:bg-[#eef5e3]'
            }`}
          >
            <Package className="h-4 w-4" />
            My Orders
          </button>
        </div>

        {message && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-3 text-sm font-semibold text-[#0f1710]">
            <CheckCircle2 className="h-4 w-4 text-[#6cbd45]" />
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Cart + Checkout Tab */}
        {activeTab === 'cart' && (
          <>
            {placedOrder ? (
              <OrderSuccessCard order={placedOrder} onViewOrders={showOrdersTab} />
            ) : cart.length === 0 ? (
              <div className="rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-10 text-center">
                <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-[#0f1710]/55" />
                <h2 className="text-lg font-bold text-[#0f1710]">Your basket is empty</h2>
                <p className="mt-1 text-sm text-[#0f1710]/75">
                  Explore fresh vegetables, fruits, and pantry essentials in our shop.
                </p>
                <Link
                  href="/shop"
                  className="btn-primary-green mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                >
                  Browse Shop
                  <ArrowRight className="h-4 w-4 text-white" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Cart Items List */}
                <div className="space-y-4 lg:col-span-7">
                  {cart.map((item) => (
                    <motion.div
                      key={item.productId}
                      layout
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cfe2b8] bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center gap-4">
                        <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#cfe2b8] bg-[#eef5e3]">
                          <ProductImage src={item.image} alt={item.name} fill className="object-cover" sizes="64px" />
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-[#0f1710]">{item.name}</h3>
                          <p className="text-xs text-[#0f1710]/70">
                            ৳{item.price} / {item.unit} • {item.storeName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center rounded-lg border border-[#cfe2b8] bg-white">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() => updateQty(item.productId, -1)}
                            className="p-2 text-[#0f1710] hover:bg-[#eef5e3]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-8 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.name}`}
                            onClick={() => updateQty(item.productId, 1)}
                            className="p-2 text-[#0f1710] hover:bg-[#eef5e3]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="min-w-16 text-right text-sm font-extrabold text-[#0f1710]">
                          ৳{item.price * item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Live cart checkout: COD or simulated Virtual Card */}
                <div className="lg:col-span-5">
                  <CheckoutPanel items={cart} showItems={false} onOrderPlaced={handleOrderPlaced} />
                </div>
              </div>
            )}
          </>
        )}

        {/* Orders History Tab: open work is separated from delivered purchases. */}
        {activeTab === 'orders' && (
          <div className="space-y-8">
            {renderHistoryGroup(
              'Active & Pending Orders',
              'live status from MongoDB + labelled demos',
              orders.filter((order) => !isDelivered(order)),
              sampleOrders.filter((order) => !isDelivered(order)),
              'No active or pending orders',
            )}

            {renderHistoryGroup(
              'Past Purchases (Delivered)',
              'your delivered items in one place',
              orders.filter((order) => isDelivered(order)),
              sampleOrders.filter((order) => isDelivered(order)),
              'No delivered purchases yet',
            )}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0f1710]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel order reason"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#cfe2b8] bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0f1710]">Cancel order</h2>
                <p className="mt-1 text-xs text-[#0f1710]/70">Order {cancelTarget._id} — choose a reason below.</p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                aria-label="Close cancel dialog"
                className="rounded-lg p-1.5 text-[#0f1710]/60 transition hover:bg-[#eef5e3] hover:text-[#0f1710]"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <fieldset className="mt-4">
              <legend className="text-xs font-bold text-[#0f1710]">Preset reasons (English / বাংলা)</legend>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CANCEL_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      selectedReason === reason
                        ? 'border-[#6cbd45] bg-[#eef5e3] text-[#235731] ring-2 ring-[#6cbd45]/30'
                        : 'border-[#cfe2b8] bg-white text-[#0f1710]/80 hover:bg-[#f7faf2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancel-reason"
                      value={reason}
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                      className="sr-only"
                    />
                    {reason}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="mt-4 block text-xs font-bold text-[#0f1710]">
              Custom note (optional)
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                rows={3}
                placeholder="Write a short note..."
                className="mt-1.5 w-full resize-none rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm font-normal text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
              />
            </label>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-[#cfe2b8] bg-white px-4 py-2 text-xs font-bold text-[#0f1710] transition hover:bg-[#eef5e3]"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={cancellingId === cancelTarget._id}
                onClick={() => void handleCancel()}
                className="btn-primary-green rounded-xl border border-[#cfe2b8] px-4 py-2 text-xs disabled:opacity-60"
              >
                {cancellingId === cancelTarget._id ? 'Cancelling...' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['customer']}>
      <Suspense fallback={<div className="py-16 text-center text-sm text-[#0f1710]">Loading dashboard...</div>}>
        <CustomerDashboardContent />
      </Suspense>
    </ProtectedRoute>
  );
}
