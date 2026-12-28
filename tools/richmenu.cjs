// 嘉友體育 LINE 圖文選單：一份設定同時產生三張圖和按鈕位置（layout.json）
// 用法：npm i @fontsource-variable/noto-sans-tc playwright && node tools/richmenu.cjs，再把 out/ 的檔案複製到 richmenu/
const fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PW||'playwright');
const W=2500,H=1686,TAB=250,FOOT=130,X=50,G=40,Y=300,COL=1180,RX=X+COL+G,HALF=570;
const RH=[379,379,378],RY=[Y,Y+RH[0]+G,Y+RH[0]+RH[1]+2*G];
const C={main:'#1F4E9E',accent:'#F5B700',ink:'#0F2747',bg:'#EAF1FB',sub:'#40557A',line:'#BFCFE8'};
const TABS=[['pickup','臨打團'],['shop','球拍穿線'],['class','羽技非凡']];
const SITE='https://es8930309-dotcom.github.io/expertfriendsport/',LIFF='https://liff.line.me/2012739737-pAAqKAQy';
const FOOTER=[['FB 粉專','FB_URL','https://www.facebook.com/expertfriend.studio/'],['Instagram','IG_URL','https://www.instagram.com/expertfriendsport/']];
// 按了開官方 LINE 對話並帶入問題，客人自己按送出。字裡不要有「穿線」「羽技非凡」「我想學球」，機器人會搶著自動回覆
const ASK=t=>'https://line.me/R/oaMessage/%40068dbulf/?'+encodeURIComponent(t);
// 「我的穿線紀錄」：穿線系統測好後用 READY=1 重新出圖，會換掉「準備中」並接上機器人（送出的字是「穿線紀錄」，機器人認得）
const READY=process.env.READY==='1',RECORD='https://line.me/R/oaMessage/@068dbulf/?'+encodeURIComponent('穿線紀錄');
// 按鈕：[列, 位置(full/left/right 在右欄，bl/br 在左欄), 標題, 說明, 代號, 預設連結, 是否主按鈕]
const BTN={
 pickup:[[0,'full','我要報名','新手友善，一個人來也 OK','PICKUP_SIGNUP_URL',LIFF,1],
  [1,'full','點數查詢','出席次數，集點換獎品','PICKUP_POINTS_URL',LIFF+'/#me'],
  [2,'left','使用說明','第一次報名','GUIDE_URL','https://young-firefly-a83f.es8930309.workers.dev/guide/'],
  [2,'right','加入社群','認識球友','GROUP_URL','https://line.me/ti/g2/DyYnVEUDjqScigd3GAyp1igq85YEFya1IDSoTA']],
 shop:[[0,'full','送拍問我','私訊我，當天～2 天可取件','DROP_GUIDE_URL',ASK('你好，我想送拍，請問怎麼送？'),1],
  [1,'left','磅數問我','拉幾磅好','TENSION_URL',ASK('你好，我想問磅數，不知道拉幾磅適合我。')],
  [1,'right','穿線圖解','一步步看','PATTERNS_URL',SITE+'patterns/'],
  [2,'full','球線配色模擬','穿線前，先看顏色搭不搭','STRING_COLOR_URL',SITE+'string-color/'],
  [2,'bl','地圖','導航','SHOP_MAP_URL','https://share.google/rhfQOkPwWE4VSvul5'],
  [2,'br','我的穿線紀錄',READY?'每次的磅數、線種':'準備中','STRING_RECORD_URL',READY?RECORD:'']],
 class:[[0,'full','上課問我','私訊我，第一次可以先臨繳','FAQ_URL',ASK('你好，我想上課，請問怎麼報名？'),1],
  [1,'left','成人班','加入群組','ADULT_GROUP_URL',''],[1,'right','兒童班','加入群組','KIDS_GROUP_URL',''],
  [2,'full','堂數查詢','剩幾堂、有幾點','CLASS_QUERY_URL','https://reurl.cc/QNyK8q']]};
// 表格裡如果還是這些舊網址，更新時自動換成新的
const OLD={GUIDE_URL:[SITE+'guide/'],DROP_GUIDE_URL:[SITE+'stringing.html'],TENSION_URL:[SITE+'stringing.html#tension'],FAQ_URL:[SITE+'lessons/'],
 STRING_RECORD_URL:READY?['https://drive.google.com/file/d/1qGdU-QTEDkxYr5W7PUHSol3jBjjDqfFP/view?usp=sharing']:[],PICKUP_POINTS_URL:['https://young-firefly-a83f.es8930309.workers.dev/?liff.referrer=https%3A%2F%2Fwww.google.com%2F#me']};
const ses=(d,c,n,p,t,l,v)=>`<div class="ses"><b class="day" style="background:${c}">${d}</b><div class="sx"><div class="l1"><b style="color:${c}">${n}</b><b>${p}<small> 元</small></b></div><div>${t}　${l}</div><div class="g">${v}</div></div></div>`;
const BOARD={
 pickup:`<h1>場次一覽</h1>${ses('週二','#456FB7','國民場',180,'20:00–22:00','初階・中階','國民運動中心')}${ses('週四','#AE5390','湖美場',180,'20:00–22:00','中階','湖美羽球館')}${ses('週日','#27715A','林森場',160,'19:00–21:00','初階','嘉大林森樂育堂')}`,
 shop:`<h1>店面資訊</h1><div class="kv"><i>地址</i><div>嘉義市青年街27號</div></div><div class="kv"><i>營業</i><div>週一到週五　12:30–19:30<br>週日　12:30–18:30<br>週六公休</div></div><div class="kv"><i>電話</i><div>05-236-9008</div></div>`,
 class:`<h1>上課時間</h1><div class="tm"><b>週六</b><s></s><u>13:00–15:00</u><b>週日</b><u>10:00–12:00</u><u>13:00–15:00</u></div><p>時段自由選，在嘉大林森樂育堂</p><h1 class="r">課程方案</h1><div class="pl"><div><span>月繳 4 堂</span><b>2,400<small> 元</small></b></div><div><span>臨繳 1 堂</span><b>700<small> 元</small></b></div></div><p>月繳送 1 點，集滿 5 點<br>換 1,200 元嘉友體育購物金</p>`};
const box=(r,p)=>{const y=RY[r],height=RH[r];return p==='bl'||p==='br'?{x:p==='bl'?X:X+360+G,y,width:p==='bl'?360:780,height}:p==='full'?{x:RX,y,width:COL,height}:{x:p==='left'?RX:RX+HALF+G,y,width:HALF,height}};
const third=i=>({x:i*833,width:i===2?834:833});
const half=i=>({x:i*W/2,width:W/2});
const fdir=path.dirname(require.resolve('@fontsource-variable/noto-sans-tc/package.json'));
const css=fs.readFileSync(fdir+'/index.css','utf8').replace(/url\(\.\//g,`url(file://${fdir}/`);
const style=`*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${C.bg};color:${C.ink};font:500 72px/1.32 'Noto Sans TC Variable';position:relative;overflow:hidden}
b,h1{font-weight:800}i,u,s{font-style:normal;text-decoration:none}small{font-size:72px;font-weight:700}
.bar,.foot{position:absolute;left:0;width:100%;display:flex}.bar{top:0;height:${TAB}px;background:${C.main}}.bar div,.foot div{display:flex;align-items:center;justify-content:center}
.bar div{font-size:112px;font-weight:700;color:#fff}.bar .on{background:${C.bg};color:${C.main};font-weight:800}
.bar div+div:not(.on):not(.on+div),.foot div+div{box-shadow:inset 3px 0 rgba(255,255,255,.3)}
.foot{bottom:0;height:${FOOT}px;background:${C.ink};color:#fff;font-weight:700}
.btn{position:absolute;background:#fff;border-radius:28px;padding:0 0 0 72px;display:flex;flex-direction:column;justify-content:center;color:${C.sub};white-space:nowrap}
.btn b{font-size:112px;line-height:1.25;color:${C.ink}}.btn.h{padding-left:56px}.btn.p{background:${C.accent};color:${C.ink}}
.btn::after{content:'';position:absolute;right:64px;top:50%;width:34px;height:34px;border:solid ${C.main};border-width:11px 11px 0 0;transform:translateY(-50%) rotate(45deg)}.btn.h::after{right:52px;top:auto;bottom:88px;transform:rotate(45deg)}.btn.p::after{border-color:${C.ink}}
.board{position:absolute;left:${X}px;top:${Y}px;width:${COL}px;height:1216px;padding:0 40px 0 30px}
h1{font-size:112px;line-height:1.2;color:${C.main}}.g{color:${C.sub}}
.ses{display:flex;gap:44px;border-top:4px solid ${C.line};padding-top:20px;height:354px}.ses:first-of-type{margin-top:20px}.day{width:200px;height:134px;margin-top:6px;border-radius:20px;color:#fff;font-size:80px;display:flex;align-items:center;justify-content:center;flex:none}
.sx{flex:1}.l1{display:flex;justify-content:space-between;font-size:112px;line-height:1.1}
.kv{display:flex;border-top:4px solid ${C.line};padding:22px 0;gap:44px}.kv:first-of-type{margin-top:22px}.kv i{color:${C.main};font-weight:800;flex:none}.kv div{font-weight:700}
.tm{display:grid;grid-template-columns:170px 1fr 1fr;gap:18px;align-items:center;margin:16px 0 14px}.tm b{color:${C.main}}.tm u{background:${C.main};color:#fff;font-weight:700;border-radius:16px;text-align:center;height:112px;line-height:108px}.tm s{height:112px;border-radius:16px;border:4px solid ${C.line}}
.r{border-top:4px solid ${C.line};margin-top:26px;padding-top:20px}.pl{display:grid;grid-template-columns:1fr 1fr;margin:6px 0 12px}.pl span{display:block;font-weight:700}.pl b{font-size:128px;line-height:1.15}
`;
const page=k=>`<!doctype html><meta charset=utf-8><style>${css}${style}</style><div class=bar>${TABS.map((t,i)=>`<div class="${t[0]===k?'on':''}" style="width:${third(i).width}px">${t[1]}</div>`).join('')}</div><div class=board>${BOARD[k]}</div>${BTN[k].map(b=>{const q=box(b[0],b[1]);return `<div class="btn ${b[6]?'p':''} ${b[1]!=='full'?'h':''}" style="left:${q.x}px;top:${q.y}px;width:${q.width}px;height:${q.height}px"><b>${b[2]}</b><span>${b[3]}</span></div>`}).join('')}<div class=foot>${FOOTER.map((f,i)=>`<div style="width:${half(i).width}px">${f[0]}</div>`).join('')}</div>`;
const layout={size:{width:W,height:H},tabs:TABS.map((t,i)=>({key:t[0],label:t[1],bounds:{x:third(i).x,y:0,width:third(i).width,height:TAB}})),
 menus:Object.fromEntries(Object.entries(BTN).map(([k,v])=>[k,v.map(b=>({label:b[2],link:b[4],url:b[5],...(OLD[b[4]]?{oldUrls:OLD[b[4]]}:{}),bounds:box(b[0],b[1])}))])),
 footer:FOOTER.map((f,i)=>({label:f[0],link:f[1],url:f[2],bounds:{x:half(i).x,y:H-FOOT,width:half(i).width,height:FOOT}}))};
(async()=>{fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/layout.json',JSON.stringify(layout,null,1));
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});const p=await b.newPage({viewport:{width:W,height:H}});
 for(const [k] of TABS){fs.writeFileSync('out/_t.html',page(k));await p.goto('file://'+path.resolve('out/_t.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  const bad=await p.evaluate(()=>{const o=[];document.querySelectorAll('.btn').forEach(e=>[...e.children].forEach(c=>{const r=document.createRange();r.selectNodeContents(c);if(r.getBoundingClientRect().right>e.getBoundingClientRect().right-40)o.push(c.textContent)}));const B=document.querySelector('.board'),l=B.lastElementChild.getBoundingClientRect();return {over:o,boardBottom:l.bottom,w:B.scrollWidth}});
  console.log(k,JSON.stringify(bad));await p.screenshot({path:`out/richmenu-${k}.png`})}
 await b.close();fs.unlinkSync('out/_t.html')})();
