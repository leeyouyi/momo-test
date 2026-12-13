/** GET /api/products/{id}/flash-sale 的回應（假設 A1：皆為帶時區的 ISO 8601） */
export interface FlashSaleApiResponse {
  productId: string;
  name: string;
  originalPrice: number;
  salePrice: number;
  startAt: string;
  endAt: string;
  /** 伺服器回應當下的時間，用來校正使用者電腦時間不準 */
  serverTime: string;
}

/** 元件內部使用的格式，時間一律換成毫秒，API 格式只出現在 adapter */
export interface FlashSale {
  productId: string;
  name: string;
  originalPrice: number;
  salePrice: number;
  startAt: number;
  endAt: number;
  /** 伺服器時間 − 本機時間（毫秒），「現在」= Date.now() + serverOffset */
  serverOffset: number;
}

/** 假設 A2：開始前 → 進行中 → 已結束 */
export type SaleStatus = "upcoming" | "active" | "ended";

export interface SaleState {
  status: SaleStatus;
  /** upcoming：距離開賣；active：距離結束；ended：0 */
  remainingMs: number;
}

/** POST /api/flash-sale/purchase 200 回應 */
export interface PurchaseResponse {
  orderId: string;
}
