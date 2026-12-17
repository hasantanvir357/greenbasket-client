'use client';

import React, { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import { apiRequest, getStoredUser } from '@/lib/api';

interface MgrProduct {
  _id: string;
  name: string;
  category: string;
  storeName: string;
  managerId?: string;
  price: number;
  stock: number;
  unit: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

interface MgrOrder {
  _id: string;
  totalAmount: number;
  status: 'pending' | 'prepared' | 'delivered';
  deliveryAddress: string;
  items: Array<{ name: string; quantity: number; price: number }>;
}

const INIT = {
  name: '',
  category: 'Vegetables',
  storeName: '',
  unit: 'kg',
  price: '',
  stock: '',
  description: '',
  image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=75',
};

function ManagerContent() {
  const user = getStoredUser() as (ReturnType<typeof getStoredUser> & { _id?: string; id?: string }) | null;
  const uid = user?._id || user?.id;

  const [products, setProducts] = useState<MgrProduct[]>([]);
  const [orders, setOrders] = useState<MgrOrder[]>([]);
  const [form, setForm] = useState({
    ...INIT,
    storeName: user?.assignedStore || '',
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    const [pRes, oRes] = await Promise.all([
      apiRequest<{ products: MgrProduct[] }>('/api/products?limit=100').catch(() => ({ products: [] })),
      apiRequest<{ orders: MgrOrder[] }>('/api/orders/manager').catch(() => ({
        orders: [],
      })),
    ]);

    const mine = (pRes.products || []).filter((item) => {
      if (item.managerId && uid) return item.managerId === uid;
      if (user?.assignedStore) return item.storeName === user.assignedStore;
      return true;
    });

    setProducts(mine);
    setOrders(oRes.orders || []);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (active) await loadData();
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      managerId: uid,
      approvalStatus: 'pending',
    };

    if (editId) {
      await apiRequest(`/api/products/${editId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setNotice('Updated (pending admin approval).');
    } else {
      await apiRequest('/api/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setNotice('Added (sent to admin for approval).');
    }

    setEditId(null);
    setForm({ ...INIT, storeName: user?.assignedStore || form.storeName });
    await loadData();
  };

  const onDelete = async (id: string) => {
    await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p._id !== id));
    setNotice('Item removed.');
  };

  const onOrderStatus = async (orderId: string, status: 'pending' | 'prepared' | 'delivered') => {
    await apiRequest(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
    setNotice(`Order marked as ${status}.`);
  };

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-7 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-on-green">Manager Panel — {user?.assignedStore || 'My Store'}</h1>
          <p className="text-xs text-on-green">
            Only your store items & orders appear here. New items need admin approval.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {notice && (
          <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-2.5 text-xs font-bold">{notice}</div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={onSave}
            className="space-y-3 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-5 lg:col-span-5"
          >
            <h2 className="text-base font-extrabold">{editId ? 'Edit Store Item' : 'Add Store Item'}</h2>
            <input
              required
              placeholder="Product name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
              >
                <option>Vegetables</option>
                <option>Fruits</option>
                <option>Meats</option>
                <option>Dairy</option>
                <option>Spices</option>
              </select>
              <input
                required
                placeholder="Store name"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={1}
                required
                placeholder="Price ৳"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                required
                placeholder="Stock"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Unit"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
              />
            </div>
            <input
              required
              placeholder="Short description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="btn-primary-green flex-1 rounded-xl border border-[#cfe2b8] py-2.5 text-xs"
              >
                {editId ? 'Update' : 'Submit for Approval'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditId(null);
                    setForm({ ...INIT, storeName: user?.assignedStore || '' });
                  }}
                  className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="text-base font-extrabold">My Items ({products.length})</h2>
            {products.map((p) => (
              <div
                key={p._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
              >
                <div>
                  <p className="text-sm font-bold">{p.name}</p>
                  <p className="text-xs text-[#0f1710]/70">
                    ৳{p.price}/{p.unit} • Stock: {p.stock} •{' '}
                    <span className="font-bold">{p.approvalStatus || 'pending'}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(p._id);
                      setForm({
                        name: p.name,
                        category: p.category,
                        storeName: p.storeName,
                        unit: p.unit,
                        price: String(p.price),
                        stock: String(p.stock),
                        description: '',
                        image: INIT.image,
                      });
                    }}
                    className="rounded-lg border border-[#cfe2b8] px-2.5 py-1 text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(p._id)}
                    className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-base font-extrabold">My Store Orders ({orders.length})</h2>
          {orders.map((o) => (
            <div
              key={o._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cfe2b8] bg-white p-4"
            >
              <div>
                <p className="text-xs font-bold">
                  ৳{o.totalAmount} • {o.deliveryAddress}
                </p>
                <p className="text-xs text-[#0f1710]/70">
                  {o.items?.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                </p>
              </div>
              <select
                value={o.status || 'pending'}
                onChange={(e) => onOrderStatus(o._id, e.target.value as 'pending' | 'prepared' | 'delivered')}
                className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-1.5 text-xs font-bold"
              >
                <option value="pending">Pending</option>
                <option value="prepared">Prepared</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ManagerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['store_manager']}>
      <ManagerContent />
    </ProtectedRoute>
  );
}
