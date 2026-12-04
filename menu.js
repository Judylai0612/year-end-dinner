// 共用設定：後端網址、套餐資料、計價。兩個頁面都會載入這個檔案。

// Google Apps Script 網頁應用程式網址
const API='https://script.google.com/macros/s/AKfycbz-twbp4cOCtjc041a3AURKd2JNWWBGGxSi58w8TaLTMB11cGrBl7hNT82Bo1pRwtBfgQ/exec';

// 套餐、必選項目、加點與價格：要改菜單或價格就改這裡
const COMBOS=[
  {id:'duck1',n:'單人烤鴨享吃就點套餐',price:495,img:'images/duck1.jpg?v=20261202c',d:'片皮烤鴨＋醋溜雲耳，附荷葉餅 6 片、蔥段、大黃瓜絲、甜麵醬',
   groups:[
    {t:'主食選擇',opts:[{n:'蔥餅捲鴨肉',p:70},{n:'老火粥',p:30},{n:'芋香米粉湯',p:30},{n:'享吃米飯',p:0}]},
    {t:'鴨架料理',opts:[{n:'1/4 三杯鴨架',p:70},{n:'1/4 蒜酥鴨架',p:70},{n:'1/4 清鴨架',p:0}]},
    {t:'蔬食選擇',opts:[{n:'甘樹子水蓮',p:0},{n:'清炒高麗菜（辣）',p:0},{n:'瑤柱醬爆蘿蔔糕',p:0}]}
   ],
   adds:[{n:'蔥段',p:20},{n:'大黃瓜絲',p:20},{n:'甜麵醬',p:10},{n:'享吃米飯（單點）',p:20},{n:'手感荷葉餅',p:60}],addMax:12},
  {id:'big1',n:'單人大滿足套餐',price:340,img:'images/big1.jpg?v=20261202c',d:'肉食＋時蔬＋主食自由搭配，附醋溜雲耳、碳燻烏梅汁、季節甜點',
   groups:[
    {t:'主食選擇',opts:[{n:'蔥餅捲鴨肉',p:70},{n:'老火粥',p:30},{n:'芋香米粉湯',p:30},{n:'享吃米飯',p:0}]},
    {t:'蔬食選擇',opts:[{n:'甘樹子水蓮',p:0},{n:'清炒高麗菜（辣）',p:0},{n:'瑤柱醬爆蘿蔔糕',p:0}]},
    {t:'肉食選擇',opts:[{n:'金沙海鮮豆腐煲',p:0},{n:'陳釀梅子雞球',p:0},{n:'蒜香椒鹽梅花豬',p:0}]}
   ],
   adds:[],addMax:0}
];

// 每人預算（含餐點、加點、飲料），超過仍可送出，只會提醒
const BUDGET=700;

// 主辦人另外加訂、大家共享的菜（不屬於任何人，不出現在點餐頁，只算進統計頁總金額）
// q：份數
const SHARED=[
  {n:'酸菜芝麻流沙湯圓（8 顆）',p:240,q:1,note:'含花生粉'},
  {n:'椒麻老皮嫩肉',p:280,q:1}
];
const sharedTotal=()=>SHARED.reduce((x,s)=>x+s.p*s.q,0);

// 飲料：一沐日（土城中央店）。每人最多一杯，可不點。
// hot:1 可做熱飲｜sugar:'two' 只有正常甜／五分甜｜sugar:'fixed' 甜度固定｜ice:'fixed' 冰量固定
const SHOP='一沐日・土城中央店';
const DRINKS=[
  {t:'原味茶',items:[{n:'輕香烏龍綠',p:45,hot:1},{n:'糯米香茶',p:45,hot:1},{n:'烏韻紅茶',p:40,hot:1},{n:'炭培烏龍',p:40},{n:'油切蕎麥茶',p:40,hot:1,note:'無咖啡因'},{n:'手採高山青',p:40,hot:1}]},
  {t:'風味茶',items:[{n:'牡丹紅柚',p:70,sugar:'fixed'},{n:'粉粿牡丹紅柚',p:85,sugar:'fixed'},{n:'牡丹高山青',p:60,sugar:'two'},{n:'牡丹蕎麥茶',p:60,hot:1,sugar:'two',note:'無咖啡因'},
    {n:'粉粿牡丹檸檬',p:70,sugar:'two'},{n:'酸梅湯烏龍綠',p:65,sugar:'fixed',ice:'fixed'},{n:'輕檸烏龍綠',p:65},{n:'糯香檸檬茶',p:65,hot:1},{n:'粉粿桂花檸檬',p:70,sugar:'two'},
    {n:'粉粿黑糖檸檬',p:70,sugar:'two'},{n:'荔枝烏龍',p:60},{n:'荔枝蘆薈',p:65,sugar:'fixed',ice:'fixed'},{n:'檸檬紅茶',p:60,hot:1},{n:'檸檬高山青',p:60,hot:1},
    {n:'桂花蕎麥茶',p:60,hot:1,sugar:'two',note:'無咖啡因・推薦半糖'},{n:'虎米Q桃',p:90},{n:'虎蜜荔枝',p:90}]},
  {t:'奶茶',items:[{n:'烏龍綠奶茶',p:60,hot:1},{n:'糯香奶茶',p:60,hot:1},{n:'粉粿黑糖奶茶',p:70,sugar:'two'},{n:'黃金蕎麥奶茶',p:55,hot:1,note:'無咖啡因'},{n:'逮丸奶茶',p:75,hot:1},
    {n:'極黑芝麻奶茶',p:70,hot:1},{n:'烏韻紅奶茶',p:55,hot:1},{n:'烏龍奶茶',p:55,hot:1},{n:'高山青奶茶',p:55,hot:1},{n:'嫩仙草奶茶',p:65}]},
  {t:'芝士奶蓋',items:[{n:'奶蓋烏龍綠',p:75},{n:'奶蓋糯香茶',p:75},{n:'奶蓋烏韻紅',p:70},{n:'奶蓋烏龍茶',p:70},{n:'奶蓋蕎麥茶',p:70,note:'無咖啡因'},{n:'奶蓋高山青',p:70}]},
  {t:'鮮奶茶',items:[{n:'烏龍綠鮮奶茶',p:80,hot:1},{n:'糯香鮮奶茶',p:80,hot:1},{n:'蕎麥鮮奶茶',p:75,hot:1,note:'無咖啡因'},{n:'烏龍鮮奶茶',p:75,hot:1},{n:'烏韻紅鮮奶茶',p:75,hot:1},
    {n:'極黑芝麻鮮奶茶',p:85,hot:1},{n:'粉粿黑糖鮮奶茶',p:85,sugar:'two'},{n:'高山青鮮奶茶',p:75,hot:1}]},
  {t:'冬瓜茶',items:[{n:'冬瓜紅茶',p:50},{n:'冬瓜青茶',p:50},{n:'冬瓜檸檬',p:55,note:'無咖啡因'},{n:'冬瓜仙草蜜',p:55,ice:'fixed'},{n:'冬瓜蕎麥茶',p:50,note:'無咖啡因'},{n:'冬瓜烏龍茶',p:50}]}
];
const ICE=['正常冰','少冰','微冰','去冰','完全去冰'],HOT='熱飲';
const SUGAR=['正常甜','七分甜','五分甜','三分甜','一分糖','無糖'];
// hot:1 的加料才能加在熱飲
const TOPS=[{n:'招牌粉粿',p:15,note:'含微量咖啡因'},{n:'雙粉（粉粿＋粉圓）',p:15,note:'含微量咖啡因'},{n:'蘆薈',p:15},{n:'草仔粿',p:15,hot:1},{n:'琥珀粉圓',p:10,hot:1},{n:'嫩仙草',p:10}];
const FIXED='固定';
const drinkOf=n=>{for(const g of DRINKS)for(const d of g.items)if(d.n===n)return d};
const iceOpts=d=>d.ice==='fixed'?[]:d.hot?[...ICE,HOT]:ICE;
const sugarOpts=d=>d.sugar==='fixed'?[]:d.sugar==='two'?['正常甜','五分甜']:SUGAR;
const topsOf=pk=>String((pk||{})['加料']||'').split('、').filter(Boolean);
function drinkPrice(pk){const d=drinkOf((pk||{})['飲料']);if(!d)return 0;return d.p+topsOf(pk).reduce((x,n)=>x+(TOPS.find(t=>t.n===n)?.p||0),0)}
// 例：烏龍綠奶茶（少冰・五分甜）＋招牌粉粿
function drinkText(pk){pk=pk||{};const d=drinkOf(pk['飲料']);if(!d)return '';
  const spec=[pk['冰量']&&pk['冰量']!==FIXED?pk['冰量']:'',pk['甜度']&&pk['甜度']!==FIXED?pk['甜度']:''].filter(Boolean).join('・');
  const t=topsOf(pk);return d.n+(spec?'（'+spec+'）':'')+(t.length?'＋'+t.join('＋'):'')}

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'TWD '+(n||0).toLocaleString();
const comboOf=id=>COMBOS.find(c=>c.id===id);
const norm=s=>String(s||'').trim().replace(/\s+/g,' ');
function priceOf(comboId,picks,a){const c=comboOf(comboId);if(!c)return 0;let t=c.price||0;
  c.groups.forEach(g=>{const o=g.opts.find(o=>o.n===(picks||{})[g.t]);if(o)t+=o.p});
  c.adds.forEach(o=>t+=(a||{})[o.n]*o.p||0);return t+drinkPrice(picks)}
function contentOf(r){const c=comboOf(r.combo);return c?[c.n,...c.groups.map(g=>(r.picks||{})[g.t]).filter(Boolean)].join('、'):'—'}
const addsText=a=>Object.entries(a||{}).map(([k,v])=>k+' ×'+v).join('、');

// 記住「我」是誰（存在這台裝置的瀏覽器）
const store={get(){try{return localStorage.getItem('dinner-me')||''}catch(e){return ''}},
  set(v){try{v?localStorage.setItem('dinner-me',v):localStorage.removeItem('dinner-me')}catch(e){}}};

const READY=/^https:\/\/script\.google\.com\//.test(API);
async function fetchAll(){const res=await fetch(API+'?t='+Date.now());const j=await res.json();if(!j.ok)throw new Error('load');return {rows:j.rows||[],shared:j.shared||{}}}
async function fetchRows(){return (await fetchAll()).rows}
// 另外加訂的確認以「品項｜份數｜單價」為準：份數或價格改了就要重新確認
const sharedKey=s=>`${s.n}｜${s.q} 份｜${s.p} 元`;
async function post(body){const res=await fetch(API,{method:'POST',body:JSON.stringify(body)});const j=await res.json();if(!j.ok)throw new Error(j.error||'fail');return j}
