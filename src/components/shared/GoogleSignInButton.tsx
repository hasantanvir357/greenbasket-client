'use client';

import React, { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (res: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

let gisScript: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisScript) {
    gisScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google Sign-In failed to load'));
      document.head.appendChild(script);
    });
  }
  return gisScript;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

interface Props {
  onCredential: (credential: string) => void;
  /** Extra query string for the backend `/api/auth/google` fallback (e.g. `mode=register&role=customer`). */
  fallbackQuery?: string;
}

/**
 * Continue with Google: uses Google Identity Services when
 * `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured, otherwise falls back to the
 * backend `/api/auth/google` OAuth flow.
 */
export default function GoogleSignInButton({ onCredential, fallbackQuery = '' }: Props) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [gisFailed, setGisFailed] = useState(false);
  const callbackRef = useRef(onCredential);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID || gisFailed) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => callbackRef.current(res.credential),
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 300,
        });
      })
      .catch(() => {
        if (!cancelled) setGisFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [gisFailed]);

  if (!CLIENT_ID || gisFailed) {
    return (
      <button
        type="button"
        title={CLIENT_ID ? undefined : 'Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable the Google sign-in button'}
        onClick={() => {
          // External backend OAuth URL (not a Next.js route).
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `${API_BASE_URL}/api/auth/google${fallbackQuery ? `?${fallbackQuery}` : ''}`;
        }}
        className="btn-lift flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#cfe2b8] bg-white py-3 text-sm font-semibold text-[#0f1710] hover:bg-[#f7faf4]"
      >
        <GoogleGlyph />
        Continue with Google
      </button>
    );
  }

  return <div ref={buttonRef} className="flex justify-center" />;
}
