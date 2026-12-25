// 網站配色跟著「下一場」臨打的場館代表色走，規則和報名系統（jiayou-signup 的 applyTheme）一樣：
// 打完一場就換下一場的顏色，停團的跳過，社群接龍的場次也算。
// 換季沒有場次、或抓不到資料時，維持 CSS 裡原本的藍色。
// 只有首頁和使用說明載入這個檔；放在 <head> 裡，上次存的場次可以在畫面出來前先套用。
(() => {
  const API = "https://jiayou-api.es8930309.workers.dev/signup", KEY = "jy_next";
  const VENUES = [["國民", "#456FB7"], ["湖美", "#AE5390"], ["林森", "#27715A"]];
  // 報名系統舊版的預設色，不算團主自己選的顏色
  const OLD = ["#0e6e74", "#ff7a59", "#6fb7b9", "#0b2e31", "#0fb5ae", "#ff6b4a", "#8b7cf6"];
  const root = document.documentElement, meta = document.querySelector("meta[name=theme-color]"), BLUE = meta.content;
  const NAMES = ["main", "main-d", "bg", "blue", "line", "cream", "on-main-soft", "on-main", "on-main-dim"];

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, k) => { const a = rgb(h), b = rgb(t); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const whiteOk = (h) => 1.05 / (lum(h) + .05) >= 4.5;

  function colorOf(s) {
    const c = String(s.color || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(c) && !OLD.includes(c.toLowerCase())) return c;
    return (VENUES.find(([k]) => String(s.venue || s.name || "").includes(k)) || [])[1] || "";
  }
  function apply(c) {
    if (!c) { NAMES.forEach((n) => root.style.removeProperty("--jy-" + n)); meta.content = BLUE; return; }
    for (let i = 0; i < 12 && !whiteOk(c); i++) c = mix(c, "#000000", .08); // 代表色太淺時調深，白字才看得清楚
    const W = "#ffffff", v = { main: c, "main-d": mix(c, "#000000", .22), bg: mix(c, W, .88), blue: mix(c, W, .74), line: mix(c, W, .16),
      cream: mix(c, W, .96), "on-main-soft": "#FFFBF0", "on-main": W, "on-main-dim": "rgba(255,255,255,.95)" };
    NAMES.forEach((n) => root.style.setProperty("--jy-" + n, v[n]));
    meta.content = c;
  }
  let list = [];
  const refresh = () => apply((list.find((s) => s.end > Date.now()) || {}).color);

  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  if (!Array.isArray(list)) list = [];
  refresh();

  const t0 = Date.now();
  fetch(API, { method: "POST", body: JSON.stringify({ fn: "getBoard", args: [] }) }).then((r) => r.json()).then((j) => {
    if (!j.ok) return;
    const next = j.result.sessions.filter((s) => !s.cancelled && s.end > 0).map((s) => ({ end: s.end, color: colorOf(s) })).sort((a, b) => a.end - b.end);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
    if (Date.now() - t0 < 5000) { list = next; refresh(); } // 太慢才回來就下次再換，不要看到一半突然變色
  }).catch(() => {});
  // 頁面開著沒關、隔天再回來看：重新判斷下一場
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
})();
