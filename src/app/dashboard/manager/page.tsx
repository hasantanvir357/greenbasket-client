'use client';

import React, { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import ProductImage from '@/components/shared/ProductImage';
import { apiRequest, fetchManagerOrders, getStoredUser, OrderRecord, updateOrderStatus } from '@/lib/api';

interface MgrProduct {
  _id: string;
  id?: string;
  name: string;
  category: string;
  storeName: string;
  managerId?: string;
  price: number;
  stock: number;
  unit: string;
  description?: string;
  image?: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

const INIT = {
  name: '',
  category: 'Vegetables',
  storeName: '',
  unit: 'kg',
  price: '',
  stock: '',
  description: '',
  image: '',
};

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-[#fff7e0] text-[#8a6d1a] border-[#f0e0a8]',
  confirmed: 'bg-[#e8f4ff] text-[#14507f] border-[#c4def5]',
  delivered: 'bg-[#eef5e3] text-[#235731] border-[#cfe2b8]',
  cancelled: 'bg-[#fdecec] text-[#9b1c1c] border-[#f5c6c6]',
};

type OrderBucket = 'active' | 'confirmed' | 'delivered' | 'cancelled';

const bucketOf = (order: OrderRecord): OrderBucket => {
  const status = String(order.status).toLowerCase();
  if (status === 'cancelled') return 'cancelled';
  if (status === 'confirmed') return 'confirmed';
  if (status === 'delivered') return 'delivered';
  return 'active';
};

const cancelReasonOf = (order: OrderRecord): string =>
  String((order as OrderRecord & { cancelReason?: string }).cancelReason || '').trim();

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#cfe2b8] bg-white p-4 shadow-xs">
      <p className="text-[11px] font-black uppercase tracking-wider text-[#0f1710]/55">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-[#0f1710]">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-[#0f1710]/60">{hint}</p>}
    </div>
  );
}

function isHttpImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function ManagerContent() {
  const user = getStoredUser() as
    | (ReturnType<typeof getStoredUser> & { _id?: string; id?: string; branch?: string })
    | null;
  const uid = user?._id || user?.id || '';
  const branch = user?.branch || user?.assignedStore || '';
  const branchKey = branch.trim().toLowerCase();

  // Registered branches become the assigned store name. Allow the branded
  // "GreenBasket <Branch> Hub" form too, but never another branch's listings.
  const matchesBranch = (storeName?: string) => {
    if (!branchKey) return false;
    const value = String(storeName || '').trim().toLowerCase();
    return value === branchKey || value.includes(branchKey);
  };

  const [products, setProducts] = useState<MgrProduct[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [form, setForm] = useState({ ...INIT, storeName: branch });
  const [editId, setEditId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setError('');
    setLoading(true);

    // The API returns `id`; mirror it onto `_id` so keys and edits stay unique.
    const normalize = (list?: MgrProduct[]): MgrProduct[] =>
      (list || []).map((item) => ({ ...item, _id: item._id || item.id || '' }));

    const [mineResult, catalogResult, orderResult] = await Promise.all([
      apiRequest<{ products: MgrProduct[] }>('/api/products/mine').catch(() => null),
      apiRequest<{ products: MgrProduct[] }>('/api/products?limit=500&includeAll=true').catch(() => ({
        products: [] as MgrProduct[],
      })),
      fetchManagerOrders().catch(() => null),
    ]);

    const mine = normalize(mineResult?.products);
    const catalog = normalize(catalogResult?.products);

    // Strictly this manager's branch: store match first, manager id only when
    // no branch is stored on the account (legacy sessions).
    let own = branchKey ? mine.filter((item) => matchesBranch(item.storeName)) : mine.filter((item) => String(item.managerId || '') === uid);
    if (own.length === 0) {
      own = branchKey
        ? catalog.filter((item) => matchesBranch(item.storeName))
        : catalog.filter((item) => String(item.managerId || '') === uid);
    }

    // Only orders that contain one of those listings or this branch's store.
    const ownIds = new Set(own.map((item) => item._id));
    const scopedOrders = (orderResult || []).filter((order) =>
      (order.items || []).some(
        (item) =>
          ownIds.has(item.productId) ||
          (!!branchKey && matchesBranch(item.storeName)) ||
          (!branchKey && !!uid && item.managerId === uid),
      ),
    );

    setProducts(own);
    setOrders(scopedOrders);
    setLoading(false);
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
    setError('');
    const image = form.image.trim();
    if (!isHttpImageUrl(image)) {
      setError('Enter a valid http(s):// image URL.');
      return;
    }
    const payload = {
      ...form,
      image,
      price: Number(form.price),
      stock: Number(form.stock),
      managerId: uid,
      approvalStatus: 'pending',
    };

    try {
      if (editId) {
        await apiRequest(`/api/products/${editId}`, {
          method: 'PATCH',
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
      setForm({ ...INIT, storeName: branch || form.storeName });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the item');
    }
  };

  const onDelete = async (id: string) => {
    setError('');
    try {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setNotice('Item removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the item');
    }
  };

  const setOrderStatus = async (orderId: string, status: 'confirmed' | 'delivered') => {
    setError('');
    setNotice('');
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
      setNotice(`Order marked ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the order');
    }
  };

  const renderOrderBucket = (title: string, bucket: OrderBucket) => {
    const rows = orders.filter((o) => bucketOf(o) === bucket);
    return (
      <section className="space-y-2.5 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">{title}</h2>
          <p className="text-[11px] font-semibold text-[#0f1710]/60">{rows.length} order(s)</p>
        </div>
        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl border border-[#cfe2b8] bg-white" />
        ) : rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#cfe2b8] bg-white p-4 text-center text-xs text-[#0f1710]/70">
            No {title.toLowerCase()} right now.
          </p>
        ) : (
          <div className="space-y-2.5">
            {rows.map((o) => (
              <div key={o._id} className="rounded-xl border border-[#cfe2b8] bg-white p-3.5">
                <p className="text-xs font-bold">
                  {o._id} • ৳{o.totalAmount} • {o.customerName || 'Customer'}
                </p>
                <p className="mt-1 text-xs text-[#0f1710]/70">
                  {(o.items || []).map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                </p>
                {bucket === 'cancelled' && (
                  <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-800">
                    <span className="font-black uppercase">Cancel reason:</span>{' '}
                    {cancelReasonOf(o) || 'Not provided'}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#0f1710]/55">{o.deliveryAddress}</span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase ${STATUS_STYLES[String(o.status)] || 'border-[#cfe2b8] bg-white'}`}
                    >
                      {o.status || 'pending'}
                    </span>
                    {bucket === 'active' && String(o.status).toLowerCase() !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => void setOrderStatus(o._id, 'confirmed')}
                        className="btn-primary-green rounded-lg border border-[#cfe2b8] px-2.5 py-1 text-[11px]"
                      >
                        Confirm
                      </button>
                    )}
                    {bucket === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void setOrderStatus(o._id, 'delivered')}
                        className="btn-primary-green rounded-lg border border-[#cfe2b8] px-2.5 py-1 text-[11px]"
                      >
                        Mark Delivered
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-7 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-on-green">Manager Panel — {branch || 'My Store'}</h1>
          <p className="text-xs text-on-green">
            Only your branch&apos;s listings and orders appear here. New items need admin approval.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {notice && (
          <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-2.5 text-xs font-bold">{notice}</div>
        )}
        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">{error}</div>
        )}

        {/* Compact branch KPIs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Branch Orders Count" value={loading ? '—' : orders.length} hint={branch || 'Your branch'} />
          <StatCard
            label="Pending"
            value={loading ? '—' : orders.filter((o) => bucketOf(o) === 'active').length}
            hint="Awaiting fulfilment"
          />
          <StatCard
            label="Delivered"
            value={loading ? '—' : orders.filter((o) => String(o.status).toLowerCase() === 'delivered').length}
            hint="Completed"
          />
        </div>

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
                <option>Fish</option>
                <option>Fish & Meat</option>
                <option>Eggs</option>
                <option>Milk</option>
                <option>Dairy</option>
                <option>Dairy Products</option>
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

            {/* Any http(s) image URL is previewed live and sent unchanged. */}
            <div className="space-y-2 rounded-xl border border-[#cfe2b8] bg-white p-3">
              <label htmlFor="manager-image-url" className="block text-xs font-bold uppercase tracking-wide">
                Product Image URL
              </label>
              <div className="flex items-center gap-3">
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#cfe2b8] bg-[#eef5e3]">
                  <ProductImage
                    src={form.image}
                    alt="Product preview"
                    fill
                    category={form.category}
                    className="object-cover"
                    sizes="48px"
                  />
                </span>
                <input
                  id="manager-image-url"
                  type="url"
                  required
                  pattern="https?://.+"
                  placeholder="https://example.com/product.jpg"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full min-w-0 flex-1 rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button type="submit" className="btn-primary-green flex-1 rounded-xl border border-[#cfe2b8] py-2.5 text-xs">
                {editId ? 'Update' : 'Submit for Approval'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditId(null);
                    setForm({ ...INIT, storeName: branch || '' });
                  }}
                  className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="text-base font-extrabold">My Listings ({products.length})</h2>
            {loading ? (
              <div className="h-32 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cfe2b8] bg-soft-olive-gradient p-6 text-center">
                <p className="text-sm font-bold">No listings yet</p>
                <p className="mt-1 text-xs text-[#0f1710]/70">Add your first store item using the form.</p>
              </div>
            ) : (
              products.map((p) => (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#cfe2b8] bg-[#eef5e3]">
                      <ProductImage
                        src={p.image}
                        alt={p.name}
                        fill
                        category={p.category}
                        className="object-cover"
                        sizes="48px"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{p.name}</p>
                      <p className="text-xs text-[#0f1710]/70">
                        ৳{p.price}/{p.unit} • Stock: {p.stock} •{' '}
                        <span
                          className={`font-bold ${
                            p.approvalStatus === 'approved'
                              ? 'text-[#235731]'
                              : p.approvalStatus === 'rejected'
                                ? 'text-red-600'
                                : 'text-[#8a6d1a]'
                          }`}
                        >
                          {p.approvalStatus || 'pending'}
                        </span>
                      </p>
                    </div>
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
                          description: p.description || '',
                          image: p.image || INIT.image,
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
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Orders For My Branch ({orders.length})</h2>
            <p className="text-xs font-semibold text-[#0f1710]/60">
              Live status from MongoDB • {branch || 'your branch'} only • moves instantly
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {renderOrderBucket('Active / Pending', 'active')}
            {renderOrderBucket('Confirmed Items', 'confirmed')}
            {renderOrderBucket('Delivered Items', 'delivered')}
            {renderOrderBucket('Cancelled Items', 'cancelled')}
          </div>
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
