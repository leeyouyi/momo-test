import { useCallback, useEffect, useState } from "react";
import { addToCart, ApiError, getProducts } from "./api";
import { CATEGORIES } from "./mockData";
import { useListParams } from "./useListParams";
import type { Product, ProductListResponse } from "./types";
import "./ProductList.css";

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 300;

const isAbortError = (err: unknown) =>
  err instanceof DOMException && err.name === "AbortError";

function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    // 409 這類業務錯誤直接顯示後端訊息；500 給通用提示
    return err.status >= 500 ? "伺服器忙碌中，請稍後再試" : err.message;
  }
  return fallback;
}

export default function ProductList() {
  const [params, updateParams] = useListParams();

  /* ---------- 搜尋：輸入框是本地狀態，停止輸入 300ms 後才寫進 URL ---------- */
  const [keyword, setKeyword] = useState(params.q);
  const [syncedQ, setSyncedQ] = useState(params.q);
  // 按上一頁等方式讓 URL 的 q 改變時，同步回輸入框
  // （比對 trim 後的值，避免把使用者正在打的結尾空白吃掉）
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    if (keyword.trim() !== params.q) setKeyword(params.q);
  }

  useEffect(() => {
    const next = keyword.trim();
    if (next === params.q) return;
    const timer = setTimeout(() => {
      // 打字不留歷史紀錄，否則上一頁要按很多次；條件改變時回到第 1 頁
      updateParams({ q: next, page: 1 }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [keyword, params.q, updateParams]);

  /* ---------- 列表資料 ---------- */
  const [reloadCount, setReloadCount] = useState(0);
  // 每組查詢條件對應一個 key，用來判斷畫面上的結果是不是目前這組條件的
  const requestKey = [params.q, params.category, params.page, reloadCount].join(
    "|",
  );
  const [data, setData] = useState<ProductListResponse | null>(null);
  const [status, setStatus] = useState<{ key: string; error: string | null }>({
    key: "",
    error: null,
  });
  const loading = status.key !== requestKey;
  const error = loading ? null : status.error;

  useEffect(() => {
    // 條件改變時取消舊請求，避免慢回來的舊結果蓋掉新結果
    const controller = new AbortController();
    getProducts(
      {
        q: params.q,
        category: params.category,
        page: params.page,
        pageSize: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((res) => {
        const totalPages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
        if (params.page > totalPages) {
          // 網址的頁碼超過總頁數（例如分享後資料變少了），自動跳到最後一頁
          updateParams({ page: totalPages }, "replace");
          return;
        }
        setData(res);
        setStatus({ key: requestKey, error: null });
      })
      .catch((err) => {
        if (isAbortError(err)) return;
        setStatus({
          key: requestKey,
          error: toErrorMessage(err, "商品載入失敗"),
        });
      });
    return () => controller.abort();
  }, [params.q, params.category, params.page, requestKey, updateParams]);

  /* ---------- 購物車 ---------- */
  const [cartCount, setCartCount] = useState(0);
  // 這次瀏覽期間各商品已加入的數量，用來限制還能選的數量
  const [addedQty, setAddedQty] = useState<Record<string, number>>({});

  const handleAdded = useCallback(
    (productId: string, qty: number, newCartCount: number) => {
      setCartCount(newCartCount);
      setAddedQty((prev) => ({
        ...prev,
        [productId]: (prev[productId] ?? 0) + qty,
      }));
    },
    [],
  );

  /* ---------- 畫面 ---------- */
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const goToPage = (page: number) => {
    updateParams({ page });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="product-list">
      <header className="pl-header">
        <h1>商品列表</h1>
        <span className="pl-cart" aria-live="polite">
          購物車 <strong>{cartCount}</strong> 件
        </span>
      </header>

      <div className="pl-filters">
        <label>
          搜尋商品
          <input
            type="search"
            value={keyword}
            placeholder="輸入商品名稱"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          分類
          <select
            value={params.category}
            onChange={(e) =>
              updateParams({ category: e.target.value, page: 1 })
            }
          >
            <option value="">全部分類</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="pl-status" aria-live="polite">
        {error ? (
          <div className="pl-error" role="alert">
            {error}
            <button type="button" onClick={() => setReloadCount((n) => n + 1)}>
              重試
            </button>
          </div>
        ) : loading ? (
          <span>載入中…</span>
        ) : (
          data && <span>共 {data.total} 筆</span>
        )}
      </div>

      {/* 載入下一頁時先保留舊列表並淡化，避免畫面閃成空白 */}
      {!error && data && (
        <div className={loading ? "pl-body is-loading" : "pl-body"}>
          {data.items.length === 0 ? (
            <p className="pl-empty">找不到符合條件的商品</p>
          ) : (
            <ul className="pl-grid">
              {data.items.map((product) => (
                <li key={product.id}>
                  <ProductCard
                    product={product}
                    addedQty={addedQty[product.id] ?? 0}
                    onAdded={handleAdded}
                  />
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <nav className="pl-pagination" aria-label="分頁">
              <button
                type="button"
                disabled={params.page <= 1 || loading}
                onClick={() => goToPage(params.page - 1)}
              >
                上一頁
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    aria-current={page === params.page ? "page" : undefined}
                    disabled={loading}
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={params.page >= totalPages || loading}
                onClick={() => goToPage(params.page + 1)}
              >
                下一頁
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  /** 這次瀏覽期間已加入購物車的數量 */
  addedQty: number;
  onAdded: (productId: string, qty: number, cartCount: number) => void;
}

function ProductCard({ product, addedQty, onAdded }: ProductCardProps) {
  const [qty, setQty] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const soldOut = product.stock === 0;
  // 還能加入的數量 = 庫存 - 已在購物車的數量
  const maxQty = Math.max(0, product.stock - addedQty);
  const selectedQty = Math.min(qty, Math.max(maxQty, 1));

  const handleAdd = async () => {
    if (pending || maxQty === 0) return;
    setPending(true);
    setMessage(null);
    try {
      const res = await addToCart({ productId: product.id, qty: selectedQty });
      onAdded(product.id, selectedQty, res.cartCount);
      setQty(1);
      setMessage({ type: "success", text: `已加入 ${selectedQty} 件` });
    } catch (err) {
      setMessage({
        type: "error",
        text: toErrorMessage(err, "加入購物車失敗"),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <article className="pl-card">
      <span className="pl-category">{product.category}</span>
      <h2 className="pl-name">{product.name}</h2>
      <p className="pl-price">NT$ {product.price.toLocaleString()}</p>
      <p
        className={
          soldOut
            ? "pl-stock is-out"
            : product.stock <= 3
              ? "pl-stock is-low"
              : "pl-stock"
        }
      >
        {soldOut ? "缺貨" : `庫存 ${product.stock}`}
      </p>

      <div className="pl-actions">
        <label>
          <span className="visually-hidden">{product.name} 數量</span>
          <select
            value={selectedQty}
            disabled={maxQty === 0 || pending}
            onChange={(e) => setQty(Number(e.target.value))}
          >
            {Array.from({ length: Math.max(maxQty, 1) }, (_, i) => i + 1).map(
              (n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ),
            )}
          </select>
        </label>
        <button
          type="button"
          disabled={maxQty === 0 || pending}
          onClick={handleAdd}
        >
          {soldOut
            ? "缺貨"
            : maxQty === 0
              ? "已達庫存上限"
              : pending
                ? "加入中…"
                : "加入購物車"}
        </button>
      </div>

      {/* 固定保留一行，有沒有訊息按鈕的位置都一樣 */}
      <p
        className={message ? `pl-message is-${message.type}` : "pl-message"}
        aria-live="polite"
      >
        {message?.text}
      </p>
    </article>
  );
}
