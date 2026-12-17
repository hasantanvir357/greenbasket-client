'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Bike, Package } from 'lucide-react';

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
    ctaHref: '/shop?category=Meats',
    visual: 'meats',
  },
  {
    tag: 'Quick Doorstep Delivery',
    title: 'Fast Grocery Delivery Right to Your Door',
    subtitle: 'Order from nearby stores and get your basket delivered with a smooth, reliable flow.',
    ctaText: 'Get Started',
    ctaHref: '/register',
    visual: 'delivery',
  },
];

function DeliveryVisual() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#f4f9ee] via-[#dce8be] to-[#a8dc7a] p-6">
      <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full bg-[#87F450]/30 blur-2xl" />
      <div className="absolute -bottom-10 right-0 h-40 w-40 rounded-full bg-[#6CBD45]/25 blur-2xl" />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-5">
        <div className="flex items-end gap-4">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-[#b9d79a] bg-white shadow-md"
          >
            <Package className="h-14 w-14 text-[#6CBD45]" strokeWidth={1.8} />
            <span className="absolute -right-2 -top-2 rounded-full bg-[#87F450] px-2 py-1 text-[10px] font-extrabold text-[#0f1710] shadow">PACKED</span>
          </motion.div>
          <motion.div
            animate={{ x: [0, 8, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[#1b4332] shadow-lg ring-4 ring-white/60"
          >
            <Bike className="h-12 w-12 text-[#87F450]" strokeWidth={1.8} />
          </motion.div>
        </div>
        <div className="w-full rounded-2xl border border-white/70 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm">
          <div className="flex items-center justify-between text-sm font-bold text-[#0f1710]">
            <span>Doorstep Delivery</span>
            <span className="rounded-full bg-[#87F450]/25 px-2.5 py-1 text-[11px] text-[#1b4332]">On the way</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#dce8be]">
            <motion.div
              initial={{ width: '25%' }}
              animate={{ width: ['25%', '82%', '60%'] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full rounded-full bg-gradient-to-r from-[#87F450] to-[#6CBD45]"
            />
          </div>
        </div>
        <div className="flex gap-2">
          {['Pick', 'Pack', 'Deliver'].map((step, i) => (
            <span key={step} className={`rounded-full px-3 py-1 text-[11px] font-semibold ${i === 2 ? 'bg-[#1b4332] text-white' : 'bg-white/80 text-[#0f1710]'}`}>
              {step}
            </span>
          ))}
        </div>
      </div>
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
  return <DeliveryVisual />;
}

export default function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[index];

  return (
    <section className="relative overflow-hidden border-b border-[#cfe2b8] bg-primary-olive-gradient text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
          <div className="max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="space-y-5"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                  {current.tag}
                </span>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                  {current.title}
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-white/95 sm:text-lg">{current.subtitle}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={current.ctaHref} className="btn-primary-green inline-flex items-center gap-2 rounded-xl border border-white/50 px-6 py-3 text-sm">
                    {current.ctaText}
                    <ArrowRight className="h-4 w-4 text-white" />
                  </Link>
                  <Link href="/shop" className="inline-flex items-center gap-2 rounded-xl border border-white/60 bg-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/25">
                    Browse Shop
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-7 flex items-center gap-2">
              {SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 ${idx === index ? 'w-8 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/70'}`}
                />
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="relative h-80 overflow-hidden rounded-3xl border border-white/50 bg-white/90 shadow-xl sm:h-96 lg:h-[430px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.visual}
                  initial={{ opacity: 0, scale: 0.97, x: 24 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 1.02, x: -24 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="absolute inset-0"
                >
                  <SlideVisual visual={current.visual} title={current.title} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
