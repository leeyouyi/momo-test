import type { FlashSale, SaleState } from "./types";

/**
 * 純函式：輸入「現在時間」和活動資料，輸出狀態與剩餘毫秒數。
 * 不依賴 React 和真實時間，方便寫單元測試。
 */
export function getSaleStatus(
  now: number,
  sale: Pick<FlashSale, "startAt" | "endAt">,
): SaleState {
  if (now < sale.startAt) {
    return { status: "upcoming", remainingMs: sale.startAt - now };
  }
  if (now < sale.endAt) {
    return { status: "active", remainingMs: sale.endAt - now };
  }
  return { status: "ended", remainingMs: 0 };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 假設 A6：超過 24 小時顯示「X 天 HH:MM:SS」，否則顯示「HH:MM:SS」。
 * 秒數無條件進位：剩 0.3 秒時顯示 00:00:01，歸零的那一刻剛好是活動結束。
 */
export function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hms = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days} 天 ${hms}` : hms;
}
