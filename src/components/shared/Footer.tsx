import React from "react";
import Link from "next/link";
import Image from "next/image";
import { cacheLife } from "next/cache";
import { Mail, Phone, MapPin } from "lucide-react";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function Footer() {
  return (
    <footer className="mt-16 border-t border-[#d8e3cf] bg-[#eef4e6] text-[#1b2a1e]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {/* Brand Summary */}
        <div className="space-y-3">
          <Link
            href="/"
            className="btn-lift flex w-fit items-center gap-2 rounded-xl bg-primary-olive-gradient px-3 py-2 text-xl font-bold text-white shadow-sm"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <Image src="/icon.svg" alt="GreenBasket logo" width={24} height={24} unoptimized className="h-6 w-6" />
            </span>
            <span>
              Green<span className="text-[#dce8be]">Basket</span>
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-[#526355]">
            Fresh grocery items, trusted local stores, and fast doorstep
            delivery crafted with an olive and green freshness experience.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#235731]">
            Explore
          </h3>
          <ul className="space-y-2 text-sm text-[#526355]">
            <li>
              <Link href="/" className="hover:text-[#235731]">
                Home
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-[#235731]">
                Shop All Groceries
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#235731]">
                Login
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-[#235731]">
                Create Account
              </Link>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#235731]">
            Popular Aisles
          </h3>
          <ul className="space-y-2 text-sm text-[#526355]">
            <li>
              <Link href="/shop?category=Vegetables" className="hover:text-[#235731]">
                Fresh Vegetables
              </Link>
            </li>
            <li>
              <Link href="/shop?category=Meats" className="hover:text-[#235731]">
                Meats & Poultry
              </Link>
            </li>
            <li>
              <Link href="/shop?category=Fish" className="hover:text-[#235731]">
                Fresh Fish
              </Link>
            </li>
            <li>
              <Link href="/shop?category=Eggs" className="hover:text-[#235731]">
                Farm Eggs
              </Link>
            </li>
            <li>
              <Link href="/shop?category=Milk" className="hover:text-[#235731]">
                Milk & Dairy
              </Link>
            </li>
            <li>
              <Link href="/shop?category=Seasonal%20Fruits" className="hover:text-[#235731]">
                Seasonal Fruits
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact & X Social */}
        <div className="space-y-3 text-sm text-[#526355]">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#235731]">
            Contact & Updates
          </h3>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#2e6f40]" />
            Dhaka, Bangladesh
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-[#2e6f40]" />
            +880 1700-000000
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#2e6f40]" />
            support@greenbasket.local
          </p>
          <div className="pt-1">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Follow on X"
              className="btn-lift inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8d8bc] bg-white text-[#1b2a1e] hover:bg-[#235731] hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-current"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#d8e3cf] bg-[#e4eed8] py-4 text-center text-xs text-[#526355]">
        © {await getCurrentYear()} GreenBasket Smart Grocery Marketplace &
        Delivery System. All rights reserved.
      </div>
    </footer>
  );
}