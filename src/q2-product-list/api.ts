/**
 * 模擬後端。對外的函式和回應格式照題目的 API 規格：
 * - GET  /api/products?q=&category=&page=&pageSize=
 * - POST /api/cart
 * 每次呼叫都有 300～1500ms 隨機延遲，並有約 10% 機率回 500。
 */
import { PRODUCTS } from "./mockData";
import type {
  AddToCartRequest,
  AddToCartResponse,
  ProductListResponse,
  ProductQuery,
} from "./types";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const FAILURE_RATE = 0.1;

/** 隨機延遲；收到 abort 就立刻中止，行為和真的 fetch 一樣 */
function simulateNetwork(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("請求已取消", "AbortError"));
      return;
    }
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException("請求已取消", "AbortError"));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      if (Math.random() < FAILURE_RATE) {
        reject(new ApiError(500, "伺服器發生錯誤，請稍後再試"));
      } else {
        resolve();
      }
    }, 300 + Math.random() * 1200);

    signal?.addEventListener("abort", abort, { once: true });
  });
}

/** GET /api/products */
export async function getProducts(
  query: ProductQuery,
  signal?: AbortSignal,
): Promise<ProductListResponse> {
  await simulateNetwork(signal);

  const keyword = query.q.trim().toLowerCase();
  const filtered = PRODUCTS.filter(
    (p) =>
      (!keyword || p.name.toLowerCase().includes(keyword)) &&
      (!query.category || p.category === query.category),
  );
  const start = (query.page - 1) * query.pageSize;

  return {
    // 回傳複本，避免呼叫端改到模擬資料庫
    items: filtered.slice(start, start + query.pageSize).map((p) => ({ ...p })),
    total: filtered.length,
  };
}

/** 模擬後端的購物車：productId → 已加入的數量（存在記憶體，重新整理就清空） */
const cart = new Map<string, number>();

/** POST /api/cart */
export async function addToCart(
  body: AddToCartRequest,
  signal?: AbortSignal,
): Promise<AddToCartResponse> {
  await simulateNetwork(signal);

  if (!Number.isInteger(body.qty) || body.qty < 1) {
    throw new ApiError(400, "數量不正確");
  }
  const product = PRODUCTS.find((p) => p.id === body.productId);
  if (!product) {
    throw new ApiError(404, "找不到商品");
  }
  // 要連同購物車裡已有的數量一起算，不然分多次加入就能超過庫存
  const inCart = cart.get(product.id) ?? 0;
  if (inCart + body.qty > product.stock) {
    throw new ApiError(409, "庫存不足");
  }

  cart.set(product.id, inCart + body.qty);
  let cartCount = 0;
  for (const qty of cart.values()) cartCount += qty;
  return { cartCount };
}
