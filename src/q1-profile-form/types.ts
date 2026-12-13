/** 表單欄位資料 */
export interface ProfileFormData {
  name: string;
  phone: string;
  email: string;
}

/** 表單欄位名稱（對應 input 的 name 屬性） */
export type ProfileFormField = keyof ProfileFormData;

/** ProfileForm 元件的 props */
export interface ProfileFormProps {
  userId: string | number;
}

/** 後端的使用者資料，phone 可能是 null */
export interface UserProfile {
  name: string;
  phone: string | null;
  email: string;
}

/** GET /api/users/:userId 回傳的資料，實際內容包在 data 裡 */
export interface UserProfileResponse {
  data: UserProfile;
}

/** PATCH /api/users/:userId 送出的資料 */
export type UpdateUserProfileRequest = ProfileFormData;

/** 各欄位的錯誤訊息，沒有錯誤的欄位不會出現 */
export type ProfileFormErrors = Partial<Record<ProfileFormField, string>>;

/** 422 欄位驗證失敗時的回應，例如 { "errors": { "phone": "手機格式錯誤" } } */
export interface ValidationErrorResponse {
  errors: ProfileFormErrors;
}
