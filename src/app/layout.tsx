import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/shared/Navbar';
import Footer from '@/components/shared/Footer';
import GroceryAssistant from '@/components/shared/GroceryAssistant';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: 'GreenBasket — Smart Grocery Marketplace & Delivery',
  description: 'Order fresh groceries from trusted local stores with fast delivery.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body className="min-h-screen flex flex-col bg-[#f7faf4] text-[#1b2a1e] antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <GroceryAssistant />
      </body>
    </html>
  );
}
