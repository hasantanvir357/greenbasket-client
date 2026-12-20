'use client';

import React, { useState } from 'react';
import Image from 'next/image';

const CATEGORY_FALLBACKS: Record<string, string> = {
  vegetables: '/products/vegetables.svg',
  fruits: '/products/fruits.svg',
  fish: '/products/fish.svg',
  meats: '/products/meats.svg',
  eggs: '/products/eggs.svg',
  milk: '/products/milk.svg',
};

const DEFAULT_FALLBACK = '/image-fallback.svg';

function fallbackFor(src: string, category?: string | null): string {
  // Covers both legacy names and current API names ("Dairy Products", "Fish & Meat").
  const hay = `${category ?? ''} ${src}`.toLowerCase();
  if (hay.includes('veg')) return CATEGORY_FALLBACKS.vegetables;
  if (hay.includes('fruit')) return CATEGORY_FALLBACKS.fruits;
  if (hay.includes('fish')) return CATEGORY_FALLBACKS.fish;
  if (hay.includes('meat')) return CATEGORY_FALLBACKS.meats;
  if (hay.includes('egg')) return CATEGORY_FALLBACKS.eggs;
  if (hay.includes('milk') || hay.includes('dairy')) return CATEGORY_FALLBACKS.milk;
  return DEFAULT_FALLBACK;
}

interface ProductImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  category?: string | null;
}

/**
 * `next/image` wrapper with a category-aware fallback.
 *
 * Product photos use clean white/light supermarket framing. Catalog images are
 * expected at `/products/<id>.jpg`; generate/download them into `public/products`
 * (see `public/products/PHOTOS.txt`, with `placeholder.jpg` as a neutral starter).
 * If a photo is missing or broken, swap to the matching category SVG fallback
 * instead of leaving a blank tile.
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
  category,
}: ProductImageProps) {
  // No domain allowlist or rewriting: any product image URL renders as given.
  const trimmed = typeof src === 'string' ? src.trim() : '';
  // Remember *which* source failed so a new `src` renders again automatically.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc !== null && failedSrc === trimmed;

  const fallback = fallbackFor(trimmed, category);
  const resolved = !trimmed || failed ? fallback : trimmed;
  const isFallback = resolved === fallback || resolved === DEFAULT_FALLBACK;

  const handleError = () => {
    if (!isFallback && failedSrc !== trimmed) setFailedSrc(trimmed);
  };

  const caller = className.replace(/\bobject-(cover|contain|fill|none|scale-down)\b/g, '').trim();
  const frame = `bg-[#fbfdf8] object-contain ${isFallback ? 'p-4' : 'p-2'}`;
  const classes = `${frame} ${caller}`.trim();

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
