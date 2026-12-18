/**
 * Local cart storage helpers (`gb_cart` in localStorage).
 * Every mutation writes the same shape and emits `gb-cart-change` so the
 * Navbar badge and any open cart views stay in sync.
 */

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  image: string;
  storeName: string;
  quantity: number;
}

const CART_KEY = 'gb_cart';

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        !!item && typeof item === 'object' && typeof (item as CartItem).productId === 'string',
    );
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Storage may be full or blocked — nothing else we can do.
  }
  window.dispatchEvent(new Event('gb-cart-change'));
}

export function clearCart(): void {
  writeCart([]);
}

/** Adds (or increments) a product. Only the stored cart changes — no shared UI state. */
export function addToCart(
  item: Pick<CartItem, 'productId' | 'name' | 'price' | 'unit' | 'image' | 'storeName'>,
  quantity = 1,
): CartItem[] {
  const cart = readCart();
  const idx = cart.findIndex((entry) => entry.productId === item.productId);
  if (idx > -1) {
    cart[idx] = { ...cart[idx], quantity: cart[idx].quantity + quantity };
  } else {
    cart.push({ ...item, quantity });
  }
  writeCart(cart);
  return cart;
}

export function cartCount(items: CartItem[] = readCart()): number {
  return items.reduce((sum, item) => sum + (item.quantity || 0), 0);
}

export function cartTotal(items: CartItem[] = readCart()): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
