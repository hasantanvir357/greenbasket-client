'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { UserPlus, Mail, Lock, User, Image as ImageIcon, Store, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest, AuthUser, setAuthSession } from '@/lib/api';
import GoogleSignInButton from '@/components/shared/GoogleSignInButton';
import BrandWordmark from '@/components/shared/BrandWordmark';

const PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

interface LoginResponse {
  token: string;
  user: AuthUser;
}

function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'manager'>('customer');
  const [assignedStore, setAssignedStore] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!PASSWORD_POLICY.test(password)) {
      setError('Password must be at least 6 characters with at least one uppercase and one lowercase letter.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ token?: string; user?: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          photoURL,
          password,
          role,
          assignedStore: role === 'manager' ? assignedStore : '',
        }),
      });

      // Most servers return only the new user, so exchange the credentials for
      // a real token immediately. Without this the Navbar keeps showing
      // Login/Register and the new account's cart scope never activates.
      if (data?.token && data?.user) {
        setAuthSession(data.token, data.user);
      } else if (data?.user) {
        const session = await apiRequest<LoginResponse>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthSession(session.token, session.user);
      }

      // Post-registration: everyone lands on Home — same as login.
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential, role }),
      });
      setAuthSession(data.token, data.user);
      // Google registration behaves exactly like the password form: Home.
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-lg items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full overflow-hidden rounded-3xl border border-[#cfe2b8] bg-white text-[#0f1710] shadow-sm"
      >
        {/* Green + Light Olive Gradient Header -> White Text */}
        <div className="bg-primary-olive-gradient px-6 py-7 text-white">
          <div className="mb-3 flex items-center justify-between">
            <BrandWordmark tone="dark" size="md" priority />
            <span className="inline-flex items-center gap-1 rounded-full border border-white/50 bg-white/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3 text-white" />
              Join GreenBasket
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-on-green">Create Your Account</h1>
          <p className="mt-1 text-xs text-on-green sm:text-sm">Sign up as a shopper or register as a store manager.</p>
        </div>

        {/* White Form Body -> Black Text */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">
              Photo URL (Optional)
            </label>
            <div className="relative">
              <ImageIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'customer' | 'manager')}
                className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0f1710] focus:border-[#6cbd45] focus:outline-none"
              >
                <option value="customer">Customer (Shopper)</option>
                <option value="manager">Store Manager</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Abc123"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {role === 'manager' && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">Store Name</label>
              <div className="relative">
                <Store className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
                <input
                  type="text"
                  value={assignedStore}
                  onChange={(e) => setAssignedStore(e.target.value)}
                  placeholder="e.g. GreenBasket Lalbagh Hub"
                  className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
                />
              </div>
            </motion.div>
          )}

          <p className="text-[11px] text-[#0f1710]/65">
            Password rule: minimum 6 characters, at least 1 uppercase and 1 lowercase letter.
          </p>

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="btn-primary-green flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3 text-sm disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4 text-white" />
            <span>{loading ? 'Creating account...' : 'Register'}</span>
            <ArrowRight className="h-4 w-4 text-white" />
          </motion.button>

          <div className="relative py-1 text-center">
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-[#eef5e3]" />
            <span className="relative bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#0f1710]/50">or</span>
          </div>

          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            fallbackQuery={`mode=register&role=${role}`}
          />

          <p className="text-center text-xs text-[#0f1710]/75 sm:text-sm">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-[#0f1710] underline underline-offset-4 hover:opacity-75">
              Login here
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#0f1710]">Loading register...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
