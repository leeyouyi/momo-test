import ProductList from './q2-product-list/ProductList'

/**
 * 只有幾個固定頁面，用 pathname 判斷就夠了，不另外引入 router。
 * Vite dev server 會把所有路徑都回 index.html，所以重新整理 /q2 也能正常顯示。
 */
function App() {
  switch (window.location.pathname) {
    case '/q2':
      return <ProductList />
    default:
      return (
        <nav style={{ padding: 24 }}>
          <h1>AI 技術使用測試</h1>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li>
              <a href="/q2">題 2：商品列表頁</a>
            </li>
          </ul>
        </nav>
      )
  }
}

export default App
