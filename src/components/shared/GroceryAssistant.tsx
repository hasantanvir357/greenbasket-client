'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, X, Bot, ShoppingCart, Check, Loader2 } from 'lucide-react';
import ProductImage from '@/components/shared/ProductImage';
import { apiPost, getStoredUser, type AuthUser } from '@/lib/api';
import { addToCart } from '@/lib/cart';
import { fetchProductsPage } from '@/lib/products';

type ChatRole = 'user' | 'assistant';

interface ChatMessage {
  role: ChatRole;
  content: string;
  suggestedProducts?: SuggestedProduct[];
}

interface SuggestedProduct {
  _id?: string;
  id?: string;
  name?: string;
  price?: number;
  discountPrice?: number | null;
  image?: string;
  unit?: string;
  storeName?: string;
  stock?: number;
}

interface AssistantResponse {
  reply?: string;
  suggestedProducts?: SuggestedProduct[];
}

const CHIPS = ['আজকের সবজি', '৳৫০০ বাজেটে বাজার', 'মাছ ও ডিম'] as const;
const MAX_HISTORY_MESSAGES = 8;
const DEMO_SUPPORT = { email: 'support@greenbasket-bd.example', phone: '+880-1700-000199' };

const FALLBACK_TERMS: Array<[RegExp, string]> = [
  [/হাঁস|হাস|hasher|duck/i, 'duck'],
  [/beaf|beef|বিফ|গরুর মাংস/i, 'beef'],
  [/মাছ|mach|fish/i, 'fish'],
];
const ENGLISH_MODE_PATTERN = /english mode|in english|reply in english/i;
const BANGLA_TEXT_PATTERN = /[\u0980-\u09FF]/;

function productId(p: SuggestedProduct): string {
  return (p._id || p.id || '').trim();
}

function displayPrice(p: SuggestedProduct): number {
  const base = Number(p.price) || 0;
  const discount = p.discountPrice != null ? Number(p.discountPrice) : 0;
  return discount > 0 ? discount : base;
}

function unitLabel(unit?: string): string {
  return unit?.toLowerCase() === 'piece' ? 'টি' : unit || '';
}

/** Offline answer when /api/assistant is unreachable. */
async function localFallback(message: string, englishMode = false): Promise<AssistantResponse> {
  const text = message.toLowerCase();
  if (/complaint|অভিযোগ|সমস্যা|problem|support|contact|যোগাযোগ|হেল্পলাইন/.test(text)) {
    return {
      reply: englishMode
        ? `Offline help: ${DEMO_SUPPORT.email} • ${DEMO_SUPPORT.phone}.`
        : `অফলাইন সাহায্য: ${DEMO_SUPPORT.email} • ${DEMO_SUPPORT.phone}।`,
    };
  }

  const term = FALLBACK_TERMS.find(([pattern]) => pattern.test(text))?.[1] || text.trim();
  try {
    const { products } = await fetchProductsPage({ search: term, limit: 4 });
    if (products.length > 0) {
      return {
        reply: englishMode
          ? `Server unavailable — showing offline matches for "${term}".`
          : `সার্ভারে সংযোগ নেই, তাই অফলাইন তালিকা থেকে "${term}" দেখাচ্ছি।`,
        suggestedProducts: products.map((p) => ({
          _id: p._id,
          id: p.id,
          name: p.name,
          price: p.price,
          discountPrice: p.discountPrice,
          image: p.image,
          unit: unitLabel(p.unit),
          storeName: p.storeName,
          stock: p.stock,
        })),
      };
    }
  } catch {
    // Fall through to the plain offline reply.
  }
  return {
    reply: englishMode
      ? `Server unavailable; no offline products found for "${term}". ${DEMO_SUPPORT.email} • ${DEMO_SUPPORT.phone}`
      : `সার্ভারে সংযোগ নেই; "${term}" জন্য অফলাইন পণ্য পাইনি। ${DEMO_SUPPORT.email} • ${DEMO_SUPPORT.phone}`,
  };
}

export default function GroceryAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [englishMode, setEnglishMode] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'হাই! আমি GreenBasket সহকারী। আজ কী রান্না করবেন বা কী কিনতে চান বলুন।',
    },
  ]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener('gb-auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gb-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);

  const canAddToCart = !user || user.role === 'customer';

  const markAdded = (id: string) => {
    setAddedIds((prev) => new Set(prev).add(id));
    if (timersRef.current[id]) clearTimeout(timersRef.current[id]);
    timersRef.current[id] = setTimeout(() => {
      delete timersRef.current[id];
      setAddedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 1500);
  };

  const handleAddToCart = (product: SuggestedProduct) => {
    const id = productId(product);
    if (!id || !product.name) return;
    addToCart(
      {
        productId: id,
        name: product.name,
        price: displayPrice(product),
        unit: unitLabel(product.unit) || 'pc',
        image: product.image || '',
        storeName: product.storeName || 'GreenBasket',
      },
      1,
    );
    markAdded(id);
  };

  const sendMessage = async (raw: string) => {
    const message = raw.trim();
    if (!message || loading) return;

    const wantsEnglish = ENGLISH_MODE_PATTERN.test(message);
    const useEnglish = englishMode || wantsEnglish;

    setInput('');

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: message }];
    setMessages(nextMessages);
    setLoading(true);

    if (wantsEnglish) {
      setEnglishMode(true);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'English mode is on. I will reply in English from now on.' },
      ]);
      setLoading(false);
      return;
    }

    // Only the last 8 prior messages are sent (never the raw 10-message error case).
    const history = messages
      .map((m) => ({ role: m.role, content: m.content }))
      .slice(-MAX_HISTORY_MESSAGES);

    try {
      const apiMessage = useEnglish ? `${message} Reply in English.` : message;
      const data = await apiPost<AssistantResponse>('/api/assistant', { message: apiMessage, history });
      let reply = typeof data?.reply === 'string' && data.reply.trim()
        ? data.reply.trim()
        : useEnglish
          ? 'Sorry, I cannot answer right now. Please try again shortly.'
          : 'দুঃখিত, এখন উত্তর দিতে পারছি না। একটু পরে আবার চেষ্টা করুন।';
      const suggested = Array.isArray(data?.suggestedProducts) ? data.suggestedProducts : [];

      // If the backend still answers in Bangla while English mode is on,
      // keep the conversation language consistent on the client.
      if (useEnglish && BANGLA_TEXT_PATTERN.test(reply)) {
        reply = suggested.length > 0
          ? 'Here are the matching products from the GreenBasket catalogue.'
          : 'I can help with product search and order support. Please tell me what you need.';
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: reply, suggestedProducts: suggested }]);
    } catch {
      // No raw server error text; answer from the built-in offline catalogue.
      const fallback = await localFallback(message, useEnglish);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: fallback.reply || (useEnglish
            ? 'Sorry, the server is unavailable right now.'
            : 'দুঃখিত, সার্ভারের সাথে সংযোগ করা যাচ্ছে না।'),
          suggestedProducts: fallback.suggestedProducts,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] sm:bottom-6 sm:right-6">
      {open && (
        <div
          className="mb-3 flex h-[min(70vh,560px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-[#cfe0bc] bg-[#fbfdf8] shadow-2xl"
          role="dialog"
          aria-label="Grocery Assistant"
        >
          <div className="flex items-center justify-between gap-3 bg-primary-olive-gradient px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">GreenBasket Assistant</p>
                <p className="text-[11px] text-white/85">সবজি ও বাজারের সাহায্য</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-white/90 transition hover:bg-white/15 hover:text-white"
              aria-label="Close assistant"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] ${m.role === 'user' ? '' : ''}`}>
                  <div
                    className={`rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'rounded-br-md bg-[#5f7a2f] text-white'
                        : 'rounded-bl-md border border-[#dbe8ca] bg-white text-[#1f2d1f]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>

                  {m.role === 'assistant' && m.suggestedProducts && m.suggestedProducts.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {m.suggestedProducts.slice(0, 4).map((p, idx) => {
                        const id = productId(p);
                        const href = id ? `/products/${id}` : '/shop';
                        const price = displayPrice(p);
                        const unit = unitLabel(p.unit);
                        const added = id ? addedIds.has(id) : false;
                        return (
                          <div
                            key={id || `${p.name || 'product'}-${idx}`}
                            className="flex items-center gap-2 rounded-xl border border-[#dbe8ca] bg-[#f7faf2] p-2"
                          >
                            <Link href={href} className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-[#eef4e6]">
                              <ProductImage src={p.image} alt={p.name || 'Product'} fill className="object-cover" sizes="48px" />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <Link href={href} className="block truncate text-xs font-semibold text-[#1f2d1f] hover:text-[#5f7a2f]">
                                {p.name || 'Product'}
                              </Link>
                              <p className="text-xs font-bold text-[#5f7a2f]">
                                ৳{price}
                                {unit ? <span className="ml-1 font-medium text-[#6b7a67]">/ {unit}</span> : null}
                              </p>
                            </div>
                            {canAddToCart && id ? (
                              <button
                                type="button"
                                onClick={() => handleAddToCart(p)}
                                className={`inline-flex flex-shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                                  added
                                    ? 'bg-[#e8f2d8] text-[#4f6a24]'
                                    : 'bg-[#5f7a2f] text-white hover:bg-[#4f6a24]'
                                }`}
                                aria-label={`Add ${p.name || 'product'} to cart`}
                              >
                                {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
                                {added ? 'Added' : 'Add'}
                              </button>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#dbe8ca] bg-white px-3 py-2 text-sm text-[#5a6a56]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6f8f3a]" />
                  ভাবছি...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-[#dbe8ca] bg-[#f6f9f1] px-3 py-2.5">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  disabled={loading}
                  className="rounded-full border border-[#cfe0bc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4f6630] transition hover:bg-[#eef5e3] disabled:opacity-60"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="আপনার বার্তা লিখুন..."
                className="min-w-0 flex-1 rounded-xl border border-[#cfe0bc] bg-white px-3 py-2 text-sm text-[#1f2d1f] outline-none transition focus:border-[#8aaa52] focus:ring-2 focus:ring-[#dceac8]"
                disabled={loading}
                aria-label="Message"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#5f7a2f] text-white transition hover:bg-[#4f6a24] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-olive-gradient text-white shadow-lg transition hover:brightness-105"
        aria-label={open ? 'Close grocery assistant' : 'Open grocery assistant'}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
