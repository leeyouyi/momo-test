/**
 * 模擬後端。可以用網址參數調整活動，方便展示三種狀態的切換：
 * - startIn：幾秒後開賣（預設 5）
 * - endIn：幾秒後結束（預設 30，必須大於 startIn）
 * - skew：伺服器時間比本機快幾秒（預設 0），用來展示時間校正，例如 ?skew=-60
 * 例：/q3?startIn=5&endIn=15
 */
import type { FlashSale, FlashSaleApiResponse, PurchaseResponse } from "./types";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function readSeconds(sp: URLSearchParams, key: string, fallback: number): number {
  const value = Number(sp.get(key));
  return sp.has(key) && Number.isFinite(value) ? value : fallback;
}

/* ---------- 模擬伺服器的狀態：第一次呼叫時建立，之後都用同一場活動 ---------- */

const params = new URLSearchParams(window.location.search);
const skewMs = readSeconds(params, "skew", 0) * 1000;

/** 模擬伺服器的時鐘 */
const serverNow = () => Date.now() + skewMs;

let sale: Omit<FlashSaleApiResponse, "startAt" | "endAt" | "serverTime"> & {
  startAt: number;
  endAt: number;
};

function getMockSale() {
  if (!sale) {
    const startIn = readSeconds(params, "startIn", 5);
    const endIn = Math.max(readSeconds(params, "endIn", 30), startIn + 1);
    const createdAt = serverNow();
    sale = {
      productId: "p001",
      name: "無線降噪耳機",
      originalPrice: 3990,
      salePrice: 1990,
      startAt: createdAt + startIn * 1000,
      endAt: createdAt + endIn * 1000,
    };
  }
  return sale;
}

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
      resolve();
    }, 300 + Math.random() * 1200);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

/** GET /api/products/{id}/flash-sale */
async function fetchFlashSale(
  productId: string,
  signal?: AbortSignal,
): Promise<FlashSaleApiResponse> {
  await simulateNetwork(signal);
  const sale = getMockSale();
  if (productId !== sale.productId) throw new ApiError(404, "找不到活動");
  return {
    ...sale,
    startAt: new Date(sale.startAt).toISOString(),
    endAt: new Date(sale.endAt).toISOString(),
    serverTime: new Date(serverNow()).toISOString(),
  };
}

/**
 * Adapter：API 格式只在這裡出現，元件只使用內部的 FlashSale。
 * 時間格式改了（timestamp、沒有時區）也只要改這裡。
 */
export function mapFlashSale(res: FlashSaleApiResponse, receivedAt: number): FlashSale {
  return {
    productId: res.productId,
    name: res.name,
    originalPrice: res.originalPrice,
    salePrice: res.salePrice,
    startAt: Date.parse(res.startAt),
    endAt: Date.parse(res.endAt),
    // 假設 A3：伺服器時間 − 本機時間。網路延遲會造成幾百毫秒誤差，對秒級倒數可接受
    serverOffset: Date.parse(res.serverTime) - receivedAt,
  };
}

export async function getFlashSale(productId: string, signal?: AbortSignal): Promise<FlashSale> {
  const res = await fetchFlashSale(productId, signal);
  return mapFlashSale(res, Date.now());
}

/**
 * POST /api/flash-sale/purchase
 * 假設 A4：真正擋住購買的是後端。前端按鈕變灰只是體驗，後端會依「伺服器時間」再檢查一次。
 */
export async function purchaseFlashSale(productId: string): Promise<PurchaseResponse> {
  await simulateNetwork();
  const sale = getMockSale();
  if (productId !== sale.productId) throw new ApiError(404, "找不到活動");
  const now = serverNow();
  if (now < sale.startAt) throw new ApiError(409, "活動尚未開始");
  if (now >= sale.endAt) throw new ApiError(410, "活動已結束");
  return { orderId: "FS" + now };
}
