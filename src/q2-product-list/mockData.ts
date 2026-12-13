import type { Product } from "./types";

export const CATEGORIES = ["3C", "居家", "美妝", "食品", "服飾"] as const;

const NAMES: Record<(typeof CATEGORIES)[number], string[]> = {
  "3C": [
    "無線滑鼠", "機械鍵盤", "藍牙耳機", "行動電源", "USB-C 充電線", "螢幕支架",
    "網路攝影機", "隨身碟 128GB", "智慧手環", "平板保護套", "Type-C 集線器", "降噪耳罩",
  ],
  居家: [
    "記憶枕", "香氛蠟燭", "收納箱", "保溫瓶", "竹纖維毛巾", "LED 檯燈",
    "除濕機", "掃地機器人", "電動牙刷", "不鏽鋼鍋", "陶瓷馬克杯", "洗衣球",
  ],
  美妝: [
    "保濕精華液", "防曬乳", "卸妝油", "洗面乳", "化妝水", "面膜 10 入",
    "護唇膏", "眼霜", "粉底液", "睫毛膏", "護手霜", "身體乳",
  ],
  食品: [
    "綜合堅果", "濾掛咖啡", "高山烏龍茶", "燕麥片", "黑巧克力", "鳳梨酥",
    "牛肉乾", "蜂蜜", "即食燕窩", "雞胸肉", "氣泡水 24 入", "泡麵 5 入",
  ],
  服飾: [
    "素面 T 恤", "牛仔褲", "連帽外套", "運動短褲", "羊毛襪", "針織帽",
    "防風外套", "休閒襯衫", "瑜珈褲", "帆布鞋", "棒球帽", "保暖內衣",
  ],
};

/** 依序號產生固定的價格與庫存，每次重新整理資料都一樣，方便測試 */
function buildProducts(): Product[] {
  const products: Product[] = [];
  let seq = 1;
  for (const category of CATEGORIES) {
    for (const name of NAMES[category]) {
      // 每 7 筆一筆缺貨、每 5 筆一筆只剩 1～3 件，其餘庫存充足
      const stock =
        seq % 7 === 0 ? 0 : seq % 5 === 0 ? (seq % 3) + 1 : 10 + (seq % 20);
      products.push({
        id: "p" + String(seq).padStart(3, "0"),
        name,
        category,
        price: 99 + ((seq * 137) % 30) * 50,
        stock,
      });
      seq += 1;
    }
  }
  return products;
}

/** 共 60 筆，5 個分類各 12 筆 */
export const PRODUCTS: Product[] = buildProducts();
