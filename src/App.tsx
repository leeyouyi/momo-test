import { lazy, Suspense } from 'react'
import ProductList from './q2-product-list/ProductList'
import FlashSale from './q3-flash-sale/FlashSale'

// 題 1 的展示頁會替換 window.fetch 來模擬後端，用 lazy 載入，只有打開 /q1 時才會裝上
const ProfileFormDemo = lazy(() => import('./q1-profile-form/ProfileFormDemo'))

/**
 * 只有幾個固定頁面，用 pathname 判斷就夠了，不另外引入 router。
 * Vite dev server 會把所有路徑都回 index.html，所以重新整理 /q2 也能正常顯示。
 */
function App() {
  switch (window.location.pathname) {
    case '/q1':
      return (
        <Suspense fallback={<p>載入中…</p>}>
          <ProfileFormDemo />
        </Suspense>
      )
    case '/q2':
      return <ProductList />
    case '/q3':
      return <FlashSale />
    default:
      return (
        <nav style={{ padding: 24 }}>
          <h1>AI 技術使用測試</h1>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li>
              <a href="/q1">題 1：會員資料編輯（改寫後）</a>
            </li>
            <li>
              <a href="/q2">題 2：商品列表頁</a>
            </li>
            <li>
              <a href="/q3">題 3：限時搶購倒數</a>
            </li>
          </ul>
        </nav>
      )
  }
}

export default App
