import ProfileForm from "./ProfileForm";
import { installUserMock, resetUserMock } from "./mockServer";
import "./ProfileFormDemo.css";

// 在 ProfileForm 第一次 fetch 之前裝好模擬後端
installUserMock();

const DEMO_USER_ID = "u001";

/** 題 1 展示頁：說明可以試的情境，並放上改寫後的 ProfileForm */
export default function ProfileFormDemo() {
  const resetAll = () => {
    resetUserMock();
    localStorage.removeItem(`profile-draft-${DEMO_USER_ID}`);
    window.location.reload();
  };

  return (
    <div className="pf-demo">
      <h1>會員資料編輯</h1>

      {/* ProfileForm 本身沒有 label（README 已列為建議修改），這裡用文字說明欄位順序 */}
      <p className="pf-demo-hint">三個欄位依序為：姓名、手機、Email</p>
      <section className="pf-demo-form">
        <ProfileForm userId={DEMO_USER_ID} />
      </section>

      <section className="pf-demo-guide">
        <h2>可以試試看</h2>
        <ol>
          <li>
            <strong>草稿接續</strong>：改幾個字後重新整理頁面，未送出的內容還在。
          </li>
          <li>
            <strong>前端驗證</strong>：手機填 <code>12345</code> 再儲存，不會送出請求，直接顯示「手機格式錯誤」。
          </li>
          <li>
            <strong>後端 422</strong>：Email 填 <code>abc</code> 再儲存，前端沒擋，由後端回 422，錯誤顯示在欄位下方。
          </li>
          <li>
            <strong>phone 為 null</strong>：初始資料的手機是 <code>null</code>，輸入框正常顯示為空白。
          </li>
          <li>
            <strong>儲存成功</strong>：表單保留內容並清除草稿；重新整理後看到的是後端的新資料。
          </li>
          <li>
            <strong>載入失敗</strong>：打開 <a href="/q1?fail=load">/q1?fail=load</a>，GET 會回 500，顯示錯誤與重試按鈕。
          </li>
        </ol>
        <button type="button" onClick={resetAll}>
          重設展示資料（清除草稿與模擬資料庫）
        </button>
      </section>
    </div>
  );
}
