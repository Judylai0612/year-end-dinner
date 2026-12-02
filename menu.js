// 共用設定：後端網址、套餐資料、計價。兩個頁面都會載入這個檔案。

// Google Apps Script 網頁應用程式網址
const API='https://script.google.com/macros/s/AKfycbz-twbp4cOCtjc041a3AURKd2JNWWBGGxSi58w8TaLTMB11cGrBl7hNT82Bo1pRwtBfgQ/exec';

// 套餐、必選項目、加點與價格：要改菜單或價格就改這裡
const COMBOS=[
  {id:'duck1',n:'單人烤鴨享吃就點套餐',price:495,d:'片皮烤鴨＋醋溜雲耳，附荷葉餅 6 片、蔥段、大黃瓜絲、甜麵醬',
   groups:[
    {t:'主食選擇',opts:[{n:'蔥餅捲鴨肉',p:70},{n:'老火粥',p:30},{n:'芋香米粉湯',p:30},{n:'享吃米飯',p:0}]},
    {t:'鴨架料理',opts:[{n:'1/4 三杯鴨架',p:70},{n:'1/4 蒜酥鴨架',p:70},{n:'1/4 清鴨架',p:0}]},
    {t:'蔬食選擇',opts:[{n:'甘樹子水蓮',p:0},{n:'清炒高麗菜（辣）',p:0},{n:'瑤柱醬爆蘿蔔糕',p:0}]}
   ],
   adds:[{n:'蔥段',p:20},{n:'大黃瓜絲',p:20},{n:'甜麵醬',p:10},{n:'享吃米飯（單點）',p:20},{n:'手感荷葉餅',p:60}],addMax:12},
  {id:'big1',n:'單人大滿足套餐',price:340,d:'肉食＋時蔬＋主食自由搭配，附醋溜雲耳、碳燻烏梅汁、季節甜點',
   groups:[
    {t:'主食選擇',opts:[{n:'蔥餅捲鴨肉',p:70},{n:'老火粥',p:30},{n:'芋香米粉湯',p:30},{n:'享吃米飯',p:0}]},
    {t:'蔬食選擇',opts:[{n:'甘樹子水蓮',p:0},{n:'清炒高麗菜（辣）',p:0},{n:'瑤柱醬爆蘿蔔糕',p:0}]},
    {t:'肉食選擇',opts:[{n:'金沙海鮮豆腐煲',p:0},{n:'陳釀梅子雞球',p:0},{n:'蒜香椒鹽梅花豬',p:0}]}
   ],
   adds:[],addMax:0}
];

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'TWD '+(n||0).toLocaleString();
const comboOf=id=>COMBOS.find(c=>c.id===id);
const norm=s=>String(s||'').trim().replace(/\s+/g,' ');
function priceOf(comboId,picks,a){const c=comboOf(comboId);if(!c)return 0;let t=c.price||0;
  c.groups.forEach(g=>{const o=g.opts.find(o=>o.n===(picks||{})[g.t]);if(o)t+=o.p});
  c.adds.forEach(o=>t+=(a||{})[o.n]*o.p||0);return t}
function contentOf(r){const c=comboOf(r.combo);return c?[c.n,...c.groups.map(g=>(r.picks||{})[g.t]).filter(Boolean)].join('、'):'—'}
const addsText=a=>Object.entries(a||{}).map(([k,v])=>k+' ×'+v).join('、');

// 記住「我」是誰（存在這台裝置的瀏覽器）
const store={get(){try{return localStorage.getItem('dinner-me')||''}catch(e){return ''}},
  set(v){try{v?localStorage.setItem('dinner-me',v):localStorage.removeItem('dinner-me')}catch(e){}}};

const READY=/^https:\/\/script\.google\.com\//.test(API);
async function fetchRows(){const res=await fetch(API+'?t='+Date.now());const j=await res.json();if(!j.ok)throw new Error('load');return j.rows||[]}
async function post(body){const res=await fetch(API,{method:'POST',body:JSON.stringify(body)});const j=await res.json();if(!j.ok)throw new Error(j.error||'fail');return j}
