'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, AuthUser, setAuthSession } from '@/lib/api';

interface GoogleSignInButtonProps {
  mode?: 'login' | 'register';
  role?: 'customer' | 'store_manager' | 'manager';
  redirectTo?: string | null;
  onError?: (message: string) => void;
  /** When provided, the raw credential is handed to the caller instead of being exchanged here. */
  onCredential?: (credential: string) => void;
  /** Extra query string for the no-JS fallback link (e.g. `mode=register&role=customer`). */
  fallbackQuery?: string;
}

interface GoogleJwtPayload {
  email?: string;
  name?: string;
  picture?: string;
  sub?: string;
}

function decodeGoogleCredential(credential: string): GoogleJwtPayload | null {
  try {
    const parts = credential.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json) as GoogleJwtPayload;
  } catch {
    return null;
  }
}

function dashboardByRole(role: string) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'store_manager' || role === 'manager') return '/dashboard/manager';
  return '/dashboard/customer';
}

export default function GoogleSignInButton({
  mode = 'login',
  role = 'customer',
  redirectTo,
  onError,
  onCredential,
  fallbackQuery,
}: GoogleSignInButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;

    const handleCredential = async (response: { credential?: string }) => {
      if (!response.credential) {
        onError?.('Google did not return a credential token.');
        return;
      }

      // The login/register pages exchange the credential themselves.
      if (onCredential) {
        onCredential(response.credential);
        return;
      }

      const payload = decodeGoogleCredential(response.credential);
      if (!payload?.email || !payload?.sub) {
        onError?.('Could not read Google account details.');
        return;
      }

      setBusy(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: payload.email,
            name: payload.name || payload.email.split('@')[0],
            photoURL: payload.picture || '',
            googleId: payload.sub,
            ...(mode === 'register' ? { role } : {}),
          }),
        });

        const data = (await res.json()) as {
          success?: boolean;
          message?: string;
          token?: string;
          user?: AuthUser;
        };

        if (!res.ok || !data.token || !data.user) {
          throw new Error(data.message || 'Google sign-in failed.');
        }

        setAuthSession(data.token, data.user);
        router.push(redirectTo || dashboardByRole(data.user.role));
      } catch (err) {
        onError?.(err instanceof Error ? err.message : 'Google sign-in failed.');
      } finally {
        setBusy(false);
      }
    };

    const mountButton = () => {
      const googleObj = (
        window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (cfg: Record<string, unknown>) => void;
                renderButton: (el: HTMLElement, cfg: Record<string, unknown>) => void;
              };
            };
          };
        }
      ).google;

      const idApi = googleObj?.accounts?.id;
      if (!idApi || !buttonRef.current) return;

      idApi.initialize({
        client_id: clientId,
        callback: handleCredential,
      });

      buttonRef.current.innerHTML = '';
      idApi.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text: mode === 'register' ? 'signup_with' : 'continue_with',
      });
      setGsiReady(true);
    };

    if (document.getElementById('google-gsi-script')) {
      mountButton();
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = mountButton;
    script.onerror = () => setGsiReady(false);
    document.body.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, mode, role, redirectTo]);

  const fallbackHref = `${API_BASE_URL}/api/auth/google?${fallbackQuery || `mode=${mode}&role=${role}`}${
    !fallbackQuery && redirectTo ? `&redirect=${encodeURIComponent(redirectTo)}` : ''
  }`;

  return (
    <div className="space-y-2">
      <div ref={buttonRef} className={`flex justify-center ${gsiReady ? '' : 'hidden'}`} />

      {!gsiReady && (
        <a
          href={fallbackHref}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] bg-[#eef5e3] py-2.5 text-sm font-bold text-[#0f1710] transition hover:bg-[#dce8be]"
        >
          <span>{mode === 'register' ? 'Sign up with Google' : 'Continue with Google'}</span>
        </a>
      )}

      {busy && <p className="text-center text-xs font-semibold text-[#0f1710]/70">Verifying Google account...</p>}
    </div>
  );
}
