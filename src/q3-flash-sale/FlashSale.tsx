import { useEffect, useState } from "react";
import { ApiError, getFlashSale, purchaseFlashSale } from "./api";
import { formatRemaining } from "./saleStatus";
import { useCountdown } from "./useCountdown";
import type { FlashSale as FlashSaleData } from "./types";
import "./FlashSale.css";

const PRODUCT_ID = "p001";

/** 商品頁：先取得活動資料，再顯示倒數與購買按鈕 */
export default function FlashSale() {
  const [sale, setSale] = useState<FlashSaleData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getFlashSale(PRODUCT_ID, controller.signal)
      .then((data) => {
        setSale(data);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "活動資料載入失敗");
      });
    return () => controller.abort();
  }, [reloadCount]);

  return (
    <div className="flash-sale">
      {error ? (
        <div className="fs-error" role="alert">
          {error}
          <button type="button" onClick={() => setReloadCount((n) => n + 1)}>
            重試
          </button>
        </div>
      ) : sale ? (
        <ProductCard sale={sale} />
      ) : (
        <p>載入中…</p>
      )}
    </div>
  );
}

const STATUS_TEXT = {
  upcoming: { badge: "即將開賣", countdown: "距離開賣", button: "尚未開賣" },
  active: { badge: "限時搶購中", countdown: "剩餘時間", button: "立即搶購" },
  ended: { badge: "活動已結束", countdown: "", button: "已結束" },
} as const;

function ProductCard({ sale }: { sale: FlashSaleData }) {
  const countdown = useCountdown(sale);
  // 後端說活動已結束時以後端為準（例如本機時間差太多、或活動被提前結束）
  const [endedByServer, setEndedByServer] = useState(false);
  const status = endedByServer ? "ended" : countdown.status;
  const text = STATUS_TEXT[status];

  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const handleBuy = async () => {
    if (status !== "active" || pending) return;
    setPending(true);
    setMessage(null);
    try {
      const res = await purchaseFlashSale(sale.productId);
      setMessage({ type: "success", text: `搶購成功！訂單編號 ${res.orderId}` });
    } catch (err) {
      if (err instanceof ApiError && err.status === 410) {
        setEndedByServer(true);
      }
      setMessage({
        type: "error",
        text: err instanceof ApiError ? err.message : "購買失敗，請稍後再試",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <article className={`fs-card is-${status}`}>
      <span className="fs-badge">{text.badge}</span>
      <h1 className="fs-name">{sale.name}</h1>

      <p className="fs-price">
        <span className="fs-sale-price">NT$ {sale.salePrice.toLocaleString()}</span>
        <del className="fs-original-price">NT$ {sale.originalPrice.toLocaleString()}</del>
      </p>

      {/* 倒數每秒更新，不用 aria-live，避免螢幕閱讀器每秒唸一次 */}
      <p className="fs-countdown">
        {status === "ended" ? (
          "活動已結束"
        ) : (
          <>
            {text.countdown}
            <time className="fs-time">{formatRemaining(countdown.remainingMs)}</time>
          </>
        )}
      </p>

      <button
        type="button"
        className="fs-buy"
        disabled={status !== "active" || pending}
        onClick={handleBuy}
      >
        {pending ? "處理中…" : text.button}
      </button>

      <p
        className={message ? `fs-message is-${message.type}` : "fs-message"}
        aria-live="polite"
      >
        {message?.text}
      </p>
    </article>
  );
}
