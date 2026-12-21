'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest, AuthUser, setAuthSession } from '@/lib/api';

interface GoogleAuthButtonProps {
  mode?: 'login' | 'register';
  /** Optional branch; if omitted on /register, the backend assigns a default branch. */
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

interface GoogleAccountsId {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
  disableAutoSelect?: () => void;
  cancel?: () => void;
}

function getGoogleIdApi(): GoogleAccountsId | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window as unknown as {
      google?: {
        accounts?: {
          id?: GoogleAccountsId;
        };
      };
    }
  ).google?.accounts?.id;
}

/** NEXT_PUBLIC_* values are inlined by Next.js at build time. */
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

function decodeGoogleCredential(credential: string): GoogleJwtPayload | null {
  try {
    const parts = credential.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64Url.length % 4)) % 4;
    const base64 = base64Url.padEnd(base64Url.length + padLength, '=');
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
  branch = '',
  redirectTo,
  onAttempt,
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const onAttemptRef = useRef(onAttempt);
  const branchRef = useRef(branch);
  const redirectToRef = useRef(redirectTo);
  const inFlightRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadWarning, setLoadWarning] = useState('');

  useEffect(() => {
    onAttemptRef.current = onAttempt;
  }, [onAttempt]);

  useEffect(() => {
    branchRef.current = branch;
  }, [branch]);

  useEffect(() => {
    redirectToRef.current = redirectTo;
  }, [redirectTo]);

  const exchangeCredential = useCallback(
    async (credential?: string) => {
      if (inFlightRef.current) return;

      setError('');
      onAttemptRef.current?.();

      if (!credential) {
        setError('Google did not return a credential token. Please try again.');
        return;
      }

      const payload = decodeGoogleCredential(credential);
      if (!payload?.email || !payload?.sub) {
        setError('Could not read your Google account details. Please try again.');
        return;
      }

      const picture = payload.picture || '';
      const selectedBranch = branchRef.current.trim();
      const requestBody: Record<string, string> = {
        credential,
        email: payload.email,
        googleId: payload.sub,
        name: payload.name || payload.email.split('@')[0],
        picture,
        photoURL: picture,
      };
      if (selectedBranch) {
        requestBody.branch = selectedBranch;
        requestBody.assignedStore = selectedBranch;
      }

      inFlightRef.current = true;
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
        router.replace(redirectToRef.current || '/');
        router.refresh();
      } catch (err) {
        console.error('[GreenBasket Google Auth] Sign-in failed:', err);
        setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
      } finally {
        inFlightRef.current = false;
        setBusy(false);
      }
    },
    [router],
  );

  const exchangeCredentialRef = useRef(exchangeCredential);
  useEffect(() => {
    exchangeCredentialRef.current = exchangeCredential;
  }, [exchangeCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      console.warn(
        '[GreenBasket] NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing, so Google sign-in is disabled. Set it in Vercel/Next.js and rebuild.',
      );
      return;
    }
    if (!buttonRef.current) return;

    let active = true;
    let mounted = false;
    let warningTimer: number | null = null;
    let pollTimer: number | null = null;

    const clearTimers = () => {
      if (warningTimer !== null) {
        window.clearTimeout(warningTimer);
        warningTimer = null;
      }
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const warnScriptStalled = () => {
      if (warningTimer !== null) return;
      warningTimer = window.setTimeout(() => {
        if (!active || mounted) return;
        console.warn(
          '[GreenBasket] The Google sign-in script has not loaded yet; the button may stay unavailable until the script finishes loading.',
        );
        setLoadWarning('Google sign-in is still loading. Please wait a moment or refresh the page.');
      }, 8000);
    };

    const mountButton = () => {
      const gsi = getGoogleIdApi();
      if (!active || mounted || !gsi || !buttonRef.current) return;

      mounted = true;
      clearTimers();
      setLoadWarning('');

      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response: { credential?: string }) => void exchangeCredentialRef.current(response.credential),
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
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

    const handleScriptError = () => {
      if (!active || mounted) return;
      clearTimers();
      console.warn(
        '[GreenBasket] The Google sign-in script failed to load; the Google button remains unavailable.',
      );
      setLoadWarning('Google sign-in could not load. Please try again later.');
    };

    // If GSI is already loaded (e.g., navigating between /login and /register), mount immediately.
    if (getGoogleIdApi()) {
      const immediateTimer = window.setTimeout(mountButton, 0);
      return () => {
        active = false;
        window.clearTimeout(immediateTimer);
        clearTimers();
      };
    }

    let script = document.getElementById('google-gsi-script') as HTMLScriptElement | null;
    if (script && script.dataset.gsiFailed === 'true') {
      script.remove();
      script = null;
    }

    if (!script) {
      script = document.createElement('script');
      script.id = 'google-gsi-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      const createdScript = script;
      createdScript.addEventListener(
        'error',
        () => {
          createdScript.dataset.gsiFailed = 'true';
        },
        { once: true },
      );
      document.body.appendChild(script);
    }

    const onLoad = () => mountButton();
    const onError = () => handleScriptError();

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
    warnScriptStalled();

    // Guard against the race where the script finishes loading before the load listener is attached.
    pollTimer = window.setInterval(() => {
      if (getGoogleIdApi()) {
        mountButton();
      }
    }, 150);

    return () => {
      active = false;
      clearTimers();
      script?.removeEventListener('load', onLoad);
      script?.removeEventListener('error', onError);
    };
  }, [mode]);

  return (
    <div className="space-y-2">
      {!GOOGLE_CLIENT_ID ? (
        <div className="rounded-xl border border-[#cfe2b8] bg-[#eef5e3] px-4 py-2.5 text-center text-xs font-bold text-[#0f1710]/70">
          Google sign-in is not configured for this deployment.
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
