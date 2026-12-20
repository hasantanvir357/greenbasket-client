'use client';

import React, { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import AnnualReportPie from '@/components/admin/AnnualReportPie';
import {
  AnnualReport,
  AppUser,
  OrderRecord,
  UserCounts,
  apiRequest,
  deleteOrder,
  deleteUser,
  fetchAllOrders,
  fetchAnnualReport,
  fetchUsers,
  setProductApproval,
  updateOrderStatus,
  updateUserRole,
} from '@/lib/api';

interface AdmProduct {
  _id: string;
  id?: string;
  name: string;
  storeName: string;
  category?: string;
  price: number;
  stock?: number;
  unit?: string;
  image?: string;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

/** API products expose either a Mongo `_id` or a seed/user-facing `id`. */
function productId(product: AdmProduct): string {
  return product._id || product.id || '';
}

const ORDER_STATUSES = ['pending', 'confirmed', 'delivered', 'cancelled'] as const;

type OrderBucket = 'active' | 'confirmed' | 'delivered';

const bucketOf = (order: OrderRecord): OrderBucket => {
  const status = String(order.status).toLowerCase();
  if (status === 'confirmed') return 'confirmed';
  if (status === 'delivered') return 'delivered';
  return 'active';
};

const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: 'bg-[#fff7e0] text-[#8a6d1a] border-[#f0e0a8]',
  confirmed: 'bg-[#e8f4ff] text-[#14507f] border-[#c4def5]',
  delivered: 'bg-[#eef5e3] text-[#235731] border-[#cfe2b8]',
  cancelled: 'bg-[#fdecec] text-[#9b1c1c] border-[#f5c6c6]',
};

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#cfe2b8] bg-white p-4 shadow-xs">
      <p className="text-[11px] font-black uppercase tracking-wider text-[#0f1710]/55">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-[#0f1710]">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-[#0f1710]/60">{hint}</p>}
    </div>
  );
}

function AdminContent() {
  const currentYear = new Date().getFullYear();
  const [products, setProducts] = useState<AdmProduct[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [counts, setCounts] = useState<UserCounts>({ customer: 0, manager: 0, total: 0 });
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [report, setReport] = useState<AnnualReport | null>(null);
  const [year, setYear] = useState(currentYear);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadCore = async () => {
    setLoading(true);
    setError('');
    const [productResult, userResult, orderResult] = await Promise.all([
      apiRequest<{ products: AdmProduct[] }>('/api/products?limit=500&includeAll=true').catch(() => ({
        products: [] as AdmProduct[],
      })),
      fetchUsers().catch(() => null),
      fetchAllOrders().catch(() => [] as OrderRecord[]),
    ]);

    setProducts((productResult.products || []).map((p) => ({ ...p, _id: p._id || p.id || '' })));
    setUsers(userResult?.users ?? []);
    setCounts(userResult?.counts ?? { customer: 0, manager: 0, total: 0 });
    setAllOrders(orderResult ?? []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (active) await loadCore();
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAnnualReport(year)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load the annual report');
      });
    return () => {
      active = false;
    };
  }, [year]);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setError('');
    try {
      await action();
      setNotice(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const setApproval = (product: AdmProduct, approvalStatus: 'approved' | 'rejected') => {
    const id = productId(product);
    if (!id) return;
    run(async () => {
      await setProductApproval(id, approvalStatus);
      setProducts((prev) =>
        prev.map((p) => (productId(p) === id ? { ...p, approvalStatus } : p)),
      );
    }, `Product ${approvalStatus}.`);
  };

  const changeRole = (userId: string, role: 'customer' | 'manager' | 'admin') =>
    run(async () => {
      await updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role } : u)));
    }, 'User role updated.');

  const deleteAccount = (userId: string, name: string) => {
    if (!window.confirm(`Delete "${name}" from GreenBasket?`)) return;
    run(async () => {
      await deleteUser(userId);
      const next = users.filter((u) => u._id !== userId);
      setUsers(next);
      setCounts({
        customer: next.filter((u) => u.role === 'customer').length,
        manager: next.filter((u) => u.role === 'manager' || u.role === 'store_manager').length,
        total: next.length,
      });
    }, 'User deleted.');
  };

  const changeOrderStatus = (orderId: string, status: (typeof ORDER_STATUSES)[number]) =>
    run(async () => {
      await updateOrderStatus(orderId, status);
      setAllOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
    }, `Order marked ${status}.`);

  const removeOrder = (orderId: string) =>
    run(async () => {
      await deleteOrder(orderId);
      setAllOrders((prev) => prev.filter((o) => o._id !== orderId));
    }, 'Order deleted.');

  // Seeded catalog items are pre-approved; only manager submissions need review.
  const pendingProducts = products.filter(
    (p) => (p.approvalStatus || 'pending') === 'pending' && !String(p.id || '').startsWith('gb-'),
  );
  const pieSlices =
    report && report.categories.length > 0
      ? report.categories.map((c) => ({ label: c.category || 'Other', value: Math.round(c.revenue) }))
      : (report?.months ?? [])
          .filter((m) => m.revenue > 0)
          .map((m) => ({ label: m.month, value: Math.round(m.revenue) }));

  const years = Array.from({ length: 4 }, (_, i) => currentYear - i);

  const activeOrders = allOrders.filter((o) => bucketOf(o) === 'active');
  const confirmedOrders = allOrders.filter((o) => bucketOf(o) === 'confirmed');
  const deliveredOrders = allOrders.filter((o) => bucketOf(o) === 'delivered');

  const renderOrderBucket = (title: string, bucket: OrderBucket) => {
    const rows = bucket === 'active' ? activeOrders : bucket === 'confirmed' ? confirmedOrders : deliveredOrders;
    return (
      <section className="space-y-2.5 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold">{title}</h3>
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
                <p className="mt-1 text-[11px] text-[#0f1710]/55">
                  {o.deliveryAddress} •{' '}
                  {o.paymentMethod === 'virtual_card' ? 'Virtual Card' : o.paymentMethod === 'stripe' ? 'Stripe' : 'Cash on Delivery'}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase ${ORDER_STATUS_STYLES[String(o.status)] || 'border-[#cfe2b8] bg-white'}`}
                  >
                    {o.status}
                  </span>
                  {bucket !== 'delivered' && (
                    <div className="flex items-center gap-2">
                      <select
                        value={ORDER_STATUSES.includes(o.status as (typeof ORDER_STATUSES)[number]) ? o.status : 'pending'}
                        onChange={(e) => changeOrderStatus(o._id, e.target.value as (typeof ORDER_STATUSES)[number])}
                        aria-label={`Status for order ${o._id}`}
                        className="rounded-lg border border-[#cfe2b8] bg-white px-2 py-1 text-[11px] font-bold"
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeOrder(o._id)}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                      >
                        Reject
                      </button>
                    </div>
                  )}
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
          <h1 className="text-2xl font-extrabold text-on-green">Admin Control — Full Access</h1>
          <p className="text-xs text-on-green">
            Approve listings, manage roles, oversee orders, and read the annual report.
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

        {/* Compact KPIs above the active queue and report */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Total Orders" value={loading ? '—' : allOrders.length} hint="All time" />
          <StatCard
            label="Active / Pending"
            value={loading ? '—' : activeOrders.length}
            hint="Needs attention"
          />
          <StatCard
            label="Delivered"
            value={loading ? '—' : deliveredOrders.length}
            hint="Completed"
          />
          <StatCard label="Users" value={loading ? '—' : counts.total} hint="All accounts" />
        </div>

        {/* Product approvals + Users */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="text-base font-extrabold">Manager Submissions ({pendingProducts.length})</h2>
            {loading ? (
              <div className="h-40 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
            ) : pendingProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cfe2b8] bg-soft-olive-gradient p-6 text-center text-sm">
                No manager submissions awaiting review.
              </div>
            ) : (
              pendingProducts.map((p) => (
                <div
                  key={productId(p)}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{p.name}</p>
                    <p className="text-xs text-[#0f1710]/70">
                      {p.storeName} • ৳{p.price}
                      {p.unit ? `/${p.unit}` : ''} •{' '}
                      <span className="font-bold text-[#8a6d1a]">{p.approvalStatus || 'pending'}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setApproval(p, 'approved')}
                      className="btn-primary-green rounded-lg border border-[#cfe2b8] px-3 py-1 text-xs"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setApproval(p, 'rejected')}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Users & Roles */}
          <div className="space-y-2.5 lg:col-span-5">
            <h2 className="text-base font-extrabold">Users & Roles ({users.length})</h2>
            {loading ? (
              <div className="h-40 animate-pulse rounded-2xl border border-[#cfe2b8] bg-[#eef5e3]" />
            ) : users.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cfe2b8] bg-soft-olive-gradient p-6 text-center text-sm">
                No users found.
              </div>
            ) : (
              users.map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {u.name}
                      {u.isBanned && (
                        <span className="ml-2 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                          Banned
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-[#0f1710]/70">{u.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.role === 'store_manager' ? 'manager' : u.role}
                      onChange={(e) => changeRole(u._id, e.target.value as 'customer' | 'manager' | 'admin')}
                      aria-label={`Role for ${u.name}`}
                      className="rounded-xl border border-[#cfe2b8] bg-white px-2.5 py-1 text-xs font-bold"
                    >
                      <option value="customer">Customer</option>
                      <option value="manager">Store Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteAccount(u._id, u.name)}
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Orders: all branches, split by fulfilment bucket */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Orders ({allOrders.length})</h2>
            <p className="text-xs font-semibold text-[#0f1710]/60">All branches • buckets update immediately</p>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {renderOrderBucket('Active / Pending', 'active')}
            {renderOrderBucket('Confirmed Items', 'confirmed')}
            {renderOrderBucket('Delivered Items', 'delivered')}
          </div>
        </div>

        {/* Annual report */}
        <div className="rounded-3xl border border-[#cfe2b8] bg-soft-olive-gradient p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#0f1710]">Annual Report — {year}</h2>
              <p className="text-xs text-[#0f1710]/70">Revenue split by category (falls back to monthly revenue).</p>
            </div>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Report year"
              className="rounded-xl border border-[#cfe2b8] bg-white px-3 py-2 text-sm font-bold text-[#0f1710]"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total Orders" value={report?.summary.totalOrders ?? '—'} />
            <StatCard label="Cancelled" value={report?.summary.cancelledOrders ?? '—'} />
            <StatCard label="Items Sold" value={report?.summary.totalItems ?? '—'} />
            <StatCard label="Revenue" value={report ? `৳${report.summary.totalRevenue.toLocaleString()}` : '—'} />
          </div>

          <div className="mt-6 rounded-2xl border border-[#cfe2b8] bg-white p-4 sm:p-6">
            <AnnualReportPie
              slices={pieSlices}
              centerLabel="Revenue"
              centerValue={report ? `৳${Math.round(report.summary.totalRevenue).toLocaleString()}` : '৳0'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminContent />
    </ProtectedRoute>
  );
}
