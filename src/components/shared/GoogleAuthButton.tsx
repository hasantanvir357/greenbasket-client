'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest, AuthUser, setAuthSession } from '@/lib/api';

interface GoogleAuthButtonProps {
  mode?: 'login' | 'register';
  /** When true, the branch must be chosen before the Google button can start. */
  requireBranch?: boolean;
  branch?: string;
  redirectTo?: string | null;
  onAttempt?: () => void;
}

interface GoogleJwtPayload {
  email?: string;
  name?: string;
  picture?: string;
  sub?: string;
}

interface GoogleAuthResponse {
  success?: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
}

/** NEXT_PUBLIC_* values are inlined by Next.js at build time. */
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

function decodeGoogleCredential(credential: string): GoogleJwtPayload | null {
  try {
    const parts = credential.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    );
    return JSON.parse(json) as GoogleJwtPayload;
  } catch {
    return null;
  }
}

/**
 * One Google flow for both /login and /register. The credential is sent to the
 * same backend route with the decoded claims, so the server can verify the JWT
 * or fall back to the decoded fields for older clients.
 */
export default function GoogleAuthButton({
  mode = 'login',
  requireBranch = false,
  branch = '',
  redirectTo,
  onAttempt,
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const onAttemptRef = useRef(onAttempt);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadWarning, setLoadWarning] = useState('');

  // /login passes requireBranch={false}, so it is never gated on a branch.
  const branchRequired = requireBranch && !branch.trim();
  const label = mode === 'register' ? 'Sign up with Google' : 'Continue with Google';

  useEffect(() => {
    onAttemptRef.current = onAttempt;
  }, [onAttempt]);

  useEffect(() => {
    setError('');
  }, [branch]);

  const exchangeCredential = useCallback(
    async (credential?: string) => {
      setError('');
      onAttemptRef.current?.();

      if (!credential) {
        setError('Google did not return a credential token. Please try again.');
        return;
      }
      if (branchRequired) {
        setError('Please select a branch before continuing with Google.');
        return;
      }

      const payload = decodeGoogleCredential(credential);
      if (!payload?.email || !payload?.sub) {
        setError('Could not read your Google account details. Please try again.');
        return;
      }

      const picture = payload.picture || '';
      const requestBody: Record<string, string> = {
        credential,
        email: payload.email,
        googleId: payload.sub,
        name: payload.name || payload.email.split('@')[0],
        picture,
        photoURL: picture,
      };
      if (branch.trim()) {
        requestBody.branch = branch.trim();
        requestBody.assignedStore = branch.trim();
      }

      setBusy(true);
      try {
        const data = await apiRequest<GoogleAuthResponse>('/api/auth/google', {
          method: 'POST',
          body: JSON.stringify(requestBody),
        });

        if (!data?.token || !data?.user) {
          throw new Error(data?.message || 'Google sign-in failed. Please try again.');
        }

        setAuthSession(data.token, data.user);
        router.replace(redirectTo || '/');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
      } finally {
        setBusy(false);
      }
    },
    [branch, branchRequired, redirectTo, router],
  );

  useEffect(() => {
    setReady(false);
    setLoadWarning('');

    if (!GOOGLE_CLIENT_ID) {
      console.warn(
        '[GreenBasket] NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing, so Google sign-in is disabled. Set it in Vercel/Next.js and rebuild.',
      );
      return;
    }
    if (branchRequired || !buttonRef.current) return;

    let active = true;
    let warningTimer: number | null = null;

    const warnScriptStalled = () => {
      if (warningTimer !== null) return;
      warningTimer = window.setTimeout(() => {
        if (!active) return;
        console.warn(
          '[GreenBasket] The Google sign-in script has not loaded yet; the button may stay unavailable until the script finishes loading.',
        );
        setLoadWarning('Google sign-in is still loading. Please wait a moment or refresh the page.');
      }, 8000);
    };

    const clearScriptWarning = () => {
      if (warningTimer !== null) {
        window.clearTimeout(warningTimer);
        warningTimer = null;
      }
      setLoadWarning('');
    };

    const mountButton = () => {
      const gsi = (
        window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (config: Record<string, unknown>) => void;
                renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
              };
            };
          };
        }
      ).google?.accounts?.id;

      if (!active || !gsi || !buttonRef.current) return;

      clearScriptWarning();
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response: { credential?: string }) => void exchangeCredential(response.credential),
        ux_mode: 'popup',
      });
      buttonRef.current.innerHTML = '';
      gsi.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text: mode === 'register' ? 'signup_with' : 'continue_with',
      });
      setReady(true);
    };

    const existing = document.getElementById('google-gsi-script') as HTMLScriptElement | null;
    if (existing) {
      if ((window as unknown as { google?: unknown }).google) {
        mountButton();
      } else {
        existing.addEventListener('load', mountButton, { once: true });
        warnScriptStalled();
      }
      return () => {
        active = false;
        existing.removeEventListener('load', mountButton);
        if (warningTimer !== null) window.clearTimeout(warningTimer);
      };
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = mountButton;
    script.onerror = () => {
      if (!active) return;
      console.warn(
        '[GreenBasket] The Google sign-in script failed to load; the Google button remains unavailable.',
      );
      setLoadWarning('Google sign-in could not load. Please try again later.');
    };
    document.body.appendChild(script);
    warnScriptStalled();

    return () => {
      active = false;
      script.removeEventListener('load', mountButton);
      if (warningTimer !== null) window.clearTimeout(warningTimer);
    };
  }, [GOOGLE_CLIENT_ID, mode, branchRequired, exchangeCredential]);

  return (
    <div className="space-y-2">
      {!GOOGLE_CLIENT_ID ? (
        <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-2.5 text-center text-xs font-bold text-[#0f1710]/70">
          Google sign-in is not configured for this deployment.
        </div>
      ) : branchRequired ? (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled
            className="flex w-full items-center justify-center rounded-xl border border-[#cfe2b8] bg-[#eef5e3] py-2.5 text-sm font-bold text-[#0f1710]/50"
          >
            {label}
          </button>
          <p className="text-center text-[11px] font-semibold text-[#0f1710]/60">
            Select a branch first to create your Google account.
          </p>
        </div>
      ) : (
        <>
          <div ref={buttonRef} className="flex min-h-11 justify-center" />
          {!ready && (
            <p
              role="status"
              className={`text-center text-[11px] font-semibold ${
                loadWarning ? 'text-amber-700' : 'text-[#0f1710]/60'
              }`}
            >
              {loadWarning || 'Loading Google sign-in...'}
            </p>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-center text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
      {busy && (
        <p className="text-center text-xs font-semibold text-[#0f1710]/70">Verifying Google account...</p>
      )}
    </div>
  );
}
