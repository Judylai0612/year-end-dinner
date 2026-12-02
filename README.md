# 年末聚餐訂餐單

一頁式訂餐網站，訂單存在 Google 試算表。

- `index.html`：訂餐網頁（GitHub Pages）
- `Code.gs`：Google Apps Script 後端

## 設定後端
1. 新增 Google 試算表 →「擴充功能」→「Apps Script」，貼上 `Code.gs`。
2. 「部署」→「新增部署作業」→ 網頁應用程式；執行身分「我」、存取權「所有人」。
3. 複製網址，貼到 `index.html` 裡的 `const API='…'`。

修改 `Code.gs` 後要「管理部署作業」→ 編輯 → 版本選「新版本」才會生效。

## 修改菜單
套餐、品項和價格在 `index.html` 開頭的 `COMBOS` 陣列。

## 刪除訂單
直接在試算表「訂單」工作表刪掉該列。
