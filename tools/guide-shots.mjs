// 使用說明（guide/）的手機截圖產生器。名字、帳號、點數全部是示範資料，不會連到正式的報名系統。
// 報名系統改版後重拍：node tools/guide-shots.mjs <jiayou-signup 資料夾> [只拍哪幾張，用逗號分開]
// 需要 playwright、python3 + Pillow（轉 webp）。中文字型用環境變數 FONT_DIR 指到 @fontsource-variable/noto-sans-tc 資料夾，沒給就用系統字型。
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const SIGNUP = path.resolve(process.argv[2] || '../jiayou-signup'), ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const HERE = path.dirname(new URL(import.meta.url).pathname), OUT = path.join(HERE, '../guide/img');
const { loadGas, makeBook } = await import(pathToFileURL(path.join(SIGNUP, 'api/test/fakegas.mjs')));
const RULES = await import(pathToFileURL(path.join(SIGNUP, 'api/src/rules.js')));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gshots-')); fs.mkdirSync(OUT, { recursive: true });

// ---------- 示範資料 ----------
const at = s => Date.parse(s.replace(' ', 'T') + ':00+08:00');
let offset = 0; const now = () => Date.now() + offset, go = s => { offset = at(s) - Date.now(); };
const NAMES = [...'安傑宇晴豪琪翔婷凱雯軒潔'].flatMap(c => ['小' + c, '阿' + c, '大' + c, c + c, c + '哥']);
const ME = '小明', MEMBER = '小美';
const roster = [ME, MEMBER, '小華', '明仔', '阿明'].concat(NAMES).map((n, i) =>
  ['', n, '', '', '', '', '', '', '', '', '', i ? 12 : 45, i ? '12' : '48', '', i ? '3' : '9']);
const mem = (from, n, extra = []) => extra.concat(NAMES.slice(from, from + n));
const [m2, m4, m0] = [mem(0, 23, [MEMBER]), mem(14, 27), mem(30, 19)];
const seasonRows = Array.from({ length: 28 }, (_, i) => ['', m2[i] || '', '', m4[i] || '', '', '', '', m0[i] || '', '']);
const uid = i => 'U' + String(i).padStart(32, '0');
const ALL = roster.map(r => r[1]);
const att = [['12/01', '二', '國民運動中心'], ['12/06', '日', '嘉大林森樂育堂'], ['12/08', '二', '國民運動中心'], ['12/13', '日', '嘉大林森樂育堂'], ['12/15', '二', '國民運動中心'], ['12/22', '二', '國民運動中心'], ['12/24', '四', '湖美羽球館']];
const detail = att.flatMap(([d, w, v], k) => Array.from({ length: 30 }, (_, r) => { const x = Array(14).fill('');
  if (!r) { x[0] = String(k + 1); x[1] = d; x[2] = w; x[9] = v; } if (r === 2) x[1] = ME; if (r === 3 && k === 2) x[1] = ME; return x; }));
const D2 = '2027/01/05', D4 = '2027/01/07', D0 = '2027/01/10';
const book = makeBook({
  報名: [['編號', '時間', '日期', '名字', '類型', '帶的人', '狀態', '裝置', '轉帳末五碼', '取消時間', '臨時取消', '點數卡']],
  報名設定: [Array.from({ length: 15 }, (_, i) => 'h' + i),
    ['二', '國民場', '20~22', '國民運動中心', 47, 180, 7, '00:00', 1, '初階・中階', 6, '嘉義市 國民運動中心', '', '插拍上場', '#456FB7'],
    ['四', '湖美場', '20~22', '湖美羽球館', 39, 180, 7, '00:00', 1, '中階', 5, '嘉義市 湖美羽球館', '', '插拍上場', '#AE5390'],
    ['日', '林森場', '19~21', '嘉大林森樂育堂', 31, 160, 7, '00:00', 1, '初階', 4, '嘉義大學 林森校區 樂育堂', '', '插拍上場', '#27715A'],
    ['轉帳帳號', '（示範）嘉友銀行 000\n帳號 0000-000-00000'], ['開打前幾小時內取消算臨時取消', '1'], ['管理密碼', '9999'], ['本團特色', '新手友善、免費借行動電源、現場收拍穿線'],
    ['季打名單分頁', '2027第一季季打名單'], ['紀念衫：累積參與幾次送', 10], ['聯絡團主', 'https://line.me/R/ti/p/@068dbulf'],
    ['取消規則', '開團前一小時都還能取消臨打。\n若報名臨打後沒取消、也沒來，屬臨時取消，\n第一次勸導，第二次將會停權，\n待補繳場地費100元後恢復權限。'],
    ['工商服務：所有球友都能刊登', '是'], ['工商服務：免審核', '是']].map(r => r.concat(Array(15 - r.length).fill(''))),
  次數統計表: [Array(15).fill(''), Array(15).fill('')].concat(roster), '2027第一季季打名單': [Array(9).fill(''), Array(9).fill('')].concat(seasonRows),
  LINE綁定: [['LINE ID', 'LINE 名稱', '名字', '綁定時間', '停權', '備註', 'Email', '申請恢復']].concat(ALL.map((n, i) => [uid(i), n, n, '', '', '', '', '']),
    [[uid(900), 'Ming', '', '', '', '', '', ''], [uid(901), '小新', '小新', '', '是', '', '', '']]),
  明細: detail,
  系統文字: [['原本文字', '改成'], ['卡片區', '技能區'], ['兌換小禮物', '點數兌換'], ['我的次數', '我的紀錄和點數'], ['報名', '報名臨打'], ['你已報名，臨打第', '已報名，你是臨打第'], ['來嘉友，我為你加油。', '來嘉友 我為你加油'], ['名單只顯示大家在臨打團用的名字。', '--'],
    ['點數不夠的品項是灰色的。送出後點數會先扣掉，團主會在打球時把禮物給你。', '點數不夠的品項是灰色的。送出後點數會先扣掉，便啟動技能或獎品兌換。']],
  行前提醒: [['星期', '行前提醒', '幾小時', '特色'],
    ['二', '🎯提醒等等{日期}.{時間}/{場名}的球友，\n678號場為新手組，234場為無差別格鬥組。\n\n🎯各場邊會放球桶，插球拍排隊上場，\n每人僅可插一隻，不可代插。', 3, '📍國民運動中心 第234678場\n💰臨打180元，適合初階-中下的球友。\n💪初階：678號場（新手友善）\n💪中下：234號場']],
  季打方案: [['星期', '場名', '季別', '季繳次數', '季繳費用', '年繳次數', '年繳費用', '開放'], ['二', '國民場', '2027 Q1', 12, 1700, 51, 6500, '是'], ['日', '林森場', '2027 Q1', 12, 1500, 51, 5800, '是']],
  兌換清單: [['分類', '品項', '說明', '點數'], ['卡片區', '好友分享', '臨打費 -50', 10], ['卡片區', '穿線折價', '穿線費 -50', 10], ['卡片區', '優先劃位', '開團前先卡位', 30], ['獎品區', '示範獎品', '', 60]],
  兌換紀錄: [['時間', '球友', '品項', '點數', '狀態', '備註', '場次', '報名編號']],
  球友好店: [Array(11).fill('h'), ['a1', '小華', uid(2), '示範咖啡館', '咖啡', '手沖咖啡、甜點', '球友 9 折', '電話 0900-000-000｜LINE @demo', '顯示', '', 1], ['a2', '阿明', uid(4), '示範汽車美容', '洗車', '打蠟、鍍膜', '', '電話 0900-000-000', '顯示', '', 2]],
  店內活動: [Array(9).fill('h')],
});
const props = { SIGN_KEY: 'demo', LIFF_ID: 'demo' };
const gas = loadGas(path.join(SIGNUP, 'apps-script/報名_Code.gs'), book, { props, clock: { now } });
const tok = i => gas.run('makeToken_', uid(i));
const act = (i, p) => gas.run('act', Object.assign({ token: tok(i) }, p));
/** 模擬中繼站：getBoard、兌換的回覆多了「可優先劃位的場次」 */
function api(body) {
  const { fn, args = [] } = JSON.parse(body);
  const j = JSON.parse(gas.post(body)); if (!j.ok) return j;
  const ups = t => { if (!t) return undefined; const ts = now(), snap = gas.run('syncPull', { ts, sig: gas.run('sign_', 'sync|' + ts) }); return RULES.upcoming(snap, snap.entries, ts); };
  if (fn === 'getBoard') j.result.upcoming = ups(args[0]);
  if (fn === 'redeem' || fn === 'redeemCancel') { j.result.board = gas.run('getBoard', args[0]); j.result.board.upcoming = ups(args[0]); }
  if (fn === 'act' && j.result.board) j.result.board.upcoming = ups(args[0].token);
  return j;
}

// ---------- 瀏覽器 ----------
const browser = await chromium.launch();
const FONT = process.env.FONT_DIR;
const fontCss = FONT ? ['PingFang TC', 'Noto Sans TC'].map(n => fs.readFileSync(path.join(FONT, 'index.css'), 'utf8').replace(/'Noto Sans TC Variable'/g, `'${n}'`).replace(/url\(\.\/files\//g, 'url(https://demo.local/_font/')).join('\n') : '';
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
let ctx, page;
/** 打開報名頁；user＝第幾位示範球友，null＝還沒登入 */
async function open(user, hash = '', ls = {}) {
  if (ctx) await ctx.close();
  ctx = await browser.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-TW', timezoneId: 'Asia/Taipei' });
  page = await ctx.newPage();
  page.on('pageerror', e => console.log('頁面錯誤', e.message));
  await page.addInitScript(({ off, ls }) => {
    const D = Date; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } };
    Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v));
  }, { off: offset, ls });
  await page.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/signup') {
      const b = r.request().postData(), { fn } = JSON.parse(b);
      return r.fulfill({ json: fn === 'liffLogin' ? { ok: true, result: tok(user) } : api(b) });
    }
    if (/line-scdn/.test(u.host)) return r.fulfill({ contentType: 'text/javascript', body: `window.liff={init:async()=>{},isLoggedIn:()=>${user !== null},isInClient:()=>false,getIDToken:()=>'x',login(){},logout(){}};` });
    if (u.host !== 'demo.local') return r.abort();   // 不連任何真的網站
    if (u.pathname === '/config.js') return r.fulfill({ contentType: 'text/javascript', body: `window.JY_API_URL='https://demo.local/signup';window.JY_BANK_NAME='張Ｏ旗';window.JY_GROUP_URL='https://line.me/';` });
    if (u.pathname.startsWith('/_font/')) return r.fulfill({ path: path.join(FONT, 'files', path.basename(u.pathname)), headers: { 'access-control-allow-origin': '*' } });
    if (u.pathname === '/_event.jpg') return r.fulfill({ path: path.join(HERE, '../img/share-home.jpg') });
    const f = path.join(SIGNUP, 'public', u.pathname === '/' ? 'index.html' : u.pathname);
    return fs.existsSync(f) ? r.fulfill({ path: f, contentType: TYPE[path.extname(f)] || 'text/plain' }) : r.fulfill({ status: 404, body: '' });
  });
  await page.goto('https://demo.local/' + hash);
  if (fontCss) await page.addStyleTag({ content: fontCss });
  await page.waitForFunction(() => !document.querySelector('.loading')); await page.waitForTimeout(700);
}
/** 圈出要按的地方再拍。marks：選擇器，或 [選擇器, 編號]；y：第一個圈放在畫面高度的幾成 */
async function shot(name, marks = [], { y = 0.5, toast = false, top = null } = {}) {
  if (!toast) await page.evaluate(() => { document.querySelector('#toast').className = 'toast'; });
  const L = marks.map(m => Array.isArray(m) ? m : [m, '']).map(([s, n]) => [typeof s === 'string' ? page.locator(s).first() : s, n]);
  if (top !== null) await page.evaluate(t => scrollTo(0, t), top);
  else if (L.length) await L[0][0].evaluate((el, y) => { const r = el.getBoundingClientRect(), box = el.closest('.sheet');
    if (box) { if (box.scrollHeight > box.clientHeight) el.scrollIntoView({ block: 'center' }); } else if (!el.closest('.actionbar')) scrollBy(0, r.top + r.height / 2 - innerHeight * y); }, y);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(450);
  const boxes = []; for (const [l, n] of L) boxes.push({ ...(await l.boundingBox({ timeout: 4000 })), n });
  await page.evaluate(bs => bs.forEach(b => {
    const d = document.createElement('div'); d.className = '_mk'; const p = 5;
    const x = Math.max(3, b.x - p), t = Math.max(3, b.y - p), w = Math.min(innerWidth - 3 - x, b.x + b.width + p - x);
    d.style.cssText = `position:fixed;z-index:99999;left:${x}px;top:${t}px;width:${w}px;height:${b.y + b.height + p - t}px;border:4px solid #E5322D;border-radius:14px;box-shadow:0 0 0 2px #fff,0 4px 14px rgba(0,0,0,.25);pointer-events:none`;
    if (b.n) d.innerHTML = `<b style="position:absolute;left:-15px;top:-19px;min-width:28px;height:28px;border-radius:14px;background:#E5322D;color:#fff;font:700 17px/28px sans-serif;text-align:center;box-shadow:0 0 0 2px #fff">${b.n}</b>`;
    document.body.appendChild(d);
  }), boxes);
  if (!ONLY.length || ONLY.includes(name)) { await page.screenshot({ path: path.join(tmp, name + '.png') }); console.log('✓', name); }
  await page.evaluate(() => document.querySelectorAll('._mk').forEach(x => x.remove()));
}
const btn = (t, root = 'body') => page.locator(`${root} button, ${root} a.btn`).filter({ hasText: t }).first();
const tap = async l => { await (typeof l === 'string' ? page.locator(l).first() : l).click(); await page.waitForTimeout(450); };
const card = i => `.scard >> nth=${i}`;
const sheet = t => btn(t, '.sheet');

// ---------- 一張一張拍 ----------
go('2027-01-04 12:00');
const free = ALL.map((n, i) => i).filter(i => i > 4);
const fill = (d, members, n) => free.filter(i => !members.includes(ALL[i])).slice(0, n).forEach((i, k) => { offset += 60e3; act(i, { action: 'join', date: d }); if (k % 5 === 2) try { act(i, { action: 'pay', date: d, id: book.S['報名'].g.at(-1)[0], last5: String(20000 + i * 137) }); } catch (e) { /* 候補的人還不能回報轉帳 */ } });
fill(D2, m2, 11); fill(D4, m4, 7); fill(D0, m0, 14);
m2.slice(1, 15).forEach((n, k) => act(ALL.indexOf(n), { action: k % 6 === 4 ? 'leave' : 'attend', date: D2 }));

// 第一次使用
await open(null);
await shot('login-1', [btn('用 LINE 登入', '#app')]);
await open(900);
await page.fill('#q', '明'); await shot('login-2', ['#q', page.locator('#sug button').first()], { y: .5 });
await tap(page.locator('#sug button').first()); await shot('login-3', [sheet('對，就是我')]); await tap(sheet('選錯了'));
await page.fill('#q', '小光'); await shot('login-4', [btn('我是新朋友')], { y: .6 });
// 看場次
await open(0);
await shot('list-1', [['.ptabs', 1], [page.locator('.scard .title').first(), 2], [page.locator('.scard .seat').first(), 3], [page.locator('.scard .quick button').first(), 4]], { top: 0 });
await open(0, '#d20270105');
await shot('list-2', [page.locator('table.info a')], { y: .55 });
await shot('list-3', [page.locator('ul.list').first()], { y: .45 });
// 帶三位朋友，再取消其中一位（拍完全部取消，後面的畫面不受影響）
act(0, { action: 'join', date: D2 }); ['小志', '阿德', '小芸'].forEach(f => { offset += 1000; act(0, { action: 'friend', date: D2, friend: f }); });
await open(0, '#d20270105');
await shot('friend-4', [[page.locator('.hint', { hasText: '你帶的朋友' }), 1], [page.locator('.row.between', { hasText: '這場你要付' }).last(), 2]], { top: 0 });
await shot('cancel-1', [btn('取消報名', '#actionbar')], { top: 0 });
await tap(btn('取消報名', '#actionbar')); await page.locator('.sheet label.check', { hasText: '阿德' }).locator('input').check();
await shot('cancel-2', [[page.locator('.sheet label.check', { hasText: '阿德' }), 1], [sheet('取消勾選的'), 2]]);
await tap(sheet('取消勾選的')); await page.waitForTimeout(900);
await shot('cancel-3', [page.locator('.hint', { hasText: '你帶的朋友' }), page.locator('.row.between', { hasText: '這場你要付' }).last()], { top: 0 });
act(0, { action: 'cancel', date: D2, ids: book.S['報名'].g.filter(r => r[7] === uid(0) && r[6] === '報名').map(r => r[0]) });
// 報名臨打
await open(0);
await shot('join-1', [page.locator('.scard .quick button').first()], { top: 0 });
await tap(page.locator('.scard .title').first()); await shot('join-2', ['.actionbar .btn:not(.ghost)'], { top: 0 });
await tap('.actionbar .btn:not(.ghost)'); await page.waitForTimeout(900); await shot('join-3', ['.status.ok'], { top: 0 });
// 帶朋友
await shot('friend-1', [btn('帶朋友', '#actionbar')], { top: 0 });
await tap(btn('帶朋友', '#actionbar')); await page.fill('#fname', '小志'); await shot('friend-2', ['#fname', sheet('送出')]);
await tap(sheet('送出')); await page.waitForTimeout(900);
await shot('friend-3', [page.locator('.row.between', { hasText: '這場你要付' }).last()], { y: .5 });
// 付款
await shot('pay-1', ['.opts'], { y: .45 });
await tap('.opt:has-text("轉帳")'); await page.fill('#last5', '12345'); await shot('pay-2', [['#last5', 1], [btn('下一步'), 2]], { y: .5 });
await tap(btn('下一步')); await page.waitForTimeout(900); await shot('pay-3', [['.copybank', 1], [btn('我轉好了'), 2]], { y: .5 });
await shot('pay-6', [btn('換帳號')], { y: .4 });
await tap(btn('選人')); await page.locator('.sheet label.check').first().locator('input').check(); await shot('pay-7', [[page.locator('.sheet label.check').first(), 1], [sheet('算合計'), 2]]); await tap(sheet('先不要'));
await open(0); await shot('pay-5', [page.locator('.card', { hasText: '轉好了嗎' }).locator('button').first()], { top: 0 });
await open(0, '#d20270105'); await tap(btn('我轉好了')); await page.waitForTimeout(900); await shot('pay-4', [page.locator('.status.ok', { hasText: '已回報轉帳' })], { y: .5 });
// 轉帳後取消：錢留到下一場或退款（拍完不真的取消）
await tap(btn('取消報名', '#actionbar')); await page.locator('.sheet label.check').first().locator('input').check(); await shot('cancel-4', [page.locator('.sheet .opt').first(), page.locator('.sheet .opt').nth(1)]);
await tap(sheet('再想想'));
// 候補
await open(0);
await shot('wait-1', [page.locator('.scard').nth(2).locator('.quick button')], { y: .6 });
await tap(page.locator('.scard').nth(2).locator('.quick button')); await page.waitForTimeout(900);
await tap(page.locator('.scard').nth(2).locator('.title')); await shot('wait-2', ['.status.warn', 'a.linkbtn'], { y: .4 });
await tap('a.linkbtn'); await page.fill('#em', 'ming@example.com'); await shot('wait-3', ['#em', sheet('儲存')]);
await tap(sheet('儲存')); await page.waitForTimeout(500);
const phone = await page.evaluate(() => ({ ...localStorage }));   // 同一支手機記得的資料：再打開時才會跳遞補提醒
{ const s = gas.run('getBoard', tok(0)).sessions.find(x => x.date === D0); for (const e of Array.from(s.inn).slice(0, 3)) act(ALL.indexOf(e.name), { action: 'cancel', date: D0, ids: [e.id] }); }
await open(0, '', phone); await page.evaluate(() => refresh()); await page.waitForTimeout(500); await shot('wait-4', [page.locator('.status.ok', { hasText: '遞補' })], { top: 0 });
// 季打
await open(1, '#d20270105'); await shot('member-1', [[btn('出席', '#actionbar'), 1], [btn('請假', '#actionbar'), 2]], { top: 0 });
await tap(btn('出席', '#actionbar')); await page.waitForTimeout(900); await shot('member-2', ['.status.ok'], { top: 0 });
await tap(btn('請假', '#actionbar')); await page.waitForTimeout(900); await shot('member-3', ['.status.gray'], { top: 0 });
// 季打方案
await open(0, '#season'); await shot('season-1', [btn('報名季繳')], { y: .7 });
await tap(btn('報名季繳')); await shot('season-2', [sheet('確定申請')]);
await tap(sheet('確定申請')); await page.waitForTimeout(600); await shot('season-3', ['.appl .opts'], { y: .5 });
// 我的紀錄和點數
await open(0, '#me'); await shot('me-1', ['.nums'], { y: .35 });
await shot('me-2', ['.att-ms'], { y: .55 });
// 點數兌換
await shot('point-1', [page.locator('.item', { hasText: '優先劃位' })], { y: .55 });
await tap(page.locator('.item', { hasText: '優先劃位' })); await tap('.sheet .opt'); await shot('point-2', [['.sheet .opt', 1], [sheet('確定兌換'), 2]]);
await tap(sheet('確定兌換')); await page.waitForTimeout(700); await shot('point-3', ['.status.ok'], { top: 0 });
await tap(page.locator('.item', { hasText: '好友分享' })); await tap(sheet('再想想'));
act(0, { action: 'join', date: D4 });
await open(0, '#me'); await tap(page.locator('.item', { hasText: '好友分享' })); await tap('.sheet .opt'); await shot('point-4', [['.sheet .opt', 1], [sheet('確定兌換'), 2]]);
await tap(sheet('再想想')); await shot('point-5', [page.locator('ul.rec a.linkbtn').first()], { y: .5 });
// 紀念衫
await page.waitForTimeout(500); await tap('.tags .opt:has-text("L")'); await shot('shirt-1', [['.tags:has(.opt)', 1], [btn('登記尺寸'), 2]], { y: .75 });
// 工商服務
await open(0, '#shops'); await shot('shop-1', ['.sc-acts'], { top: 0 });
await shot('shop-2', [btn('刊登我的店或服務')], { y: .6 });
await tap(btn('刊登我的店或服務')); await page.fill('#sp_title', '小明羽球拍客製'); await page.fill('#sp_cat', '教學'); await page.fill('#sp_deal', '球友免費諮詢一次');
await shot('shop-3', ['#sp_title'], {});
await shot('shop-4', [btn('送出', '.sheet')], {});
// 分享、帳號
await open(0); await shot('share-1', [btn('分享報名系統給朋友')], { y: .4 });
await open(0, '#d20270107'); await tap(btn('分享這場給朋友')); await shot('share-2', [btn('用 LINE 分享', '.sheet')]);
await open(0); await tap('#who button'); await shot('account-1', [sheet('登出這支手機')]);
// 行前提醒、活動圖卡、感謝季、暫停報名
go('2027-01-05 18:30'); await open(0); await shot('brief-1', ['#brief'], { top: 0 });
book.S['店內活動'].g.push(['e1', 'https://demo.local/_event.jpg', '', '2027/01/01', '2027/01/31', 1, '顯示', '', '']); gas.clearCache();
await open(0); await page.waitForSelector('.ev-box', { timeout: 8000 }); await shot('event-1', [['#evClose', 1], ['.ev-no', 2]]);
await open(null, '?page=thanks'); await page.fill('input[type=text]', '小明'); await shot('thanks-1', ['input[type=text]', '#thRes'], { top: 0 });
book.S['店內活動'].g.pop(); gas.clearCache();
await open(901); await page.fill('#ub5', '12345'); await shot('unban-1', ['#ub5', btn('送出')], { top: 0 });
// 候補先付款、加開一面（週二改成 4 面、31 人）
go('2027-01-16 10:00');
Object.assign(book.S['報名設定'].g[1], { 4: 31, 10: 4 });
{
  const D = '2027/01/19', g = free.filter(i => !m2.includes(ALL[i])), join = i => { offset += 1000; act(i, { action: 'join', date: D }); };
  const pay = (i, k) => { offset += 1000; act(i, { action: 'pay', date: D, id: gas.run('getBoard', tok(i)).sessions.find(s => s.date === D).wait.find(e => e.name === ALL[i]).id, last5: String(20000 + k) }); };
  g.slice(0, 8).forEach(join); join(0); g.slice(8, 13).forEach(join); g.slice(8, 11).forEach(pay);
  await open(0, '#d20270119'); await shot('hold-1', [[page.locator('#holdbox .row.between').first(), 1], [btn('我要先付款'), 2]], { y: .35 });
  await tap(btn('我要先付款')); await page.waitForTimeout(900); await shot('hold-2', [['.copybank', 1], [btn('我轉好了'), 2]], { y: .5 });
  await tap(btn('我轉好了')); await page.waitForTimeout(900); await shot('hold-3', [page.locator('#holdbox .status.ok')], { y: .3 });
  g.slice(11, 13).forEach((i, k) => pay(i, k + 50));
  gas.run('adminMoneyAct', '9999', { kind: 'yes', ids: gas.run('adminMoney', '9999').confirm.filter(c => c.date === D).flatMap(c => [...c.ids]) });
  gas.run('adminExtra', '9999', D, 0, 1);
  await open(0, '#d20270119'); await shot('hold-4', [btn('換朋友來')], { y: .55 });
}
await browser.close();
execFileSync('python3', ['-I', '-c', `
import sys,glob,os
from PIL import Image
for f in glob.glob(sys.argv[1]+'/*.png'):
    Image.open(f).convert('RGB').resize((720,1292),Image.LANCZOS).save(os.path.join(sys.argv[2],os.path.basename(f)[:-4]+'.webp'),quality=80,method=6)
`, tmp, OUT]);
fs.rmSync(tmp, { recursive: true });
