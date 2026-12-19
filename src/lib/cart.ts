/**
 * Local cart storage helpers.
 *
 * The cart is scoped per account so grocery items can never leak from one
 * browser user to another:
 *
 *   - logged in  -> `gb_cart_${userId}`
 *   - logged out -> `gb_cart_guest`
 *
 * `syncCartToAuthUser()` is the switching brain: it runs on login, logout and
 * account change (and on page load) and drops the previously active cart the
 * moment the account changes. Every mutation still writes the same shape and
 * emits `gb-cart-change` so the Navbar badge and any open cart views stay in
 * sync.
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

/** Pre-scoping key, migrated into the scoped key on first run. */
const LEGACY_CART_KEY = 'gb_cart';
const GUEST_CART_KEY = 'gb_cart_guest';
const OWNER_KEY = 'gb_cart_owner';
const GUEST_OWNER = 'guest';
const USER_STORAGE_KEY = 'gb_user';

/** localStorage key for a given owner id (`null`/`'guest'` -> guest cart). */
export function cartKeyForOwner(owner: string | null | undefined): string {
  return owner && owner !== GUEST_OWNER ? `gb_cart_${owner}` : GUEST_CART_KEY;
}

/** The id of whoever owns the cart right now, straight from the auth blob. */
function readStoredUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { _id?: unknown } | null;
    return parsed && typeof parsed._id === 'string' && parsed._id ? parsed._id : null;
  } catch {
    return null;
  }
}

/** Key of the cart the current auth state points at. */
function activeCartKey(): string {
  return cartKeyForOwner(readStoredUserId());
}

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(activeCartKey());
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
    localStorage.setItem(activeCartKey(), JSON.stringify(items));
  } catch {
    // Storage may be full or blocked — nothing else we can do.
  }
  window.dispatchEvent(new Event('gb-cart-change'));
}

export function clearCart(): void {
  writeCart([]);
}

/**
 * Re-scopes the cart to the account stored in localStorage.
 *
 * Called from `setAuthSession` / `clearAuthSession` (login, logout, account
 * switch) and on first paint, so the visible basket always belongs to exactly
 * one identity:
 *
 *  - owner changed -> the previous owner's cart is removed immediately and the
 *    new (empty) scope becomes active, so nothing carries over;
 *  - first run     -> the legacy `gb_cart` blob is migrated into the scope that
 *    is active right now.
 */
export function syncCartToAuthUser(): void {
  if (typeof window === 'undefined') return;

  const nextOwner = readStoredUserId() ?? GUEST_OWNER;
  let storedOwner: string | null = null;
  try {
    storedOwner = localStorage.getItem(OWNER_KEY);
  } catch {
    storedOwner = null;
  }

  try {
    if (storedOwner === null) {
      // First run with scoped carts: adopt the legacy `gb_cart` into the
      // account that is active right now, then record the owner.
      const legacy = localStorage.getItem(LEGACY_CART_KEY);
      if (legacy) {
        localStorage.setItem(cartKeyForOwner(nextOwner), legacy);
        localStorage.removeItem(LEGACY_CART_KEY);
      }
      localStorage.setItem(OWNER_KEY, nextOwner);
      window.dispatchEvent(new Event('gb-cart-change'));
      return;
    }

    if (storedOwner === nextOwner) return;

    // Login / logout / account switch: wipe the cart that was active before so
    // items never bleed across identities.
    localStorage.removeItem(cartKeyForOwner(storedOwner));
    localStorage.setItem(OWNER_KEY, nextOwner);
  } catch {
    return;
  }

  window.dispatchEvent(new Event('gb-cart-change'));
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
