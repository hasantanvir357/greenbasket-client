'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, ShoppingBasket } from 'lucide-react';
import { OrderRecord } from '@/lib/api';

interface OrderSuccessCardProps {
  order: OrderRecord;
  /** When provided, "View My Orders" calls it instead of navigating. */
  onViewOrders?: () => void;
}

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  virtual_card: 'Virtual Card',
  stripe: 'Stripe Card',
};

/** Confirmation shown after a checkout completes (COD or simulated card). */
export default function OrderSuccessCard({ order, onViewOrders }: OrderSuccessCardProps) {
  const paid = order.paymentStatus === 'paid';

  return (
    <div className="rounded-3xl border border-[#cfe2b8] bg-white p-6 text-center shadow-xs sm:p-10">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-olive-gradient shadow-sm">
        <CheckCircle2 className="h-9 w-9 text-white" />
      </span>

      <h2 className="mt-4 text-xl font-extrabold text-[#0f1710] sm:text-2xl">
        {paid ? 'Payment Successful' : 'Order Placed Successfully'}
      </h2>
      <p className="mt-1.5 text-sm text-[#0f1710]/75">
        {paid
          ? 'Your virtual card was charged and the order is confirmed.'
          : 'Your order is confirmed and will be delivered to the address you provided.'}
      </p>

      <div className="mx-auto mt-5 max-w-md space-y-2 rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-4 text-left text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-[#0f1710]/70">Order ID</span>
          <span className="truncate font-bold text-[#0f1710]">{order._id}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-[#0f1710]/70">Total</span>
          <span className="font-bold text-[#0f1710]">৳{order.totalAmount}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-[#0f1710]/70">Payment</span>
          <span className="font-bold text-[#0f1710]">
            {PAYMENT_LABELS[order.paymentMethod || 'cod'] || order.paymentMethod}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-[#0f1710]/70">Status</span>
          <span className="font-bold uppercase text-[#0f1710]">{order.status}</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={onViewOrders}
          className="btn-primary-green inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
        >
          View My Orders
          <ArrowRight className="h-4 w-4 text-white" />
        </button>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] bg-white px-5 py-3 text-sm font-bold text-[#0f1710] transition hover:bg-[#eef5e3]"
        >
          <ShoppingBasket className="h-4 w-4" />
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
