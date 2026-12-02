# 年末聚餐訂餐單

一頁式訂餐網站，訂單存在 Google 試算表。

- `index.html`：點餐頁
- `stats.html`：統計頁（大家點了什麼），每 15 秒自動更新
- `menu.js`：後端網址、套餐資料與計價（兩頁共用）
- `style.css`：共用樣式
- `images/`：套餐照片（在 `menu.js` 的 `img` 設定）
- `Code.gs`：Google Apps Script 後端

## 設定後端
1. 新增 Google 試算表 →「擴充功能」→「Apps Script」，貼上 `Code.gs`。
2. 「部署」→「新增部署作業」→ 網頁應用程式；執行身分「我」、存取權「所有人」。
3. 複製網址，貼到 `menu.js` 裡的 `const API='…'`。

修改 `Code.gs` 後要「管理部署作業」→ 編輯 → 版本選「新版本」才會生效。

## 修改菜單
套餐、品項和價格在 `menu.js` 的 `COMBOS` 陣列；飲料在 `DRINKS`（冰量 `ICE`、甜度 `SUGAR`、加料 `TOPS`）。

## 刪除訂單
直接在試算表「訂單」工作表刪掉該列。

製作過程與架構說明見 [PROJECT_LOG.md](PROJECT_LOG.md)。
