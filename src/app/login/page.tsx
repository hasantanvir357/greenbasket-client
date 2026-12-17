'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogIn, Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest, AuthUser, setAuthSession } from '@/lib/api';
import GoogleSignInButton from '@/components/shared/GoogleSignInButton';

interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: AuthUser;
}

function getDefaultDashboard(role: string) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'store_manager') return '/dashboard/manager';
  return '/dashboard/customer';
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect');
  const justRegistered = searchParams.get('registered') === 'true';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      setAuthSession(data.token, data.user);
      router.push(redirectTarget || getDefaultDashboard(data.user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<LoginResponse>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      });
      setAuthSession(data.token, data.user);
      router.push(redirectTarget || getDefaultDashboard(data.user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full overflow-hidden rounded-3xl border border-[#cfe2b8] bg-white text-[#0f1710] shadow-sm"
      >
        {/* Green + Light Olive Gradient Header -> White Text */}
        <div className="bg-primary-olive-gradient px-6 py-7 text-white">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2.5">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/40">
                <Image src="/icon.svg" alt="GreenBasket logo" width={28} height={28} unoptimized className="h-7 w-7" priority />
              </span>
              <span className="text-lg font-extrabold text-white">
                Green<span className="text-[#dce8be]">Basket</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/40 bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="h-3 w-3 text-white" />
              <span className="text-white">Green</span>
              <span className="text-[#dce8be]">Basket</span>
              <span className="text-white">Access</span>
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-on-green">Welcome Back</h1>
          <p className="mt-1 text-xs text-on-green sm:text-sm">
            Sign in to shop fresh groceries or manage your store dashboard.
          </p>
        </div>

        {/* White Form Body -> Black Text */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
          {justRegistered && !error && (
            <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-3 text-xs font-semibold text-[#0f1710]">
              Account created successfully. Please log in to continue.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">
              Email Address
            </label>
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0f1710]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0f1710]/60" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#cfe2b8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="btn-primary-green flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3 text-sm disabled:opacity-60"
          >
            <LogIn className="h-4 w-4 text-white" />
            <span>{loading ? 'Signing in...' : 'Login'}</span>
            <ArrowRight className="h-4 w-4 text-white" />
          </motion.button>

          <div className="relative py-1 text-center">
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-[#eef5e3]" />
            <span className="relative bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#0f1710]/50">or</span>
          </div>

          <GoogleSignInButton onCredential={handleGoogleCredential} />

          <p className="text-center text-xs text-[#0f1710]/75 sm:text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-bold text-[#0f1710] underline underline-offset-4 hover:opacity-75">
              Register here
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#0f1710]">Loading login...</div>}>
      <LoginForm />
    </Suspense>
  );
}
