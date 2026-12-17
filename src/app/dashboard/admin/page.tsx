'use client';

import React, { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import { apiRequest } from '@/lib/api';

interface AdmProduct {
  _id: string;
  name: string;
  storeName: string;
  price: number;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

interface AdmUser {
  _id: string;
  name: string;
  email: string;
  role: 'customer' | 'store_manager' | 'admin';
}

function AdminContent() {
  const [products, setProducts] = useState<AdmProduct[]>([]);
  const [users, setUsers] = useState<AdmUser[]>([]);
  const [notice, setNotice] = useState('');

  const loadAll = async () => {
    const [pRes, uRes] = await Promise.all([
      apiRequest<{ products: AdmProduct[] }>('/api/products?limit=100').catch(() => ({ products: [] })),
      apiRequest<{ users: AdmUser[] }>('/api/users').catch(() => ({
        users: [],
      })),
    ]);
    setProducts(pRes.products || []);
    setUsers(uRes.users || []);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (active) await loadAll();
    })();
    return () => {
      active = false;
    };
  }, []);

  const setApproval = async (id: string, approvalStatus: 'approved' | 'rejected') => {
    await apiRequest(`/api/products/${id}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus }),
    });
    setProducts((prev) => prev.map((p) => (p._id === id ? { ...p, approvalStatus } : p)));
    setNotice(`Product marked ${approvalStatus}.`);
  };

  const setRole = async (userId: string, role: 'customer' | 'store_manager' | 'admin') => {
    await apiRequest(`/api/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role } : u)));
    setNotice('User role updated.');
  };

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-7 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-on-green">Admin Control — Full Access</h1>
          <p className="text-xs text-on-green">
            Approve store items, manage user roles, and oversee all store activity.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 lg:grid-cols-12">
        {notice && (
          <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-2.5 text-xs font-bold lg:col-span-12">
            {notice}
          </div>
        )}

        {/* Product Approvals */}
        <div className="space-y-2.5 lg:col-span-7">
          <h2 className="text-base font-extrabold">Store Product Approvals ({products.length})</h2>
          {products.map((p) => (
            <div
              key={p._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
            >
              <div>
                <p className="text-sm font-bold">{p.name}</p>
                <p className="text-xs text-[#0f1710]/70">
                  {p.storeName} • ৳{p.price} • <span className="font-bold">{p.approvalStatus || 'pending'}</span>
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setApproval(p._id, 'approved')}
                  className="btn-primary-green rounded-lg border border-[#cfe2b8] px-3 py-1 text-xs"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setApproval(p._id, 'rejected')}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Users & Roles */}
        <div className="space-y-2.5 lg:col-span-5">
          <h2 className="text-base font-extrabold">Users & Roles ({users.length})</h2>
          {users.map((u) => (
            <div
              key={u._id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#cfe2b8] bg-white p-3.5"
            >
              <div>
                <p className="text-sm font-bold">{u.name}</p>
                <p className="text-xs text-[#0f1710]/70">{u.email}</p>
              </div>
              <select
                value={u.role}
                onChange={(e) => setRole(u._id, e.target.value as 'customer' | 'store_manager' | 'admin')}
                className="rounded-xl border border-[#cfe2b8] bg-white px-2.5 py-1 text-xs font-bold"
              >
                <option value="customer">customer</option>
                <option value="store_manager">store_manager</option>
                <option value="admin">admin</option>
              </select>
            </div>
          ))}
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
