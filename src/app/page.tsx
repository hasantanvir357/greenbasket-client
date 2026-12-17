'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Carrot, Beef, Bike } from 'lucide-react';
import HeroSlider from '@/components/home/HeroSlider';
import OfferMarquee from '@/components/home/OfferMarquee';
import FeaturedProducts from '@/components/home/FeaturedProducts';

const CATEGORIES = [
  {
    name: 'Vegetables',
    desc: 'Crisp greens, tomatoes, potatoes & daily sabzi',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=75',
  },
  {
    name: 'Fruits',
    desc: 'Sweet seasonal picks, citrus & fresh fruit baskets',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=500&q=75',
  },
  {
    name: 'Dairy',
    desc: 'Fresh milk, butter, cheese & daily breakfast items',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=75',
  },
  {
    name: 'Spices',
    desc: 'Whole spices, turmeric, chili & pantry staples',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=500&q=75',
  },
];

const BENEFITS = [
  { icon: Carrot, title: 'Fresh Vegetables', text: 'Crisp produce picked daily from trusted sources.' },
  { icon: Beef, title: 'Quality Meats', text: 'Clean cuts and fresh meat for every meal.' },
  { icon: Bike, title: 'Fast Delivery', text: 'Bike delivery brings your basket to your door.' },
];

export default function HomePage() {
  return (
    <div className="bg-white text-[#0f1710]">
      <HeroSlider />
      <OfferMarquee />

      <section className="border-b border-[#cfe2b8] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-6 sm:px-6 md:grid-cols-3 lg:px-8">
          {BENEFITS.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.35, delay: i * 0.08 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="flex items-start gap-3 rounded-2xl border border-[#cfe2b8] bg-[#f7faef] p-4 shadow-xs"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-olive-gradient text-white shadow-sm ring-1 ring-[#87F450]/40">
                <Icon className="h-5 w-5 text-white" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0f1710]">{title}</p>
                <p className="mt-0.5 text-xs text-[#0f1710]/75">{text}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <FeaturedProducts />

      <section className="border-t border-[#cfe2b8] bg-soft-olive-gradient py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-white">
                Aisles & Categories
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0f1710] sm:text-3xl">Shop by Fresh Category</h2>
            </div>
            <Link href="/shop" className="text-sm font-bold text-[#0f1710] underline underline-offset-4 hover:opacity-75">
              See full catalog
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <motion.div key={cat.name} whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                <Link
                  href={`/shop?category=${encodeURIComponent(cat.name)}`}
                  className="group block overflow-hidden rounded-2xl border border-[#cfe2b8] bg-white text-[#0f1710] shadow-xs transition hover:shadow-md"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-[#eef5e3]">
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      fill
                      unoptimized
                      className="object-cover transition duration-300 group-hover:scale-105"
                      sizes="(max-width: 1024px) 50vw, 25vw"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#0f1710]">{cat.name}</h3>
                      <span className="rounded-full bg-primary-olive-gradient px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Browse
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#0f1710]/75">{cat.desc}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
