import { useEffect, useState } from "react";
import { getSaleStatus } from "./saleStatus";
import type { FlashSale, SaleState } from "./types";

/**
 * 倒數計時。
 * - 每次 tick 都用「目標時間 − 現在」重新計算，不是每秒減 1。
 *   分頁在背景時瀏覽器會降低計時器頻率，用遞減的方式切回來時間就會跑掉。
 * - 「現在」= 本機時間 + 伺服器時間差，使用者電腦時間不準也不影響。
 * - 計時器對齊到下一個整秒才觸發，顯示的秒數不會忽快忽慢。
 * - 切回分頁時（visibilitychange）立刻重新計算。
 * - 活動結束後不再排計時器。
 */
export function useCountdown(sale: FlashSale): SaleState {
  const { serverOffset } = sale;
  const [now, setNow] = useState(() => Date.now() + serverOffset);
  const state = getSaleStatus(now, sale);

  useEffect(() => {
    if (state.status === "ended") return;
    // 距離顯示的秒數下一次改變還有多久（多等 20ms，避免剛好落在邊界前一點點）
    const untilNextSecond = state.remainingMs % 1000 || 1000;
    const timer = setTimeout(() => setNow(Date.now() + serverOffset), untilNextSecond + 20);
    return () => clearTimeout(timer);
  }, [state.status, state.remainingMs, serverOffset]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(Date.now() + serverOffset);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [serverOffset]);

  return state;
}
