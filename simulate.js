/* 引擎冒烟测试桩：mock DOM + 四模式自动跑 + 年末结算一致性校验 */
'use strict';
const fs = require('fs');
const vm = require('vm');

/* ---------- 万能元素桩 ---------- */
class E {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this._text = '';
    this._html = '';
    this.style = new Proxy({ setProperty() {}, removeProperty() {} }, {
      get: (t, p) => (p in t ? t[p] : ''),
      set: (t, p, v) => { t[p] = v; return true; }
    });
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this._q = {};
  }
  get clientWidth() { return 1280; }
  get clientHeight() { return 900; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { if (c && c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  prepend(c) { if (!c) return; if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.unshift(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  querySelector(sel) { if (!this._q[sel]) { const e = new E('div'); e.parentNode = this; this._q[sel] = e; } return this._q[sel]; }
  querySelectorAll(sel) { return this.children.filter(c => sel && sel.split(/[.#\[]/)[1] ? (sel.startsWith('.') ? c.classList && c._cls === sel.slice(1) : true) : false); }
  addEventListener() {}
  removeEventListener() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200 }; }
  scrollIntoView() {}
  focus() {}
  click() { if (this.onclick) this.onclick({ preventDefault() {}, stopPropagation() {} }); }
  setAttribute() {}
  getAttribute() { return null; }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; this._q = {}; }
  getContext() { return ctxStub; }
}

const ctxStub = new Proxy({}, {
  get(t, p) {
    if (p === 'measureText') return () => ({ width: 10 });
    if (p === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
    if (p in t) return t[p];
    return t[p] = () => {};
  },
  set(t, p, v) { t[p] = v; return true; }
});

/* ---------- 文档桩 ---------- */
const docStub = new E('#document');
docStub.body = new E('body');
docStub.documentElement = new E('html');
const byIdCache = {};
Object.assign(docStub, {
  createElement: tag => new E(tag),
  createTextNode: t => ({ nodeValue: t, parentNode: null }),
  getElementById(id) { if (!byIdCache[id]) byIdCache[id] = new E('div'); return byIdCache[id]; },
  querySelector(sel) { return E.prototype.querySelector.call(docStub, sel); },
  querySelectorAll() { return []; },
  addEventListener() {},
  removeEventListener() {},
  body: docStub.body,
  documentElement: docStub.documentElement,
  activeElement: new E('div'),
  fullscreenElement: null,
  exitFullscreen() {},
});
docStub.body.appendChild = E.prototype.appendChild.bind(docStub.body);
docStub.body.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };

/* ---------- 全局环境 ---------- */
G_setup();
function G_setup() {
  const _st = setTimeout.bind(global);
  globalThis.setTimeout = (fn, ms, ...a) => _st(fn, 0, ...a);
  globalThis.clearTimeout = clearTimeout;
  const _iv = setInterval;
  globalThis.setInterval = (fn, ms, ...a) => _iv(fn, 500, ...a);
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document = docStub;
  globalThis.window = globalThis;
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 900;
  globalThis.devicePixelRatio = 1;
  try { Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'smoke', language: 'zh' }, configurable: true }); } catch (e) {}
  globalThis.location = { href: 'file:///smoke', search: '', hash: '', reload() {} };
  globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } };
  globalThis.matchMedia = () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {} });
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '', width: '100px', height: '100px' });
  globalThis.ResizeObserver = undefined;
  globalThis.alert = () => {};
  globalThis.confirm = () => true;
  globalThis.performance = globalThis.performance || { now: () => Date.now() };
}

/* ---------- 载入游戏脚本 ---------- */
const [file,count,out,offset]=process.argv.slice(2);
const html=fs.readFileSync(file,'utf8');
const code=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n;\n');
const main=async function(){const [file,count,out,offset]=process.argv.slice(2);
 const originalSF=askShortfall;
 let result,policy,rows,paid,shorts;
 globalThis.setTimeout=(fn,ms)=>{if(String(fn).includes('[native code]'))queueMicrotask(fn);return 1};
 renderAll=buildBoard=paintBoard=scrollCellIntoView=spawnRing=addLog=toast=chime=showTurnBanner=unlock=recordH=()=>{};
 showYearEnd=ok=>result=ok?'pass':'target';
 showRunOver=()=>result='bankrupt';showFinale=()=>result='early';wonH=()=>result='eight';
 askBrand=async ids=>ids[0];
 askMergeChoice=async o=>policy===1&&o.convShares&&FH().cash>1800?'convert':'cash';
 askShortfall=(p,cost)=>{shorts++;const r=originalSF(p,cost);document.body.lastChild.firstChild.querySelector('#sfArrears').click();return r};
 function human(){
 const p=FH(),hand=p.hand.filter(k=>!mergeIllegal(k)&&!S.cells.get(k).placed);
 let best,high=-Infinity;
 for(const k of hand){
 const a=analyze(k),mine=a.adj.reduce((s,id)=>s+(p.stocks[id]||0),0);
 let score=a.adj.length>1?40+mine*25:a.adj.length?25+mine*4:a.group.length>1?52:hand.some(q=>neighbors(k).includes(q))?36:1;
 if(policy===2)score=a.adj.length>1?100:score;
 if(policy===0)score=0;
 if(score>high){best=k;high=score}
 }
 return best
 }
 async function play(){
 const p=FH(),o=RUN.orders[0];
 if(policy!==0&&o&&!o.taken&&p.cash>800){const w=new E();orderBar(w);w.firstChild.click();document.querySelector('#signE').click();document.body.lastChild.remove()}
 while(S.plays<RULES.playMax){const k=human();if(!k)break;await humanPlace(k);if(!S.cells.get(k).placed)throw Error('placement')}
 S.phase='buy';
 const reserve=policy===0?300:policy===1?upkeepOf(p)+interestDue():0;
 if(RUN.debt&&p.cash>5500)repayAmt(p.cash-3500);
 for(let j=0;j<buyMaxNow();j++){
 const choices=activeChains().filter(id=>canTrade(id)&&S.chains[id].issued<RULES.shareCap&&priceH(id)<=p.cash-reserve);
 if(!choices.length||p.squeeze>1)break;
 const rank=id=>{const n=p.stocks[id]||0,c=S.chains[id];return policy===0?-chainPrice(id):policy===1?c.size*3+n*2:(c.safe?-60:0)-c.size*2+(n<3?n*4:-10)};
 choices.sort((a,b)=>rank(b)-rank(a));buyShare(choices[0])
 }
 await finishTurn()
 }
 function shop(){
 routesH();
 const paths=RUN.h.routes.map(x=>x[0]);
 const key=FH().cash<1800?(paths.find(x=>['bank','fund'].includes(x))||'shop'):'shop';
 document.body.lastChild.buttons.find(b=>b.dataset.route===key).click();
 if(key!=='shop')return;
 const m=document.body.lastChild.firstChild;
 for(let j=0;j<2&&RUN.relics.length<5;j++){
 let best=-1,max=-999;
 RUN.h.shop.ids.forEach((id,i)=>{const r=RELIC_MAP[id];if(FH().cash<Math.round(relicPrice(r)*(1+.6*j))+500)return;
 const val=['mirror','premium','lobby','shortsell','parachute','market','cashH'].includes(id)?8:r.when?4:r.rarity==='legend'?5:2;
 if(val>max){max=val;best=i}});
 if(best<0)break;m.querySelector('#shopGrid').children[best].click()
 }
 m.querySelector('#skipShop').click()
 }
 const modal=deskModal;
 deskModal=(title,body)=>{const v=modal(title,body);if(title.includes('下一站')){v.buttons=RUN.h.routes.map(([route])=>{const b=new E();b.dataset.route=route;return b});v.querySelectorAll=()=>v.buttons}return v};
 const f=fs.openSync(out,'w');
 for(let i=0;i<Number(count);i++)for(const mode of ['rookie','normal','debt','hell']){
 const seed=((+offset||0)+Math.imul(i+1,2654435761))>>>0,h=planH(seed);policy=i%3;
 h.trait=sampleH(traitsH(),3,h)[0];rows=[];shorts=0;result='';
 newRun(mode,1,null,h);
 for(let guard=0;guard<600;guard++){
 if(RUN.finale&&!result)triggerFinale();
 if(result){
 rows.push([RUN.year,RUN.dp,RUN.target,result,FH().cash,RUN.debt,myNet(),RUN.reg?.id||'-',S.players.filter(p=>p.bankrupt).length,RUN.relics.join('|'),shorts]);
 if(result!=='pass')break;
 result='';shorts=0;shop();continue
 }
 if(CP().isAI)await aiTurn(CP());else await play();
 }
 if(!result||result==='pass')throw Error('incomplete');
 fs.writeSync(f,JSON.stringify({mode,seed,policy,trait:h.trait.id,rows})+'\n');
 document.body.children=[]
 }
 fs.closeSync(f);console.log(out,'done')
};
new Function('fs','E',code+'\n;return ('+main.toString()+')()')(fs,E).catch(e=>{console.error(e);process.exitCode=1})
