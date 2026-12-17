/* eslint-disable @next/next/no-img-element */
import React from 'react';
import Link from 'next/link';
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

export default function HomePage() {
  return (
    <div className="bg-white text-[#0f1710]">
      {/* Hero Banner Slider */}
      <HeroSlider />

      {/* Middle Dynamic Offer & Discount Marquee with Images */}
      <OfferMarquee />

      {/* Featured Products from Backend API */}
      <FeaturedProducts />

      {/* Shop by Category Section */}
      <section className="border-t border-[#cfe2b8] bg-soft-olive-gradient py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-on-green">
                Aisles & Categories
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0f1710] sm:text-3xl">Shop by Fresh Category</h2>
            </div>
            <Link
              href="/shop"
              className="text-sm font-bold text-[#0f1710] underline underline-offset-4 hover:opacity-75"
            >
              See full catalog
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group overflow-hidden rounded-2xl border border-[#cfe2b8] bg-white text-[#0f1710] shadow-xs transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="h-40 w-full overflow-hidden bg-[#eef5e3]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0f1710]">{cat.name}</h3>
                    <span className="rounded-full bg-primary-olive-gradient px-2.5 py-0.5 text-[11px] font-bold text-on-green">
                      Browse
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#0f1710]/75">{cat.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
