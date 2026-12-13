/**
 * 題 1 的模擬後端：攔截 window.fetch 對 /api/users/:id 的請求，
 * ProfileForm.tsx 不用為了展示做任何修改。
 *
 * - GET   /api/users/:id → 200 { data: { id, name, phone, email, updatedAt } }，phone 預設為 null
 * - PATCH /api/users/:id → 200 { data }；格式錯誤回 422 { errors: { 欄位: 訊息 } }
 * - 每次請求有 300～1000ms 延遲
 * - 網址加 ?fail=load 會讓 GET 回 500，用來展示載入失敗與重試
 *
 * 使用者資料存在 sessionStorage，重新整理後還在，關掉分頁就重設。
 */
import type { UserProfile } from "./types";

const DB_KEY = "mock-users";
const USER_URL = /^\/api\/users\/([^/?]+)$/;

interface StoredUser extends UserProfile {
  id: string;
  updatedAt: string;
}

function loadDb(): Record<string, StoredUser> {
  try {
    return JSON.parse(sessionStorage.getItem(DB_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function getUser(id: string): StoredUser {
  return (
    loadDb()[id] ?? {
      id,
      name: "王小明",
      phone: null,
      email: "ming@example.com",
      updatedAt: new Date().toISOString(),
    }
  );
}

function saveUser(user: StoredUser) {
  sessionStorage.setItem(DB_KEY, JSON.stringify({ ...loadDb(), [user.id]: user }));
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const delay = () => new Promise((r) => setTimeout(r, 300 + Math.random() * 700));

/** 後端驗證：比前端多檢查 email，用來展示「前端沒擋到、由後端回 422」的情況 */
function validate(body: Partial<UserProfile>): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!body.name?.trim()) errors.name = "姓名為必填";
  if (body.phone && !/^09\d{8}$/.test(body.phone)) errors.phone = "手機格式錯誤";
  if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    errors.email = "Email 格式錯誤";
  }
  return errors;
}

async function handle(id: string, method: string, rawBody: unknown): Promise<Response> {
  await delay();

  if (method === "GET") {
    if (new URLSearchParams(window.location.search).get("fail") === "load") {
      return json(500, { message: "伺服器錯誤" });
    }
    return json(200, { data: getUser(id) });
  }

  if (method === "PATCH") {
    let body: Partial<UserProfile>;
    try {
      body = JSON.parse(String(rawBody ?? "{}"));
    } catch {
      return json(400, { message: "body 不是合法的 JSON" });
    }
    const errors = validate(body);
    if (Object.keys(errors).length > 0) return json(422, { errors });

    const user: StoredUser = {
      ...getUser(id),
      name: body.name ?? "",
      // 空字串視為未填，存成 null
      phone: body.phone ? body.phone : null,
      email: body.email ?? "",
      updatedAt: new Date().toISOString(),
    };
    saveUser(user);
    return json(200, { data: user });
  }

  return json(405, { message: "Method Not Allowed" });
}

let installed = false;

export function installUserMock() {
  if (installed) return;
  installed = true;

  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
    const match = USER_URL.exec(url);
    if (!match) return realFetch(input, init);

    // 和真的 fetch 一樣支援 AbortSignal：取消時以 AbortError 結束
    const signal = init?.signal;
    const abortError = () => new DOMException("請求已取消", "AbortError");
    if (signal?.aborted) return Promise.reject(abortError());
    return new Promise<Response>((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal?.addEventListener("abort", onAbort, { once: true });
      handle(decodeURIComponent(match[1]), (init?.method ?? "GET").toUpperCase(), init?.body)
        .then(resolve, reject)
        .finally(() => signal?.removeEventListener("abort", onAbort));
    });
  };
}

/** 展示頁用：清掉模擬資料庫，回到初始資料 */
export function resetUserMock() {
  sessionStorage.removeItem(DB_KEY);
}
