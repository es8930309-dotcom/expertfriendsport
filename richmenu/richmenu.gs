/**
 * 嘉友體育｜分頁圖文選單後台（臨打團／球拍穿線／羽技非凡）
 *
 * 圖片和按鈕位置都放在官網的儲存庫（richmenu 資料夾），這支程式按「更新圖文選單」時會自己去抓最新的。
 * 所以以後改版不用再換圖、也不用再貼程式，只要按「圖文選單 → 更新圖文選單」。
 * 要改連結：改「按鈕連結」分頁的黃色欄位，再按一次「更新圖文選單」。
 */

const SHEET_NAME = '按鈕連結';
const FALLBACK_URL = 'https://www.facebook.com/expertfriend.studio/';  // 沒填連結的按鈕先連到 FB 粉專
const DEFAULT_TAB = 'pickup';  // 第一次打開看到哪一頁
const NAME_PREFIX = 'jiayou-tab-';
const CHAT_BAR_TEXT = '嘉友體育選單';
const SOURCE = 'https://raw.githubusercontent.com/es8930309-dotcom/expertfriendsport/main/richmenu/';  // 圖片和版面的來源

const API = 'https://api.line.me/v2/bot';
const API_DATA = 'https://api-data.line.me/v2/bot';

// ===================== 試算表選單 =====================

function onOpen() {
  SpreadsheetApp.getUi().createMenu('圖文選單')
    .addItem('建立後台表格', 'createBackendSheet')
    .addItem('設定 LINE Token', 'setToken')
    .addSeparator()
    .addItem('檢查設定', 'checkSetup')
    .addItem('更新圖文選單', 'setupRichMenus')
    .addSeparator()
    .addItem('移除圖文選單（恢復後台選單）', 'removeRichMenus')
    .addToUi();
}

function createBackendSheet() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, 0);
  syncRows_(sh, loadLayout_());
  refreshStatus_(sh);
  SpreadsheetApp.getUi().alert('後台表格整理好了！要改連結就改黃色欄位，再按「圖文選單 → 更新圖文選單」。');
}

function setToken() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt('設定 LINE Token', '貼上 LINE Developers 裡嘉友體育 Messaging API 的 Channel access token (long-lived)：', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const t = res.getResponseText().trim();
  if (!t) return;
  PropertiesService.getScriptProperties().setProperty('LINE_TOKEN', t);
  ui.alert('Token 已儲存（只存在這支程式裡，不會出現在表格上）。');
}

function checkSetup() {
  const msgs = [];
  try {
    const info = call_('get', API + '/info');
    msgs.push('✅ Token 正常：' + info.displayName + '（' + info.basicId + '）');
  } catch (e) { msgs.push('❌ Token 有問題：' + e.message.slice(0, 120)); }
  let layout = null;
  try {
    layout = loadLayout_();
    layout.tabs.forEach(t => fetchImage_(t.key));
    msgs.push('✅ 版面和三張圖都抓得到');
  } catch (e) { msgs.push('❌ ' + e.message); }
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sh) msgs.push('❌ 還沒建立後台表格');
  else {
    const st = refreshStatus_(sh);
    msgs.push('連結：已填 ' + st.ok + ' 個，未填 ' + st.empty + ' 個（未填的先連到 FB 粉專）' + (st.bad ? '，有 ' + st.bad + ' 個需要修正' : ''));
  }
  SpreadsheetApp.getUi().alert(msgs.join('\n'));
}

// ===================== 建立／更新選單 =====================

function setupRichMenus() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('請先按「圖文選單 → 建立後台表格」');
  const layout = loadLayout_();
  const images = {};
  layout.tabs.forEach(t => { images[t.key] = fetchImage_(t.key); });  // 先確定圖都抓得到，再動線上的選單
  syncRows_(sh, layout);
  const st = refreshStatus_(sh);
  if (st.bad) {
    SpreadsheetApp.getUi().alert('有 ' + st.bad + ' 個連結格式不對（看「狀態」欄），修正後再更新。');
    return;
  }
  const links = {};
  readRows_(sh).forEach(r => { links[r.id] = r.url; });

  const oldIds = listMyMenus_().map(m => m.richMenuId);
  const newIds = {};
  layout.tabs.forEach(tab => {
    const body = {
      size: layout.size, selected: true, name: NAME_PREFIX + tab.key,
      chatBarText: CHAT_BAR_TEXT, areas: buildAreas_(layout, tab.key, links),
    };
    const id = call_('post', API + '/richmenu', body).richMenuId;
    newIds[tab.key] = id;
    uploadImage_(id, images[tab.key]);
    upsertAlias_(aliasOf_(tab.key), id);
  });
  call_('post', API + '/user/all/richmenu/' + newIds[DEFAULT_TAB]);
  oldIds.forEach(id => { try { call_('delete', API + '/richmenu/' + id); } catch (e) {} });

  SpreadsheetApp.getUi().alert('圖文選單更新完成！\n手機重新打開嘉友體育聊天室就會看到（可能要等一兩分鐘）。');
}

function removeRichMenus() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('確定要移除分頁圖文選單，恢復成官方帳號後台的選單嗎？', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  try { call_('delete', API + '/user/all/richmenu'); } catch (e) {}
  ['pickup', 'shop', 'class'].forEach(key => { try { call_('delete', API + '/richmenu/alias/' + aliasOf_(key)); } catch (e) {} });
  listMyMenus_().forEach(m => call_('delete', API + '/richmenu/' + m.richMenuId));
  ui.alert('已移除分頁圖文選單。');
}

// ===================== 內部工具 =====================

/** 從官網儲存庫抓版面設定（按鈕名稱、位置、預設連結）。 */
function loadLayout_() {
  const res = UrlFetchApp.fetch(SOURCE + 'layout.json?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('抓不到版面設定（' + res.getResponseCode() + '），請稍後再試');
  return JSON.parse(res.getContentText('UTF-8'));
}

function fetchImage_(key) {
  const res = UrlFetchApp.fetch(SOURCE + 'richmenu-' + key + '.png?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('抓不到圖片 richmenu-' + key + '.png（' + res.getResponseCode() + '），請稍後再試');
  return res.getBlob();
}

/** 依最新版面重排表格：你填過的連結會保留，新按鈕自動填預設連結，選單上已經沒有的按鈕會拿掉。 */
function syncRows_(sh, layout) {
  const old = {};
  readRows_(sh).forEach(r => { old[r.id] = r.url; });
  const rows = [];
  const add = (group, b) => {
    const keep = old[b.link] && (b.oldUrls || []).indexOf(old[b.link]) < 0;
    rows.push([group, b.label, keep ? old[b.link] : (b.url || ''), '', b.link]);
  };
  layout.tabs.forEach(t => layout.menus[t.key].forEach(b => add(t.label, b)));
  layout.footer.forEach(b => add('底部細條', b));
  sh.clear();
  const header = ['頁籤', '按鈕', '連結（貼網址）', '狀態', '代號（勿改）'];
  sh.getRange(1, 1, 1, 5).setValues([header]).setBackground('#1F4E9E').setFontColor('#FFFFFF').setFontWeight('bold');
  sh.getRange(2, 1, rows.length, 5).setValues(rows);
  sh.getRange(2, 3, rows.length, 1).setBackground('#FFF8DC');
  sh.getRange(2, 5, rows.length, 1).setFontColor('#9AA5B1');
  [90, 160, 460, 200, 90].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setFrozenRows(1);
}

function readRows_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 5).getValues()
    .filter(r => r[4])
    .map((r, i) => ({ row: i + 2, url: String(r[2]).trim(), id: String(r[4]).trim() }));
}

function refreshStatus_(sh) {
  const st = { ok: 0, empty: 0, bad: 0 };
  readRows_(sh).forEach(r => {
    let text, color;
    if (!r.url) { text = '未填（先連到 FB 粉專）'; color = '#F2A93B'; st.empty++; }
    else if (!/^(https?:\/\/|line:\/\/|tel:)/.test(r.url)) { text = '❌ 要用 https:// 開頭'; color = '#D64545'; st.bad++; }
    else if (r.url.length > 1000) { text = '❌ 網址太長'; color = '#D64545'; st.bad++; }
    else if (/script\.google\.com/.test(r.url)) { text = '⚠ 會露出 script.google.com'; color = '#F2A93B'; st.ok++; }
    else { text = '✅ OK'; color = '#2E8B57'; st.ok++; }
    sh.getRange(r.row, 4).setValue(text).setFontColor(color);
  });
  return st;
}

function buildAreas_(layout, key, links) {
  const tabAreas = layout.tabs.map(t => ({
    bounds: t.bounds,
    action: { type: 'richmenuswitch', richMenuAliasId: aliasOf_(t.key), data: 'tab=' + t.key, label: t.label },
  }));
  const linkAreas = layout.menus[key].concat(layout.footer).map(b => ({
    bounds: b.bounds,
    action: { type: 'uri', label: b.label.slice(0, 20), uri: links[b.link] || b.url || FALLBACK_URL },
  }));
  return tabAreas.concat(linkAreas);
}

function aliasOf_(key) { return 'jiayou-' + key; }

function uploadImage_(richMenuId, blob) {
  const res = UrlFetchApp.fetch(API_DATA + '/richmenu/' + richMenuId + '/content', {
    method: 'post', contentType: 'image/png', payload: blob.getBytes(),
    headers: { Authorization: 'Bearer ' + token_() }, muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) throw new Error('上傳圖片失敗：' + res.getContentText());
}

function upsertAlias_(aliasId, richMenuId) {
  try { call_('post', API + '/richmenu/alias', { richMenuAliasId: aliasId, richMenuId: richMenuId }); }
  catch (e) { call_('post', API + '/richmenu/alias/' + aliasId, { richMenuId: richMenuId }); }
}

function listMyMenus_() {
  const res = call_('get', API + '/richmenu/list');
  return (res.richmenus || []).filter(m => (m.name || '').indexOf(NAME_PREFIX) === 0);
}

function token_() {
  const t = PropertiesService.getScriptProperties().getProperty('LINE_TOKEN');
  if (!t) throw new Error('請先按「圖文選單 → 設定 LINE Token」');
  return t;
}

function call_(method, url, body) {
  const opt = { method: method, headers: { Authorization: 'Bearer ' + token_() }, muteHttpExceptions: true };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  const res = UrlFetchApp.fetch(url, opt);
  const code = res.getResponseCode(), text = res.getContentText();
  if (code < 200 || code >= 300) throw new Error(method.toUpperCase() + ' ' + url + ' → ' + code + ' ' + text);
  return text ? JSON.parse(text) : {};
}
