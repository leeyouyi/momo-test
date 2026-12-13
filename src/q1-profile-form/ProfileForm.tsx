import { useState, useEffect } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import type {
  ProfileFormData,
  ProfileFormField,
  ProfileFormErrors,
  ProfileFormProps,
  UpdateUserProfileRequest,
  UserProfile,
  UserProfileResponse,
  ValidationErrorResponse,
} from "./types";

/** 台灣手機格式：09 開頭共 10 碼 */
const PHONE_PATTERN = /^09\d{8}$/;

function validateProfileForm(form: ProfileFormData): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  // 空字串視為未填，不驗格式
  if (form.phone !== "" && !PHONE_PATTERN.test(form.phone)) {
    errors.phone = "手機格式錯誤";
  }
  return errors;
}

/* ---------- 草稿：編輯到一半離開，回來時接續未送出的內容 ---------- */

/** 每個使用者各自一份草稿，避免換帳號時讀到別人的內容 */
const getDraftKey = (userId: ProfileFormProps["userId"]) =>
  `profile-draft-${userId}`;

function readDraft(userId: ProfileFormProps["userId"]): ProfileFormData | null {
  try {
    const raw = localStorage.getItem(getDraftKey(userId));
    if (!raw) return null;
    const draft = JSON.parse(raw);
    // 格式不對（例如舊版資料或被手動改過）就當作沒有草稿
    if (
      typeof draft?.name !== "string" ||
      typeof draft?.phone !== "string" ||
      typeof draft?.email !== "string"
    ) {
      return null;
    }
    return { name: draft.name, phone: draft.phone, email: draft.email };
  } catch {
    return null;
  }
}

function writeDraft(userId: ProfileFormProps["userId"], form: ProfileFormData) {
  try {
    localStorage.setItem(getDraftKey(userId), JSON.stringify(form));
  } catch {
    // 無痕模式或容量滿了會寫入失敗，草稿只是輔助功能，不影響表單本身
  }
}

function clearDraft(userId: ProfileFormProps["userId"]) {
  localStorage.removeItem(getDraftKey(userId));
}

const EMPTY_FORM: ProfileFormData = { name: "", phone: "", email: "" };

/**
 * 後端資料 → 表單資料。只取表單需要的三個欄位，
 * 不把 id、createdAt 等其他欄位帶進表單、草稿和 PATCH 的 body。
 * phone 可能是 null（或沒回傳），表單內部一律用字串。
 */
function toFormData(user: UserProfile): ProfileFormData {
  return {
    name: user.name ?? "",
    phone: user.phone ?? "",
    email: user.email ?? "",
  };
}

export default function ProfileForm({ userId }: ProfileFormProps) {
  // 有草稿就先顯示草稿，不必等 API 回來
  const [form, setForm] = useState<ProfileFormData>(
    () => readDraft(userId) ?? EMPTY_FORM,
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // userId 改變或元件卸載時取消這次請求，避免比較晚回來的舊回應蓋掉新資料
    const controller = new AbortController();
    fetch("/api/users/" + userId, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`資料載入失敗（${res.status}）`);
        return res.json() as Promise<UserProfileResponse>;
      })
      .then(({ data }) => {
        setLoadError(null);
        // 有未送出的草稿就以草稿為準，不讓後端資料蓋掉使用者改到一半的內容。
        // 在這裡才讀草稿，也能涵蓋「API 還沒回來使用者就開始打字」的情況。
        setForm(readDraft(userId) ?? toFormData(data));
      })
      .catch((error) => {
        // 被取消的請求是預期中的，不算錯誤
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError(error instanceof Error ? error.message : "資料載入失敗");
      });
    return () => controller.abort();
  }, [userId, reloadCount]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const field = e.target.name as ProfileFormField;
    const { value } = e.target;
    const next = { ...form, [field]: value };
    setForm(next);
    // 每次輸入就立即存草稿，使用者隨時離開都不會遺失
    writeDraft(userId, next);
    // 使用者修改欄位後，清掉該欄位的錯誤訊息
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 送出前先驗證，有錯就不打 API
    const validationErrors = validateProfileForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const res = await fetch("/api/users/" + userId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form satisfies UpdateUserProfileRequest),
      });

      if (res.status === 422) {
        const data: ValidationErrorResponse = await res.json();
        setErrors(data.errors);
        return;
      }
      if (!res.ok) {
        throw new Error(`儲存失敗（${res.status}）`);
      }

      // 已成功送出，草稿不再需要。表單保留目前內容，
      // 不能清空，否則下次只改一個欄位就送出時，會把其他欄位以空字串寫回後端
      clearDraft(userId);
      alert("儲存成功");
    } catch (error) {
      alert(error instanceof Error ? error.message : "儲存失敗");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {loadError && (
        <p className="error" role="alert">
          {loadError}
          <button type="button" onClick={() => setReloadCount((n) => n + 1)}>
            重試
          </button>
        </p>
      )}
      <input name="name" value={form.name} onChange={handleChange} />
      {errors.name && <p className="error">{errors.name}</p>}
      <input name="phone" value={form.phone} onChange={handleChange} />
      {errors.phone && <p className="error">{errors.phone}</p>}
      <input name="email" value={form.email} onChange={handleChange} />
      {errors.email && <p className="error">{errors.email}</p>}
      <button disabled={saving}>儲存</button>
    </form>
  );
}
