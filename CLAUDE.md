# CLAUDE.md

年末聚餐訂餐網站。同事點連結填單（不用登入），訂單存在主辦人的 Google 試算表。
完整背景與製作過程見 `PROJECT_LOG.md`。和使用者溝通一律用繁體中文。

## 架構
- 純靜態網頁（HTML／CSS／JS，無框架、無 build），用 GitHub Pages 發佈 `main` 分支根目錄。
  - 點餐頁：https://judylai0612.github.io/year-end-dinner/
  - 統計頁：https://judylai0612.github.io/year-end-dinner/stats.html
- 後端：Google Apps Script 網頁應用程式（`Code.gs`），網址在 `menu.js` 的 `API`。
  - `GET` → `{ok, rows:[{name, combo, picks, adds, memo}]}`
  - `POST`（body 為 JSON 字串，Content-Type 用預設的 text/plain，避免 CORS 預檢）
    - `{action:'save', old, data:{name, combo, picks, adds, memo, comboName, content, addsText, drinkText, amount}}`
    - `{action:'delete', name}`
    - `{action:'auth', key}`、`{action:'confirm', key, name, on}`：主辦人勾選「已確認」，key 要等於 `Code.gs` 的 `ADMIN_KEY`
    - `{action:'confirmShared', key, item, on}`：勾選另外加訂；item 是 `sharedKey(s)`（品項｜份數｜單價），存在「另外加訂確認」分頁，`GET` 回傳 `shared:{item:true}`
  - 每次 `save` 都會清空該列「已確認」（訂單改過就要重新確認）
- 用「姓名」當訂單 key；`localStorage['dinner-me']` 記住這台裝置的使用者。

## 檔案
- `menu.js`：兩頁共用。`API`、`BUDGET`、套餐 `COMBOS`、主辦人另外加訂的共享菜 `SHARED`、飲料 `DRINKS`／`ICE`／`SUGAR`／`TOPS`，以及 `priceOf`、`contentOf`、`drinkText`、`fetchRows`、`post` 等函式。改菜單或價格只改這裡。
- `index.html`：點餐頁。`stats.html`：統計頁（每 15 秒輪詢）。`style.css`：共用樣式。
- `Code.gs`：後端的**備份**；實際執行的是貼在 Apps Script 裡的那份。
- `images/`：套餐照片，由 `COMBOS[].img` 指定。

## 資料格式
- `picks`：`{群組標題: 選項名稱}`。飲料也放在 `picks` 裡：`飲料`、`冰量`、`甜度`（固定時值為 `'固定'`）、`加料`（以「、」分隔）。
  這樣後端不用為了新欄位改 schema。
- `adds`：`{加點名稱: 份數}`。
- 品項以**名稱字串**比對；改名會讓舊訂單對不到（統計會漏算）。截止前盡量不要改既有品項名稱。

## 修改時必做
1. **改了 `menu.js` 或 `style.css`**：把 `index.html` 和 `stats.html` 裡的 `?v=...` 版本號一起改新。
   否則 Teams／瀏覽器會用舊快取（曾發生照片不出現）。換照片時 `img` 路徑的 `?v=` 也要改。
2. **改了 `Code.gs`**：使用者必須自己到 Apps Script 貼上新程式，然後「部署 → 管理部署作業 → 編輯 → 版本：新版本」。網址不變。
   要明確告訴使用者這一步，否則後端不會更新。
3. 後端依**試算表第一列的標題**對應欄位，缺少的欄位會自動補上。不要依賴欄位順序；
   `combo`、`picks`、`adds` 三欄是網頁讀回訂單用的，不能刪。
4. 推送後確認 GitHub Pages 有重新發佈：
   `gh api "repos/Judylai0612/year-end-dinner/actions/runs?per_page=1"`。
   曾發生推送後沒有觸發發佈，補一個實際改動的 commit 就會觸發。

## 測試
- Claude 的雲端環境通常連不到 `github.io` 和 `script.google.com`，無法直接測正式網站。
- 改用本機伺服器＋Playwright，攔截 `https://script.google.com/**` 回傳假資料：
  `python3 -m http.server 8765`（在 repo 根目錄），再用 Playwright 打開 `http://localhost:8765/`。
  不要用 `file://`：「回到點餐」連結是 `./`，在 file:// 下會打開資料夾列表。
- `Code.gs` 可以用 Node 模擬 `SpreadsheetApp`／`ContentService`／`LockService` 後 `eval` 測試。

## 使用者偏好（目前的決定）
- 每人預算 `BUDGET=700`（餐點＋飲料）：超過**仍可送出**；點餐頁**不顯示**超過提示，只在統計頁明細標「超過 N」。
- 飲料：一沐日，每人最多一杯、可不點，不賣 4 公升茶桶。
- 統計頁版面加寬（1180px），明細表欄寬固定。
- 照片：`images/duck1.jpg` → 單人烤鴨享吃就點套餐，`images/big1.jpg` → 單人大滿足套餐。
- 另外加訂（`SHARED`，主辦人加訂、大家共享）：酸菜芝麻流沙湯圓（8 顆）240 元、椒麻老皮嫩肉 280 元，各 1 份。
  只顯示在統計頁並算進「全部」總金額，不出現在點餐頁、不算進任何人的預算。
- 主辦人確認：`stats.html?admin=密碼` 才會出現勾選框與「已確認 x／n 筆」，一般連結看不到確認狀態。
  勾選存在試算表「已確認」欄（存勾選時間）。repo 裡的 `ADMIN_KEY` 是佔位文字，真正的密碼只設在 Apps Script 裡，**不要把真密碼寫進 repo**（repo 是公開的）。
  如果之後要使用者重新貼 `Code.gs`，要提醒他把 `ADMIN_KEY` 改回自己的密碼。
- 統計頁順序：目前統計 → 另外加訂 → 飲料訂購清單（含訂購人）→ 訂單明細 → 金額合計（最下面）。
  訂單明細**大家都看得到**（使用者決定，不要改成只有主辦人看得到）；只有確認勾選限主辦人。
- 截止時間目前只顯示文字，沒有自動關單。
