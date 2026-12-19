'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  IdCard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Pencil,
  Save,
  ShieldCheck,
  Store,
  User,
  X,
} from 'lucide-react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import BrandWordmark from '@/components/shared/BrandWordmark';
import ProductImage from '@/components/shared/ProductImage';
import {
  AuthUser,
  clearAuthSession,
  getStoredUser,
  updateMyProfile,
  updateStoredUser,
} from '@/lib/api';

const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  store_manager: 'Store Manager',
  manager: 'Store Manager',
  admin: 'Administrator',
};

function getDashboardPath(role?: string) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'store_manager' || role === 'manager') return '/dashboard/manager';
  return '/dashboard/customer';
}

function ProfileContent() {
  const router = useRouter();

  // The auth blob is the single source of truth: the Navbar reads it too, so
  // re-reading it on `gb-auth-change` keeps both surfaces in lockstep.
  const [user, setUser] = useState<AuthUser | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener('gb-auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gb-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const startEditing = () => {
    if (!user) return;
    setName(user.name || '');
    setPhotoURL(user.photoURL || '');
    setError('');
    setSaved('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setError('');
    setSaved('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const submittedName = name.trim();
    if (!submittedName) {
      setError('Please enter your name.');
      return;
    }
    const submittedPhoto = photoURL.trim();

    setSaving(true);
    setError('');
    setSaved('');
    try {
      const updated = await updateMyProfile({ name: submittedName, photoURL: submittedPhoto });
      const nextName = typeof updated.name === 'string' && updated.name ? updated.name : submittedName;
      const nextPhoto = typeof updated.photoURL === 'string' ? updated.photoURL : submittedPhoto;
      // Write back to localStorage + fire `gb-auth-change` so this page and the
      // Navbar reflect the new name/photo immediately — no reload needed.
      updateStoredUser({ name: nextName, photoURL: nextPhoto });
      setSaved('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    router.push('/login');
  };

  if (!user) return null;

  const dashboardPath = getDashboardPath(user.role);
  // While the form is open the avatar / heading preview what will be saved.
  const previewName = editing ? name : user.name;
  const previewPhoto = editing ? photoURL.trim() : user.photoURL;

  return (
    <div className="bg-white text-[#0f1710]">
      <div className="border-b border-[#cfe2b8] bg-primary-olive-gradient py-9 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold text-on-green">My Profile</h1>
          <p className="mt-1 text-sm text-on-green">Your GreenBasket account details in one place.</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#cfe2b8] bg-white shadow-xs">
          <div className="bg-soft-olive-gradient px-6 py-6">
            <BrandWordmark tone="light" size="md" />
          </div>

          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
            <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#cfe2b8] bg-white">
              <ProductImage
                src={previewPhoto}
                alt={previewName || user.name}
                fill
                className="object-cover"
                sizes="96px"
              />
            </span>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-extrabold text-[#0f1710]">{previewName}</h2>
              <p className="mt-1 flex items-center gap-2 break-all text-sm text-[#0f1710]/75">
                <Mail className="h-4 w-4 shrink-0" />
                {user.email}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-white" />
                  {ROLE_LABELS[user.role] || user.role}
                </span>
                {user.assignedStore ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-bold text-[#0f1710]">
                    <Store className="h-3.5 w-3.5" />
                    {user.assignedStore}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe2b8] bg-white px-3 py-1 text-xs font-bold text-[#0f1710]">
                  <IdCard className="h-3.5 w-3.5" />
                  ID: {user._id}
                </span>
              </div>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={startEditing}
                className="btn-primary-green inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm sm:self-center"
              >
                <Pencil className="h-4 w-4 text-white" />
                Edit Profile
              </button>
            )}
          </div>

          {editing && (
            <form onSubmit={handleSave} className="space-y-4 border-t border-[#eef5e3] p-6">
              <div>
                <label
                  htmlFor="gb-profile-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0f1710]"
                >
                  Full Name
                </label>
                <input
                  id="gb-profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="gb-profile-photo"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0f1710]"
                >
                  Photo URL
                </label>
                <input
                  id="gb-profile-photo"
                  type="url"
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#0f1710]/65">
                  The avatar above previews your photo live — empty or broken links fall back to the default image.
                </p>
              </div>

              {error && (
                <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary-green inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  ) : (
                    <Save className="h-4 w-4 text-white" />
                  )}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] bg-white px-5 py-3 text-sm font-bold text-[#0f1710] transition hover:bg-[#eef5e3] disabled:opacity-60"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
              </div>
            </form>
          )}

          {!editing && saved && (
            <p className="mx-6 mb-2 rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-3 text-xs font-semibold text-[#0f1710]">
              {saved}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 border-t border-[#eef5e3] p-6 sm:grid-cols-3">
            <Link
              href={dashboardPath}
              className="btn-primary-green inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm"
            >
              <LayoutDashboard className="h-4 w-4 text-white" />
              My Dashboard
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] bg-white px-4 py-3 text-sm font-bold text-[#0f1710] transition hover:bg-[#eef5e3]"
            >
              <User className="h-4 w-4" />
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['customer', 'store_manager', 'admin']}>
      <ProfileContent />
    </ProtectedRoute>
  );
}
