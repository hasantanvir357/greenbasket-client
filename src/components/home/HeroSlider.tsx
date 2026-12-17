'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';

const SLIDES = [
  {
    tag: 'Fresh Daily Harvest',
    title: 'Farm-Fresh Vegetables & Crisp Greens Delivered Fast',
    subtitle:
      'Handpicked local produce sourced directly from trusted growers and neighborhood stores with vibrant freshness.',
    ctaText: 'Shop Fresh Produce',
    ctaHref: '/shop?category=Vegetables',
  },
  {
    tag: 'Smart Pantry & Deals',
    title: 'Daily Essentials, Fruits & Spices in One Basket',
    subtitle: 'Compare store items, spot instant discounts, and build your weekly grocery order smoothly.',
    ctaText: 'Explore All Items',
    ctaHref: '/shop',
  },
  {
    tag: 'Quick Doorstep Delivery',
    title: 'Reliable Grocery Ordering with Role-Ready Dashboards',
    subtitle: 'Seamless ordering for shoppers and dedicated management tools for store managers and admins.',
    ctaText: 'Get Started',
    ctaHref: '/register',
  },
];

export default function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => {
    setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const nextSlide = () => {
    setIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const current = SLIDES[index];

  return (
    <section className="relative overflow-hidden border-b border-[#cfe2b8] bg-primary-olive-gradient text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative min-h-65 flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.35 }}
              className="max-w-2xl space-y-5"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-on-green">
                <Sparkles className="h-3.5 w-3.5 text-white" />
                {current.tag}
              </span>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-on-green sm:text-5xl">
                {current.title}
              </h1>

              <p className="text-base leading-relaxed text-on-green sm:text-lg">{current.subtitle}</p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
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

          {/* Slider Controls */}
          <div className="mt-8 flex items-center gap-3 sm:mt-0 sm:ml-auto sm:flex-col">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous slide"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white transition hover:bg-white/25"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white transition hover:bg-white/25"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Dots */}
        <div className="mt-8 flex items-center gap-2">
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
    </section>
  );
}
