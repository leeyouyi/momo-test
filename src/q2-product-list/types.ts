export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
}

/** GET /api/products 的查詢參數 */
export interface ProductQuery {
  q: string;
  category: string;
  page: number;
  pageSize: number;
}

/** GET /api/products 200 回應 */
export interface ProductListResponse {
  items: Product[];
  total: number;
}

/** POST /api/cart 請求 */
export interface AddToCartRequest {
  productId: string;
  qty: number;
}

/** POST /api/cart 200 回應 */
export interface AddToCartResponse {
  cartCount: number;
}

/** 列表頁的狀態，全部存在 URL query string */
export interface ListParams {
  q: string;
  category: string;
  page: number;
}
