'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';

type Slide = {
  tag: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  visual: 'vegetables' | 'meats' | 'delivery';
};

const SLIDES: Slide[] = [
  {
    tag: 'Fresh Daily Harvest',
    title: 'Farm-Fresh Vegetables & Crisp Greens Delivered Fast',
    subtitle: 'Handpicked local produce from trusted growers, packed fresh for your kitchen.',
    ctaText: 'Shop Fresh Produce',
    ctaHref: '/shop?category=Vegetables',
    visual: 'vegetables',
  },
  {
    tag: 'Premium Meat Selection',
    title: 'Quality Meats, Clean Cuts & Ready for Your Table',
    subtitle: 'Fresh chicken, beef, and more sourced with care for everyday meals and family feasts.',
    ctaText: 'Shop Meats',
    ctaHref: '/shop?category=Meat',
    visual: 'meats',
  },
  {
    tag: 'Quick Doorstep Delivery',
    title: 'Fast Grocery Delivery Right to Your Door',
    subtitle: 'Order from nearby stores and track your basket with a smooth, reliable delivery flow.',
    ctaText: 'Get Started',
    ctaHref: '/register',
    visual: 'delivery',
  },
];

function DeliveryIllustration() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#f4f8ec] to-[#dce8be] p-6 sm:p-8">
      <svg viewBox="0 0 420 280" className="h-full w-full max-h-[320px]" role="img" aria-label="Delivery rider carrying a grocery parcel">
        <defs>
          <linearGradient id="road" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#dce8be" />
            <stop offset="100%" stopColor="#a8dc7a" />
          </linearGradient>
        </defs>
        <ellipse cx="210" cy="238" rx="170" ry="18" fill="#a8dc7a" opacity="0.45" />
        <rect x="40" y="228" width="340" height="10" rx="5" fill="url(#road)" />
        <g stroke="#0f1710" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="130" cy="198" r="34" fill="#ffffff" />
          <circle cx="130" cy="198" r="6" fill="#6CBD45" />
          <circle cx="300" cy="198" r="34" fill="#ffffff" />
          <circle cx="300" cy="198" r="6" fill="#6CBD45" />
          <path d="M164 198h72l18-44h-58l-10 18h-36z" fill="#87F450" />
          <path d="M236 154l18 44M196 172l-20 26M176 198h-12" />
          <path d="M254 154h18l10 12" />
          <path d="M130 164l22-26h30" />
          <path d="M152 138l18 34" />
        </g>
        <g stroke="#0f1710" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="196" cy="92" r="16" fill="#ffe7c2" />
          <path d="M196 108l-10 44 28 18 26-18-8-34" fill="#6CBD45" />
          <path d="M186 152l-18 30M214 170l30 18M204 126l24 10" fill="none" />
          <path d="M182 90c2-10 10-16 20-14 10 2 14 10 12 18" fill="#0f1710" />
        </g>
        <g>
          <rect x="232" y="86" width="54" height="44" rx="6" fill="#87F450" stroke="#0f1710" strokeWidth="2.5" />
          <path d="M232 100h54M259 86v44" stroke="#0f1710" strokeWidth="2" />
          <path d="M250 86c0-8 18-8 18 0" fill="none" stroke="#0f1710" strokeWidth="2.5" />
        </g>
        <g fill="#6CBD45" opacity="0.9">
          <path d="M78 118c10-18 28-18 38 0-10 18-28 18-38 0z" />
          <path d="M334 78c8-14 22-14 30 0-8 14-22 14-30 0z" />
        </g>
        <g stroke="#6CBD45" strokeWidth="2.5" strokeLinecap="round">
          <path d="M70 160h22M62 172h18M330 150h24" />
        </g>
        <text x="292" y="64" fontSize="13" fontWeight="700" fill="#0f1710" fontFamily="Arial, sans-serif">Fast Delivery</text>
        <path d="M320 70l-18 14" stroke="#0f1710" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function SlideVisual({ visual, title }: { visual: Slide['visual']; title: string }) {
  if (visual === 'vegetables') {
    return (
      <Image
        src="https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80"
        alt={title}
        fill
        unoptimized
        priority
        className="object-cover"
        sizes="(max-width: 1024px) 100vw, 50vw"
      />
    );
  }
  if (visual === 'meats') {
    return (
      <Image
        src="https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1200&q=80"
        alt={title}
        fill
        unoptimized
        className="object-cover"
        sizes="(max-width: 1024px) 100vw, 50vw"
      />
    );
  }
  return <DeliveryIllustration />;
}

export default function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % SLIDES.length);
  const current = SLIDES[index];

  return (
    <section className="relative overflow-hidden border-b border-[#cfe2b8] bg-primary-olive-gradient text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
          <div className="max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.35 }}
                className="space-y-5"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-on-green">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                  {current.tag}
                </span>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-on-green sm:text-5xl">
                  {current.title}
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-on-green sm:text-lg">{current.subtitle}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={current.ctaHref}
                    className="btn-primary-green inline-flex items-center gap-2 rounded-xl border border-white/60 px-6 py-3 text-sm"
                  >
                    {current.ctaText}
                    <ArrowRight className="h-4 w-4 text-white" />
                  </Link>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/60 bg-white/15 px-5 py-3 text-sm font-semibold text-on-green transition hover:bg-white/25"
                  >
                    Browse Shop
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div className="flex flex-row items-center gap-2">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-white/10 text-white transition hover:bg-white/25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-white/10 text-white transition hover:bg-white/25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                {SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2.5 rounded-full transition-all ${idx === index ? 'w-8 bg-white' : 'w-2.5 bg-white/45'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="relative h-[280px] overflow-hidden rounded-3xl border border-white/50 bg-white/90 shadow-lg sm:h-[360px] lg:h-[420px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.visual}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.01 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0"
                >
                  <SlideVisual visual={current.visual} title={current.title} />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f1710]/25 to-transparent p-4">
                <span className="inline-flex rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#0f1710]">
                  {current.visual === 'delivery' ? 'Doorstep delivery' : 'Fresh & quality picked'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
