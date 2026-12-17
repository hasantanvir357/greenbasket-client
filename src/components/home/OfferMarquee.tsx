'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface OfferItem {
  id: string;
  badge: string;
  text: string;
  image: string;
  href: string;
}

const OFFERS: OfferItem[] = [
  {
    id: 'veg-20',
    badge: '20% OFF',
    text: 'Fresh Organic Vegetables & Leafy Greens Combo',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=160&q=75',
    href: '/shop?category=Vegetables&discounted=true',
  },
  {
    id: 'fruit-15',
    badge: '15% OFF',
    text: 'Seasonal Sweet Fruits & Morning Smoothie Pack',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=160&q=75',
    href: '/shop?category=Fruits&discounted=true',
  },
  {
    id: 'dairy-12',
    badge: '12% OFF',
    text: 'Farm Milk, Desi Ghee & Fresh Bakery Essentials',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=160&q=75',
    href: '/shop?category=Dairy&discounted=true',
  },
  {
    id: 'spices-18',
    badge: '18% OFF',
    text: 'Aromatic Whole Spices, Lentils & Kitchen Pantry',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=160&q=75',
    href: '/shop?category=Spices&discounted=true',
  },
];

export default function OfferMarquee() {
  return (
    <section aria-label="Live Grocery Discounts" className="overflow-hidden border-y border-[#cfe2b8] bg-soft-olive-gradient py-4">
      <style jsx>{`
        @keyframes gbMarqueeScroll {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
        .gb-marquee-track {
          display: flex;
          width: max-content;
          will-change: transform;
          backface-visibility: hidden;
          animation: gbMarqueeScroll 30s linear infinite;
        }
        .gb-marquee-group {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding-right: 1rem;
        }
        .gb-marquee-wrap:hover .gb-marquee-track {
          animation-play-state: paused;
        }
      `}</style>

      <div className="gb-marquee-wrap">
        <div className="gb-marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="gb-marquee-group" aria-hidden={copy === 1}>
              {OFFERS.map((offer) => (
                <Link
                  key={offer.id}
                  href={offer.href}
                  className="group flex shrink-0 items-center gap-3 rounded-2xl border border-[#cfe2b8] bg-white px-4 py-2.5 text-[#0f1710] shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#a8dc7a] hover:shadow-md"
                >
                  <Image
                    src={offer.image}
                    alt={offer.text}
                    width={44}
                    height={44}
                    unoptimized
                    className="h-11 w-11 rounded-xl border border-[#cfe2b8] object-cover"
                  />
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-primary-olive-gradient px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
                      {offer.badge}
                    </span>
                    <span className="whitespace-nowrap text-sm font-semibold text-[#0f1710]">{offer.text}</span>
                  </div>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
