import { apiRequest } from './api';

export interface ProductItem {
  _id: string;
  /** The API normalizes products with `id`; we mirror it so either works. */
  id?: string;
  name: string;
  description: string;
  category: string;
  storeName: string;
  unit: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  image: string;
  isFeatured?: boolean;
  approvalStatus?: string;
}

/** Raw product as it arrives from the API (`id`) or the seed file (`_id`). */
export type RawProduct = Partial<ProductItem> & { id?: string; _id?: string };

/**
 * The server returns `id`, the seed JSON returns `_id`. Normalizing here means
 * every card gets a real, unique key — previously `item._id` was `undefined`
 * for API products, which made every "Added" badge toggle at once.
 */
export function normalizeProduct(raw: RawProduct): ProductItem {
  const id = raw._id || raw.id || '';
  return {
    _id: id,
    id,
    name: raw.name || 'Untitled product',
    description: raw.description || '',
    category: raw.category || 'Other',
    storeName: raw.storeName || 'GreenBasket Store',
    unit: raw.unit || 'pc',
    price: Number(raw.price) || 0,
    discountPrice: raw.discountPrice ?? null,
    stock: Number(raw.stock) || 0,
    image: raw.image || '',
    isFeatured: Boolean(raw.isFeatured),
    approvalStatus: raw.approvalStatus,
  };
}

export interface ShopCategory {
  name: string;
  desc: string;
  image: string;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  { name: 'Vegetables', desc: 'Crisp greens, tomatoes, potatoes & daily sabzi', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=75' },
  { name: 'Meats', desc: 'Fresh chicken, beef & clean cuts for every meal', image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=500&q=75' },
  { name: 'Fish', desc: 'Fresh river & sea fish, cleaned and ready to cook', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=500&q=75' },
  { name: 'Eggs', desc: 'Farm eggs & daily breakfast essentials', image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=500&q=75' },
  { name: 'Milk', desc: 'Fresh milk, yogurt & dairy goodness', image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=75' },
  { name: 'Seasonal Fruits', desc: 'Sweet seasonal picks, citrus & fresh fruit baskets', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=500&q=75' },
];

export interface ProductsPage {
  products: ProductItem[];
  totalPages: number;
  total: number;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  inStock?: boolean;
  discounted?: boolean;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

const CATEGORY_ALIASES: Record<string, string[]> = {
  'Seasonal Fruits': ['Seasonal Fruits', 'Fruits'],
  Fruits: ['Seasonal Fruits', 'Fruits'],
  Milk: ['Milk', 'Dairy'],
  Dairy: ['Milk', 'Dairy'],
  Meats: ['Meats', 'Meat'],
  Meat: ['Meats', 'Meat'],
};

function matchesCategory(product: ProductItem, category: string): boolean {
  return (CATEGORY_ALIASES[category] || [category]).includes(product.category);
}

async function loadSeedProducts(): Promise<ProductItem[]> {
  try {
    const res = await fetch('/data/products.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    const list: RawProduct[] = Array.isArray(data) ? data : data.products || [];
    return list.map(normalizeProduct);
  } catch {
    return [];
  }
}

/**
 * Single product by id. Falls back to the local seed catalogue when the API is
 * unreachable so `/products/[id]` still renders instead of erroring out.
 */
export async function fetchProductById(id: string): Promise<ProductItem> {
  try {
    const data = await apiRequest<{ product?: RawProduct }>(`/api/products/${encodeURIComponent(id)}`);
    if (!data.product) throw new Error('Product not found');
    return normalizeProduct(data.product);
  } catch (err) {
    const all = await loadSeedProducts();
    const found = all.find((product) => product._id === id);
    if (found) return found;
    throw err instanceof Error ? err : new Error('Product not found');
  }
}

/** Fetch a page of products from `/api/products`, falling back to seed data when the API is unreachable. */
export async function fetchProductsPage(query: ProductQuery = {}): Promise<ProductsPage> {
  try {
    const params = new URLSearchParams();
    params.set('page', String(query.page || 1));
    params.set('limit', String(query.limit || 6));
    if (query.search) params.set('search', query.search);
    if (query.category && query.category !== 'All') params.set('category', query.category);
    if (query.inStock) params.set('inStock', 'true');
    if (query.discounted) params.set('discounted', 'true');
    if (query.maxPrice != null && !Number.isNaN(query.maxPrice)) params.set('maxPrice', String(query.maxPrice));

    const data = await apiRequest<{ products: RawProduct[]; pagination?: { total: number; totalPages: number } }>(
      `/api/products?${params.toString()}`,
    );
    const products = (data.products || []).map(normalizeProduct);
    return {
      products,
      total: data.pagination?.total ?? products.length,
      totalPages: data.pagination?.totalPages || 1,
    };
  } catch {
    // API unreachable -> filter seed data locally so the shop still works.
    const all = await loadSeedProducts();
    const search = (query.search || '').trim().toLowerCase();
    const filtered = all.filter((product) => {
      if (query.category && query.category !== 'All' && !matchesCategory(product, query.category)) return false;
      if (search && !`${product.name} ${product.description} ${product.category}`.toLowerCase().includes(search)) return false;
      if (query.inStock && product.stock <= 0) return false;
      if (query.discounted && !(product.discountPrice && product.discountPrice > 0)) return false;
      if (
        query.maxPrice != null &&
        (product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price) > query.maxPrice
      ) {
        return false;
      }
      return true;
    });
    const limit = query.limit || 6;
    const start = ((query.page || 1) - 1) * limit;
    return {
      products: filtered.slice(start, start + limit),
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    };
  }
}
