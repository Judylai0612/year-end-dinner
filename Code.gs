// 年末聚餐訂餐 — Google Apps Script 後端
// 訂單存在這個試算表的「訂單」工作表，一個姓名一列。
// 欄位是依「第一列的標題」對應的：可以自己調整欄位順序，或另外加欄位（例如「已付款」），不會影響程式。
// 要刪單：直接在試算表刪掉那一列。

const SHEET = '訂單';
const HEAD = ['姓名', '套餐', '套餐內容', '加點', '飲料', '金額', '備註', '更新時間', '已確認', 'combo', 'picks', 'adds'];

// 主辦人密碼：統計頁用 stats.html?admin=這組密碼 打開，才能勾選「已確認」。
// 貼到 Apps Script 後，只要改下面這一行引號裡的文字（英文或數字），再部署新版本。
const ADMIN_KEY = '請改成你的主辦人密碼';

// 下面不用改：密碼還沒設定（還是中文提示）時，一律不允許勾選
function isAdmin_(key) { return /^[A-Za-z0-9_-]{4,}$/.test(ADMIN_KEY) && String(key || '') === ADMIN_KEY; }

// 取得工作表；缺少的欄位會自動補上（插在前一個欄位的右邊）
function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(HEAD); s.setFrozenRows(1); return s; }
  const h = head_(s);
  HEAD.forEach((name, i) => {
    if (h.includes(name)) return;
    const prev = i ? h.indexOf(HEAD[i - 1]) : -1;
    if (prev >= 0) { s.insertColumnAfter(prev + 1); s.getRange(1, prev + 2).setValue(name); h.splice(prev + 1, 0, name); }
    else { s.getRange(1, h.length + 1).setValue(name); h.push(name); }
  });
  return s;
}
// 另外加訂（主辦人加訂、大家共享）的確認紀錄：另一個分頁，一個品項一列
const SHARED_SHEET = '另外加訂確認';
function sharedSheet_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SHARED_SHEET);
  if (!s) { s = ss.insertSheet(SHARED_SHEET); s.appendRow(['品項', '已確認']); s.setFrozenRows(1); }
  return s;
}
function sharedRows_(s) {
  const n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, 2).getValues() : [];
}

function head_(s) {
  const n = s.getLastColumn();
  return n ? s.getRange(1, 1, 1, n).getValues()[0].map(String) : [];
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function parse_(s) { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }
function norm_(s) { return String(s || '').trim().replace(/\s+/g, ' ').slice(0, 40); }
// 避免以 = + - @ 開頭的文字被試算表當成公式
function txt_(s) { s = String(s == null ? '' : s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
// 回傳 { 標題: 欄位索引 }、所有資料列
function table_(s) {
  const h = head_(s), col = {};
  h.forEach((n, i) => { if (!(n in col)) col[n] = i; });
  const n = s.getLastRow() - 1;
  const rows = n > 0 ? s.getRange(2, 1, n, h.length).getValues() : [];
  return { col, rows, width: h.length };
}

// 讀取所有訂單
function doGet() {
  const { col, rows } = table_(sheet_());
  const list = rows.filter(r => r[col['姓名']] !== '').map(r => ({
    name: String(r[col['姓名']]), combo: String(r[col.combo]), picks: parse_(r[col.picks]),
    adds: parse_(r[col.adds]), memo: String(r[col['備註']]), confirmed: r[col['已確認']] !== ''
  }));
  const shared = {};
  sharedRows_(sharedSheet_()).forEach(r => { if (r[0] !== '' && r[1] !== '') shared[String(r[0])] = true; });
  return out_({ ok: true, rows: list, shared });
}

// 送出／更新／取消
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const b = JSON.parse(e.postData.contents);
    const s = sheet_();
    const find = name => { const t = table_(s); return { t, i: t.rows.findIndex(r => String(r[t.col['姓名']]) === name) }; };
    const del = name => { const { i } = find(name); if (i >= 0) s.deleteRow(i + 2); };

    if (b.action === 'delete') { const n = norm_(b.name); if (n) del(n); return out_({ ok: true }); }

    // 主辦人：檢查密碼、勾選／取消「已確認」
    if (b.action === 'auth') return out_({ ok: isAdmin_(b.key) });
    if (b.action === 'confirm') {
      if (!isAdmin_(b.key)) return out_({ ok: false, error: 'key' });
      const { t, i } = find(norm_(b.name));
      if (i < 0) return out_({ ok: false, error: 'notfound' });
      s.getRange(i + 2, t.col['已確認'] + 1).setValue(b.on ? new Date() : '');
      return out_({ ok: true });
    }
    if (b.action === 'confirmShared') {
      if (!isAdmin_(b.key)) return out_({ ok: false, error: 'key' });
      const item = String(b.item || '').slice(0, 100);
      if (!item) return out_({ ok: false, error: 'item' });
      const ss2 = sharedSheet_(), i = sharedRows_(ss2).findIndex(r => String(r[0]) === item);
      if (i >= 0) ss2.getRange(i + 2, 2).setValue(b.on ? new Date() : '');
      else if (b.on) ss2.appendRow([txt_(item), new Date()]);
      return out_({ ok: true });
    }
    if (b.action !== 'save') return out_({ ok: false, error: 'action' });

    const d = b.data || {}, name = norm_(d.name);
    if (!name) return out_({ ok: false, error: 'name' });
    const old = norm_(b.old);
    if (old && old !== name) del(old); // 改了姓名：刪掉舊的那張

    const val = {
      '姓名': txt_(name), '套餐': d.comboName, '套餐內容': d.content, '加點': d.addsText, '飲料': d.drinkText || '',
      '金額': Number(d.amount) || 0, '備註': txt_(String(d.memo || '').slice(0, 200)), '更新時間': new Date(),
      '已確認': '', // 訂單有修改：自動取消主辦人的確認
      combo: d.combo, picks: JSON.stringify(d.picks || {}), adds: JSON.stringify(d.adds || {})
    };
    const { t, i } = find(name);
    const row = i >= 0 ? t.rows[i].slice() : new Array(t.width).fill(''); // 保留你自己加的欄位
    Object.keys(val).forEach(k => { row[t.col[k]] = val[k]; });
    if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else s.appendRow(row);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
