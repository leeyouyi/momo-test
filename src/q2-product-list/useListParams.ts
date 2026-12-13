import { useCallback, useEffect, useState } from "react";
import { CATEGORIES } from "./mockData";
import type { ListParams } from "./types";

/**
 * 搜尋字、分類、頁碼都存在 URL query string，URL 是唯一的資料來源。
 * 所以重新整理、分享網址、上一頁／下一頁都能還原同一個畫面。
 */

/** 從網址讀出參數；不合法的值（例如 page=abc、不存在的分類）一律修正成預設值 */
function readParams(): ListParams {
  const sp = new URLSearchParams(window.location.search);
  const page = Number(sp.get("page"));
  const category = sp.get("category") ?? "";
  return {
    q: sp.get("q") ?? "",
    category: (CATEGORIES as readonly string[]).includes(category)
      ? category
      : "",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** 只把非預設值寫進網址，讓網址保持簡短 */
function toSearch(params: ListParams): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.category) sp.set("category", params.category);
  if (params.page > 1) sp.set("page", String(params.page));
  const search = sp.toString();
  return search ? "?" + search : "";
}

function writeUrl(params: ListParams, mode: "push" | "replace") {
  const url = window.location.pathname + toSearch(params);
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function useListParams() {
  const [params, setParams] = useState<ListParams>(readParams);

  useEffect(() => {
    // 網址裡有不合法的參數時，換成修正後的網址
    writeUrl(readParams(), "replace");

    // 上一頁／下一頁時，依網址還原畫面
    const onPopState = () => setParams(readParams());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  /**
   * 更新部分參數。以「目前的網址」為基礎合併，
   * 在非同步 callback 裡呼叫也不會拿到舊值。
   * - push：會留下歷史紀錄（換分類、翻頁）
   * - replace：不留紀錄（打字搜尋、自動修正頁碼）
   */
  const updateParams = useCallback(
    (patch: Partial<ListParams>, mode: "push" | "replace" = "push") => {
      const next = { ...readParams(), ...patch };
      writeUrl(next, mode);
      setParams(next);
    },
    [],
  );

  return [params, updateParams] as const;
}
