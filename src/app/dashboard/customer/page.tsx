'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShoppingCart, Package, Trash2, Plus, Minus, CheckCircle2, ArrowRight, MapPin } from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import { apiRequest, getStoredUser } from '@/lib/api';

interface CartItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  image: string;
  storeName: string;
  quantity: number;
}

interface OrderRecord {
  _id: string;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  createdAt: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
}

function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('gb_cart');
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function CustomerDashboardContent() {
  const user = getStoredUser();
  const [activeTab, setActiveTab] = useState<'cart' | 'orders'>('cart');
  const [cart, setCart] = useState<CartItem[]>(() => readCart());
  const [address, setAddress] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const syncCart = () => setCart(readCart());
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
        const data = await apiRequest<{ success: boolean; orders: OrderRecord[] }>('/api/orders/my-orders');
        if (active) setOrders(data.orders || []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load your orders');
        }
      } finally {
        if (active) setLoadingOrders(false);
      }
    };

    loadOrders();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const saveCart = (updated: CartItem[]) => {
    setCart(updated);
    localStorage.setItem('gb_cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('gb-cart-change'));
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

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setError('');
    setMessage('');
    setPlacingOrder(true);

    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((item) => ({
            product: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
          totalAmount,
          deliveryAddress: address.trim(),
        }),
      });

      saveCart([]);
      setAddress('');
      setMessage('Order placed successfully!');
      setActiveTab('orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="bg-white text-[#0f1710]">
      {/* Header Banner */}
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold text-on-green">Customer Dashboard</h1>
          <p className="mt-1 text-sm text-on-green">
            Welcome, {user?.name}. Manage your grocery cart and track your orders.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Tab Switcher */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('cart');
              setMessage('');
            }}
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
            onClick={() => setActiveTab('orders')}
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

        {/* Cart Tab */}
        {activeTab === 'cart' && (
          <>
            {cart.length === 0 ? (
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
                <div className="space-y-4 lg:col-span-8">
                  {cart.map((item) => (
                    <motion.div
                      key={item.productId}
                      layout
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cfe2b8] bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#cfe2b8] bg-[#eef5e3]">
                          <Image src={item.image} alt={item.name} fill unoptimized className="object-cover" />
                        </div>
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
                            onClick={() => updateQty(item.productId, -1)}
                            className="p-2 text-[#0f1710] hover:bg-[#eef5e3]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-8 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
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
                          aria-label="Remove item"
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Order Checkout Box */}
                <form
                  onSubmit={handlePlaceOrder}
                  className="h-fit space-y-5 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-6 lg:col-span-4"
                >
                  <h2 className="text-lg font-extrabold text-[#0f1710]">Order Summary</h2>

                  <div className="space-y-2 border-b border-[#cfe2b8] pb-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#0f1710]/75">Items Subtotal</span>
                      <span className="font-bold">৳{totalAmount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#0f1710]/75">Delivery</span>
                      <span className="font-bold text-[#0f1710]">Free</span>
                    </div>
                  </div>

                  <div className="flex justify-between text-base font-extrabold text-[#0f1710]">
                    <span>Total</span>
                    <span>৳{totalAmount}</span>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-[#0f1710]">
                      <MapPin className="h-3.5 w-3.5" />
                      Delivery Address
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, road, area (e.g. Lalbagh, Dhaka)"
                      className="w-full rounded-xl border border-[#cfe2b8] bg-white p-3 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
                    />
                  </div>

                  <motion.button
                    type="submit"
                    disabled={placingOrder}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="btn-primary-green w-full rounded-xl border border-[#cfe2b8] py-3 text-sm disabled:opacity-60"
                  >
                    {placingOrder ? 'Placing Order...' : 'Place Order'}
                  </motion.button>
                </form>
              </div>
            )}
          </>
        )}

        {/* Orders History Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <div className="h-40 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-10 text-center">
                <Package className="mx-auto mb-3 h-10 w-10 text-[#0f1710]/55" />
                <p className="font-bold text-[#0f1710]">No orders yet</p>
                <p className="mt-1 text-sm text-[#0f1710]/75">
                  Orders you place will appear here with live status updates.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order._id} className="rounded-2xl border border-[#cfe2b8] bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef5e3] pb-3">
                    <div>
                      <p className="text-xs font-semibold text-[#0f1710]/65">Order ID: {order._id}</p>
                      <p className="text-xs text-[#0f1710]/65">Delivery: {order.deliveryAddress}</p>
                    </div>
                    <span className="rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold uppercase text-on-green">
                      {order.status || 'Pending'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <p className="text-[#0f1710]/80">
                      {order.items?.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-base font-extrabold text-[#0f1710]">৳{order.totalAmount}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['customer']}>
      <CustomerDashboardContent />
    </ProtectedRoute>
  );
}
