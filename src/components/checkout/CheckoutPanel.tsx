'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Banknote,
  CreditCard,
  Lock,
  MapPin,
  ShoppingCart,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { OrderRecord, PaymentMethod, STRIPE_ENABLED, createStripeCheckoutSession, placeOrder } from '@/lib/api';
import { CartItem, cartTotal, clearCart } from '@/lib/cart';
import ProductImage from '@/components/shared/ProductImage';

interface CheckoutPanelProps {
  items: CartItem[];
  /** Render the basket lines inside the panel (the dashboard shows them separately). */
  showItems?: boolean;
  onOrderPlaced?: (order: OrderRecord) => void;
  className?: string;
}

type CardForm = { number: string; holder: string; expiry: string; cvv: string };

const EMPTY_CARD: CardForm = { number: '', holder: '', expiry: '', cvv: '' };

/**
 * Cash on Delivery and the simulated Virtual Card are always available; the
 * real `stripe` option only appears when the app was built with a Stripe
 * publishable key (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`).
 */
const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  description: string;
  icon: typeof Banknote;
}> = [
  {
    id: 'cod',
    title: 'Cash on Delivery',
    description: 'Pay in cash when your order reaches your door.',
    icon: Banknote,
  },
  {
    id: 'virtual_card',
    title: 'Virtual Card',
    description: 'Simulated card payment — drop-in ready for real Stripe.',
    icon: CreditCard,
  },
  ...(STRIPE_ENABLED
    ? [
        {
          id: 'stripe' as PaymentMethod,
          title: 'Stripe',
          description: 'Pay securely with your card through Stripe Checkout.',
          icon: Wallet,
        },
      ]
    : []),
];

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPanel({ items, showItems = true, onOrderPlaced, className = '' }: CheckoutPanelProps) {
  const [address, setAddress] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cod');
  const [cardOpen, setCardOpen] = useState(false);
  const [card, setCard] = useState<CardForm>(EMPTY_CARD);
  const [cardError, setCardError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const total = useMemo(() => cartTotal(items), [items]);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const submitOrder = async (paymentMethod: PaymentMethod) => {
    if (items.length === 0) return;
    if (!address.trim()) {
      setError('Please enter a delivery address before placing your order.');
      setCardOpen(false);
      return;
    }

    setPlacing(true);
    setError('');
    try {
      const order = await placeOrder({
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        totalAmount: total,
        deliveryAddress: address.trim(),
        paymentMethod,
        // The simulated card creates a paid dummy order (no real stock movement)
        // until real Stripe payment intents replace it.
        isDummy: paymentMethod === 'virtual_card',
      });

      // COD and virtual-card orders are final here: clear the active user's
      // cart immediately so the badge and every cart view drop to zero.
      clearCart();
      setCardOpen(false);
      setCard(EMPTY_CARD);
      setAddress('');
      onOrderPlaced?.(order);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not place your order.';
      setError(message);
      if (paymentMethod === 'virtual_card') {
        setCardError(message);
      }
      setCardOpen(false);
    } finally {
      setPlacing(false);
      setProcessing(false);
    }
  };

  /**
   * Real Stripe: ask the API for a Checkout Session, then hand the browser
   * over to Stripe's hosted page. The cart stays intact until the shopper
   * returns to `/checkout?payment=success...` and the session is verified.
   */
  const startStripeCheckout = async () => {
    setPlacing(true);
    setError('');
    try {
      const checkoutUrl = await createStripeCheckoutSession({
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        totalAmount: total,
        deliveryAddress: address.trim(),
      });
      window.location.assign(checkoutUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Stripe checkout.');
      setPlacing(false);
    }
  };

  const handlePrimaryAction = () => {
    if (items.length === 0 || placing || processing) return;
    setError('');
    if (!address.trim()) {
      setError('Please enter a delivery address before placing your order.');
      return;
    }
    if (method === 'cod') {
      void submitOrder('cod');
      return;
    }
    if (method === 'stripe') {
      void startStripeCheckout();
      return;
    }
    setCardError('');
    setCardOpen(true);
  };

  const handleCardPayment = (event: React.FormEvent) => {
    event.preventDefault();
    if (processing || placing) return;

    const digits = card.number.replace(/\D/g, '');
    if (digits.length < 13) {
      setCardError('Enter a valid card number (13-16 digits).');
      return;
    }
    if (!card.holder.trim()) {
      setCardError('Enter the cardholder name.');
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) {
      setCardError('Expiry must be in MM/YY format.');
      return;
    }
    if (!/^\d{3,4}$/.test(card.cvv)) {
      setCardError('CVV must be 3 or 4 digits.');
      return;
    }

    setCardError('');
    setProcessing(true);
    // Simulated authorization delay — replace with a Stripe PaymentIntent later.
    window.setTimeout(() => {
      void submitOrder('virtual_card');
    }, 1100);
  };

  const fillDemoCard = () => {
    setCard({ number: '4242 4242 4242 4242', holder: 'Green Basket Demo', expiry: '12/34', cvv: '123' });
    setCardError('');
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="rounded-2xl border border-[#cfe2b8] bg-soft-olive-gradient p-5 text-[#0f1710] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <ShoppingCart className="h-5 w-5 text-[#2e6f40]" />
            Checkout
          </h2>
          <span className="rounded-full bg-primary-olive-gradient px-3 py-1 text-xs font-bold text-white">
            {itemCount} item{itemCount === 1 ? '' : 's'}
          </span>
        </div>

        {showItems && items.length > 0 && (
          <ul className="mt-4 space-y-3 border-b border-[#cfe2b8] pb-4">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center gap-3">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#cfe2b8] bg-white">
                  <ProductImage src={item.image} alt={item.name} fill className="object-cover" sizes="44px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{item.name}</span>
                  <span className="block text-xs text-[#0f1710]/70">
                    ৳{item.price} × {item.quantity} {item.unit ? `/ ${item.unit}` : ''}
                  </span>
                </span>
                <span className="text-sm font-extrabold">৳{item.price * item.quantity}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 space-y-2 border-b border-[#cfe2b8] pb-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#0f1710]/75">Items Subtotal</span>
            <span className="font-bold">৳{total}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#0f1710]/75">Delivery</span>
            <span className="font-bold text-[#0f1710]">Free</span>
          </div>
        </div>

        <div className="mt-3 flex justify-between text-base font-extrabold text-[#0f1710]">
          <span>Total</span>
          <span>৳{total}</span>
        </div>

        {/* Delivery address */}
        <div className="mt-5">
          <label htmlFor="gb-checkout-address" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-[#0f1710]">
            <MapPin className="h-3.5 w-3.5" />
            Delivery Address
          </label>
          <textarea
            id="gb-checkout-address"
            required
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House, road, area (e.g. Lalbagh, Dhaka)"
            className="w-full rounded-xl border border-[#cfe2b8] bg-white p-3 text-sm text-[#0f1710] placeholder:text-[#0f1710]/45 focus:border-[#6cbd45] focus:outline-none"
          />
        </div>

        {/* Payment methods — COD + Virtual Card always, Stripe when configured */}
        <fieldset className="mt-5">
          <legend className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-[#0f1710]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Payment Method
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PAYMENT_OPTIONS.map((option) => {
              const active = method === option.id;
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMethod(option.id)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-[#6cbd45] bg-white shadow-sm ring-2 ring-[#6cbd45]/40'
                      : 'border-[#cfe2b8] bg-white hover:border-[#a8dc7a]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      active ? 'bg-primary-olive-gradient' : 'bg-[#eef5e3]'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-[#235731]'}`} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-extrabold text-[#0f1710]">
                      {option.title}
                      {active && <CheckCircle2 className="h-3.5 w-3.5 text-[#2e6f40]" />}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-[#0f1710]/70">{option.description}</span>
                    <span className="mt-1 block text-[10px] font-black uppercase tracking-wider text-[#0f1710]/50">
                      {option.id}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {!STRIPE_ENABLED && (
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-[#cfe2b8] bg-white px-3 py-2.5 text-[11px] font-semibold leading-snug text-[#0f1710]/70">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Stripe payments are unavailable: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set for this build.
            </p>
          )}
        </fieldset>

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <motion.button
          type="button"
          onClick={handlePrimaryAction}
          disabled={items.length === 0 || placing || processing}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          className="btn-primary-green mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#cfe2b8] py-3.5 text-sm disabled:opacity-60"
        >
          {placing || processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              {processing
                ? 'Authorizing card...'
                : method === 'stripe'
                  ? 'Redirecting to Stripe...'
                  : 'Placing Order...'}
            </>
          ) : method === 'cod' ? (
            <>Place Order — ৳{total} (Cash on Delivery)</>
          ) : method === 'stripe' ? (
            <>
              <Wallet className="h-4 w-4 text-white" />
              Pay ৳{total} with Stripe
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4 text-white" />
              Pay ৳{total} with Virtual Card
            </>
          )}
        </motion.button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#0f1710]/65">
          <Lock className="h-3 w-3" />
          {STRIPE_ENABLED
            ? 'Stripe Checkout redirects to Stripe — no card details are stored by GreenBasket.'
            : 'Dummy Stripe-ready checkout — no real card is charged.'}
        </p>
      </div>

      {/* Simulated virtual card form */}
      <AnimatePresence>
        {cardOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f1710]/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Virtual card payment"
            onClick={(e) => {
              if (e.target === e.currentTarget && !processing) setCardOpen(false);
            }}
          >
            <motion.form
              onSubmit={handleCardPayment}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-[#cfe2b8] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between bg-primary-olive-gradient px-5 py-4 text-white">
                <span className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
                  <CreditCard className="h-4 w-4 text-white" />
                  Virtual Card
                </span>
                <button
                  type="button"
                  aria-label="Close payment form"
                  onClick={() => !processing && setCardOpen(false)}
                  className="rounded-lg p-1 text-white hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Card preview */}
              <div className="mx-5 mt-5 rounded-2xl bg-[linear-gradient(135deg,#14532d_0%,#1b4332_55%,#2e6f40_100%)] p-4 text-white shadow-md">
                <div className="flex items-center justify-between">
                  <Sparkles className="h-4 w-4 text-[#a8dc7a]" />
                  <span className="text-[11px] font-black uppercase tracking-widest">GreenBasket Pay</span>
                </div>
                <p className="mt-4 font-mono text-lg tracking-widest">
                  {(card.number || '•••• •••• •••• ••••').padEnd(19, '•').slice(0, 19)}
                </p>
                <div className="mt-3 flex items-end justify-between text-[11px] uppercase">
                  <span className="truncate">{card.holder || 'Cardholder name'}</span>
                  <span>{card.expiry || 'MM/YY'}</span>
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div>
                  <label htmlFor="gb-card-number" className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">
                    Card Number
                  </label>
                  <input
                    id="gb-card-number"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    value={card.number}
                    onChange={(e) => setCard((prev) => ({ ...prev, number: formatCardNumber(e.target.value) }))}
                    placeholder="4242 4242 4242 4242"
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0f1710] placeholder:text-[#0f1710]/40 focus:border-[#6cbd45] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gb-card-holder" className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">
                    Cardholder Name
                  </label>
                  <input
                    id="gb-card-holder"
                    autoComplete="cc-name"
                    value={card.holder}
                    onChange={(e) => setCard((prev) => ({ ...prev, holder: e.target.value }))}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 text-sm text-[#0f1710] placeholder:text-[#0f1710]/40 focus:border-[#6cbd45] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="gb-card-expiry" className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">
                      Expiry
                    </label>
                    <input
                      id="gb-card-expiry"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={card.expiry}
                      onChange={(e) => setCard((prev) => ({ ...prev, expiry: formatExpiry(e.target.value) }))}
                      placeholder="MM/YY"
                      className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0f1710] placeholder:text-[#0f1710]/40 focus:border-[#6cbd45] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="gb-card-cvv" className="mb-1 block text-xs font-bold uppercase text-[#0f1710]">
                      CVV
                    </label>
                    <input
                      id="gb-card-cvv"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      value={card.cvv}
                      onChange={(e) => setCard((prev) => ({ ...prev, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                      placeholder="123"
                      className="w-full rounded-xl border border-[#cfe2b8] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0f1710] placeholder:text-[#0f1710]/40 focus:border-[#6cbd45] focus:outline-none"
                    />
                  </div>
                </div>

                {cardError && (
                  <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {cardError}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={fillDemoCard}
                    disabled={processing}
                    className="rounded-xl border border-[#cfe2b8] bg-white px-4 py-3 text-xs font-bold text-[#0f1710] transition hover:bg-[#eef5e3] disabled:opacity-50"
                  >
                    Use demo card
                  </button>
                  <button
                    type="submit"
                    disabled={processing || placing}
                    className="btn-primary-green flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
                  >
                    {processing || placing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                        Authorizing...
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 text-white" />
                        Pay ৳{total}
                      </>
                    )}
                  </button>
                </div>

                <p className="text-center text-[11px] text-[#0f1710]/60">
                  Simulated payment. Swap this form for Stripe Elements when you go live.
                </p>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
