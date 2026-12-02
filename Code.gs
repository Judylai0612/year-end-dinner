// 年末聚餐訂餐 — Google Apps Script 後端
// 訂單存在這個試算表的「訂單」工作表，一個姓名一列。
// 要刪單：直接在試算表刪掉那一列。

const SHEET = '訂單';
const HEAD = ['姓名', '套餐', '套餐內容', '加點', '金額', '備註', '更新時間', 'combo', 'picks', 'adds'];

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(HEAD); s.setFrozenRows(1); }
  return s;
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function parse_(s) { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }
function norm_(s) { return String(s || '').trim().replace(/\s+/g, ' ').slice(0, 40); }
// 避免以 = + - @ 開頭的文字被試算表當成公式
function txt_(s) { s = String(s == null ? '' : s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function names_(s) {
  const n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
}

// 讀取所有訂單
function doGet() {
  const v = sheet_().getDataRange().getValues();
  v.shift();
  const rows = v.filter(r => r[0] !== '').map(r => ({
    name: String(r[0]), combo: String(r[7]), picks: parse_(r[8]), adds: parse_(r[9]), memo: String(r[5])
  }));
  return out_({ ok: true, rows });
}

// 送出／更新／取消
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const b = JSON.parse(e.postData.contents);
    const s = sheet_();
    const del = name => { const i = names_(s).indexOf(name); if (i >= 0) s.deleteRow(i + 2); };

    if (b.action === 'delete') { const n = norm_(b.name); if (n) del(n); return out_({ ok: true }); }
    if (b.action !== 'save') return out_({ ok: false, error: 'action' });

    const d = b.data || {}, name = norm_(d.name);
    if (!name) return out_({ ok: false, error: 'name' });
    const old = norm_(b.old);
    if (old && old !== name) del(old); // 改了姓名：刪掉舊的那張

    const row = [txt_(name), d.comboName, d.content, d.addsText, Number(d.amount) || 0,
      txt_(String(d.memo || '').slice(0, 200)), new Date(), d.combo,
      JSON.stringify(d.picks || {}), JSON.stringify(d.adds || {})];
    const i = names_(s).indexOf(name);
    if (i >= 0) s.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else s.appendRow(row);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
