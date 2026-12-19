import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

type Tone = 'dark' | 'light';
type Size = 'sm' | 'md' | 'lg';

interface BrandWordmarkProps {
  /**
   * `dark`  -> placed on a green/olive surface: white wordmark, dark accent on "Basket".
   * `light` -> placed on a white/light surface: `#0f1710` wordmark, green accent on "Basket".
   */
  tone?: Tone;
  size?: Size;
  href?: string;
  priority?: boolean;
  className?: string;
}

/* No chip/box behind the logo or the wordmark — the mark's own dark tile and
   the type carry the contrast. */
const WORDS: Record<Tone, string> = {
  dark: 'text-white drop-shadow-[0_1px_2px_rgba(15,23,16,0.35)]',
  light: 'text-[#0f1710]',
};

/** Accent half of the wordmark: transparent background, contrasting colour. */
const ACCENTS: Record<Tone, string> = {
  dark: 'text-[#14532d]',
  light: 'text-[#14532d]',
};

const SIZES: Record<Size, { wrapper: string; tile: string; icon: number; iconClass: string }> = {
  sm: { wrapper: 'text-base', tile: 'h-8 w-8', icon: 20, iconClass: 'h-5 w-5' },
  md: { wrapper: 'text-xl', tile: 'h-10 w-10', icon: 28, iconClass: 'h-7 w-7' },
  lg: { wrapper: 'text-2xl', tile: 'h-12 w-12', icon: 32, iconClass: 'h-8 w-8' },
};

/**
 * The single GreenBasket wordmark used in the Navbar, Footer and auth pages.
 * The logo mark renders as-is (no background tile) and the "Basket" half sits
 * directly on the surface with clean, contrasting typography.
 */
export default function BrandWordmark({
  tone = 'dark',
  size = 'md',
  href = '/',
  priority = false,
  className = '',
}: BrandWordmarkProps) {
  const styles = SIZES[size];

  return (
    <Link
      href={href}
      aria-label="GreenBasket home"
      className={`group inline-flex items-center gap-2.5 font-extrabold tracking-tight ${styles.wrapper} ${className}`}
    >
      <span className={`flex items-center justify-center ${styles.tile}`}>
        <Image
          src="/icon.svg"
          alt=""
          width={styles.icon}
          height={styles.icon}
          unoptimized
          priority={priority}
          className={styles.iconClass}
        />
      </span>
      <span className={`leading-none ${WORDS[tone]}`}>
        Green
        <span className={`ml-1.5 inline-block align-middle font-black ${ACCENTS[tone]}`}>Basket</span>
      </span>
    </Link>
  );
}
