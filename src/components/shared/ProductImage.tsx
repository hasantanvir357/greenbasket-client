'use client';

import React, { useState } from 'react';
import Image from 'next/image';

const FALLBACK_SRC = '/image-fallback.svg';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

/**
 * `next/image` wrapper with a dependable `onError` fallback.
 *
 * Broken or missing product photos (e.g. an "Anarosh" listing whose CDN URL
 * 404s) swap to a local placeholder instead of leaving a blank tile, and an
 * empty/invalid `src` goes straight to the placeholder.
 */
export default function ProductImage({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  className = '',
}: ProductImageProps) {
  const trimmed = typeof src === 'string' ? src.trim() : '';
  // Remember *which* source failed instead of using an effect + reset, so a new
  // `src` automatically renders again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc !== null && failedSrc === trimmed;

  const resolved = !trimmed || failed ? FALLBACK_SRC : trimmed;
  const isFallback = resolved === FALLBACK_SRC;

  const handleError = () => {
    if (!isFallback && failedSrc !== trimmed) setFailedSrc(trimmed);
  };

  const classes = `${className} ${isFallback ? 'bg-[#eef5e3] object-contain p-3' : ''}`.trim();

  if (fill) {
    return (
      <Image
        src={resolved}
        alt={alt}
        fill
        unoptimized
        sizes={sizes}
        priority={priority}
        onError={handleError}
        className={classes}
      />
    );
  }

  return (
    <Image
      src={resolved}
      alt={alt}
      width={width ?? 400}
      height={height ?? 300}
      unoptimized
      sizes={sizes}
      priority={priority}
      onError={handleError}
      className={classes}
    />
  );
}
