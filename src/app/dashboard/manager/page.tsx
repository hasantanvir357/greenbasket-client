'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Package, ClipboardList, X, Store } from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import { apiRequest, getStoredUser } from '@/lib/api';
import type { ProductItem } from '@/components/home/FeaturedProducts';

interface ManagerOrder {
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

const DEFAULT_FORM = {
  name: '',
  description: '',
  category: 'Vegetables',
  storeName: '',
  unit: 'kg',
  price: '',
  discountPrice: '',
  stock: '',
  image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=75',
  isFeatured: false,
};

const CATEGORIES = ['Vegetables', 'Fruits', 'Dairy', 'Spices', 'Beverages', 'Bakery'];

function ManagerDashboardContent() {
  const user = getStoredUser();

  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    ...DEFAULT_FORM,
    storeName: user?.assignedStore || 'GreenBasket Store',
  }));

  const loadManagerData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, ordRes] = await Promise.all([
        apiRequest<{ success: boolean; products: ProductItem[] }>('/api/products?limit=50'),
        apiRequest<{ success: boolean; orders: ManagerOrder[] }>('/api/orders').catch(() => ({
          success: true,
          orders: [],
        })),
      ]);

      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load manager data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      await loadManagerData();
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...DEFAULT_FORM,
      storeName: user?.assignedStore || 'GreenBasket Store',
    });
  };

  const handleEditClick = (item: ProductItem) => {
    setEditingId(item._id);
    setMessage('');
    setError('');
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      storeName: item.storeName || user?.assignedStore || 'GreenBasket Store',
      unit: item.unit,
      price: String(item.price),
      discountPrice: item.discountPrice ? String(item.discountPrice) : '',
      stock: String(item.stock),
      image: item.image,
      isFeatured: Boolean(item.isFeatured),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProduct = async (id: string) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      setMessage('Product deleted successfully.');
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      storeName: form.storeName.trim() || 'GreenBasket Store',
      unit: form.unit.trim() || 'kg',
      price: Number(form.price),
      discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
      stock: Number(form.stock),
      image: form.image.trim(),
      isFeatured: form.isFeatured,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMessage('Product updated successfully.');
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage('New product added to inventory.');
      }

      resetForm();
      await loadManagerData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (orderId: string, status: string) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMessage('Order status updated.');
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order status');
    }
  };

  return (
    <div className="bg-white text-[#0f1710]">
      {/* Header Banner */}
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-3 py-1 text-xs font-bold text-on-green">
            <Store className="h-3.5 w-3.5 text-white" />
            {user?.assignedStore || 'Store Operations'}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-on-green">Store Manager Dashboard</h1>
          <p className="mt-1 text-sm text-on-green">
            Create, edit, or remove store items and manage customer order statuses.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === 'products'
                ? 'btn-primary-green border border-[#cfe2b8]'
                : 'border border-[#cfe2b8] bg-white text-[#0f1710] hover:bg-[#eef5e3]'
            }`}
          >
            <Package className="h-4 w-4" />
            Inventory CRUD ({products.length})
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
            <ClipboardList className="h-4 w-4" />
            Store Orders ({orders.length})
          </button>
        </div>

        {message && (
          <div className="mb-6 rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-3 text-sm font-semibold text-[#0f1710]">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {activeTab === 'products' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Add / Edit Form */}
            <form
              onSubmit={handleFormSubmit}
              className="h-fit space-y-4 rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0f1710]">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#cfe2b8] bg-white px-2.5 py-1 text-xs font-semibold text-[#0f1710]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Product Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Fresh Organic Spinach"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2 text-sm text-[#0f1710]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm text-[#0f1710]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Unit</label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="kg / pack / L"
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2 text-sm text-[#0f1710]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Price (৳)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm text-[#0f1710]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Discount (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm text-[#0f1710]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm text-[#0f1710]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Store Name</label>
                <input
                  type="text"
                  required
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2 text-sm text-[#0f1710]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Image URL</label>
                <input
                  type="url"
                  required
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2 text-sm text-[#0f1710]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">Description</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short description of quality and freshness"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white p-3 text-sm text-[#0f1710]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#0f1710]">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="accent-[#6cbd45]"
                />
                Feature on Home page
              </label>

              <motion.button
                type="submit"
                disabled={submitting}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary-green flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3 text-sm disabled:opacity-60"
              >
                <Plus className="h-4 w-4 text-white" />
                {submitting ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
              </motion.button>
            </form>

            {/* Product List */}
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-lg font-extrabold text-[#0f1710]">Store Inventory ({products.length})</h2>

              {loading ? (
                <div className="h-64 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
              ) : products.length === 0 ? (
                <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-8 text-center text-sm text-[#0f1710]/75">
                  No products in inventory yet. Add your first item using the form.
                </div>
              ) : (
                products.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cfe2b8] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-[#cfe2b8] bg-[#eef5e3]">
                        <Image src={item.image} alt={item.name} fill unoptimized className="object-cover" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#0f1710]">{item.name}</h3>
                        <p className="text-xs text-[#0f1710]/70">
                          {item.category} • ৳
                          {item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price} / {item.unit}{' '}
                          • Stock: {item.stock}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#cfe2b8] bg-white px-3 py-1.5 text-xs font-bold text-[#0f1710] hover:bg-[#eef5e3]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(item._id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-8 text-center text-sm text-[#0f1710]/75">
                No store orders found yet.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cfe2b8] bg-white p-5 shadow-xs"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0f1710]/65">Order: {order._id}</p>
                    <p className="text-sm font-bold text-[#0f1710]">Total: ৳{order.totalAmount}</p>
                    <p className="text-xs text-[#0f1710]/70">Address: {order.deliveryAddress}</p>
                  </div>

                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    className="rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2 text-xs font-bold text-[#0f1710]"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ManagerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['store_manager', 'admin']}>
      <ManagerDashboardContent />
    </ProtectedRoute>
  );
}
