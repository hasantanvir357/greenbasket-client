import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

type Tone = 'dark' | 'light';
type Size = 'sm' | 'md' | 'lg';

interface BrandWordmarkProps {
  /**
   * `dark`  -> placed on a green/olive surface: white wordmark, white logo tile.
   * `light` -> placed on a white/light surface: `#0f1710` wordmark, olive logo tile.
   */
  tone?: Tone;
  size?: Size;
  href?: string;
  priority?: boolean;
  className?: string;
}

const TILES: Record<Tone, string> = {
  dark: 'bg-white ring-2 ring-white/60 shadow-sm',
  light: 'bg-[#eef5e3] ring-2 ring-[#cfe2b8]',
};

const WORDS: Record<Tone, string> = {
  dark: 'text-white drop-shadow-[0_1px_2px_rgba(15,23,16,0.35)]',
  light: 'text-[#0f1710]',
};

const CHIPS: Record<Tone, string> = {
  dark: 'bg-white text-[#14532d] shadow-sm',
  light: 'bg-[#14532d] text-white shadow-sm',
};

const SIZES: Record<Size, { wrapper: string; tile: string; icon: number; iconClass: string; chip: string }> = {
  sm: { wrapper: 'text-base', tile: 'h-8 w-8 rounded-lg', icon: 20, iconClass: 'h-5 w-5', chip: 'px-1.5 py-0.5 rounded' },
  md: { wrapper: 'text-xl', tile: 'h-10 w-10 rounded-xl', icon: 28, iconClass: 'h-7 w-7', chip: 'px-2 py-0.5 rounded-md' },
  lg: { wrapper: 'text-2xl', tile: 'h-12 w-12 rounded-2xl', icon: 32, iconClass: 'h-8 w-8', chip: 'px-2.5 py-1 rounded-lg' },
};

/**
 * The single GreenBasket wordmark used in the Navbar, Footer and auth pages.
 * "Green" and "Basket" always sit on surfaces that give them strong contrast:
 * white on green/olive, dark `#0f1710` on light backgrounds.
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
      <span className={`flex items-center justify-center ${styles.tile} ${TILES[tone]}`}>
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
        <span className={`ml-1.5 inline-block align-middle font-black ${styles.chip} ${CHIPS[tone]}`}>
          Basket
        </span>
      </span>
    </Link>
  );
}
