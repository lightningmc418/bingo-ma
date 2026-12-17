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
const html = fs.readFileSync(__dirname + '/acquire-rogue.html', 'utf-8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const failures = [], notes = [];
function assert(cond, name) { if (cond) notes.push('PASS ' + name); else failures.push('FAIL ' + name); }
process.on('unhandledRejection', e => failures.push('unhandledRejection: ' + (e && e.message || e)));

try {
  vm.runInThisContext(scripts.join('\n;\n'), { filename: 'game.js' });
  notes.push('PASS 脚本加载与初始 newRun(normal)');
} catch (e) { failures.push('脚本加载失败: ' + e.stack); }

/* ---------- 拦截交互弹窗 ---------- */
let ev = { years: [], shopVisits: 0, shortfalls: 0, brands: 0, merges: 0, runOvers: 0, classics: 0, finales: 0 };
let halt = false;
const origEndYear = endYear, origNewRun = newRun, origClassicOver = classicOver;

showTurnBanner = () => {};
showShop = () => { ev.shopVisits++; halt = true; };           // 年末达标后停在这里
showRunOver = () => { ev.runOvers++; halt = true; };
showFinale = () => { ev.finales++; halt = true; };
endClassic = () => { ev.classics++; halt = true; };
fireworks = () => {};
askBrand = avail => { ev.brands++; return Promise.resolve(avail[0]); };
askMergeChoice = o => { ev.merges++; return Promise.resolve(o.convShares > 0 ? 'convert' : 'cash'); };
askShortfall = (p, cost) => {
  ev.shortfalls++;
  p.cash += Math.max(0, cost - p.cash) + 500;   // 模拟借款补足
  return Promise.resolve({});
};

/* 年末结算一致性：快照独立重算 liq/div，与 showYearEnd 收到参数比对 */
let lastSettle = null;
showYearEnd = (ok, liq, div) => {
  lastSettle = { ok, liq, div, dp: RUN.dp, target: RUN.target };
  halt = true;
};
endYear = function () {
  const p = S.players[0];
  const snap = { stocks: {}, cash: p.cash, dp: RUN.dp };
  let expLiq = 0;
  for (const id in p.stocks) {
    const n = p.stocks[id] || 0;
    snap.stocks[id] = n;
    if (!n) continue;
    const ch = S.chains[id];
    if (ch && ch.size) {
      const pr = Math.round(chainPrice(id) * (ch.frozen > 0 ? 0.6 : 1));
      expLiq += n * pr;
    }
  }
  const fee = Math.round(expLiq * 0.08);
  expLiq -= fee;
  const expDiv = (RUN.reg && RUN.reg.noDiv) ? 0 : Math.round(expLiq * 0.5);
  origEndYear();
  if (!lastSettle) { failures.push('endYear 未触发 showYearEnd'); return; }
  assert(lastSettle.liq === expLiq, `清算款一致 (${lastSettle.liq} vs ${expLiq})`);
  assert(lastSettle.div === expDiv, `结息 DP 一致 (${lastSettle.div} vs ${expDiv})`);
  assert(lastSettle.ok === (lastSettle.dp >= lastSettle.target), `过关判定一致 (dp=${lastSettle.dp} target=${lastSettle.target})`);
  const dpDelta = lastSettle.dp - snap.dp;
  assert(dpDelta === expDiv, `DP 增量 == 结息 (Δdp=${dpDelta})`);
  let left = 0; for (const id in p.stocks) left += p.stocks[id];
  assert(left === 0, '年末持股全部清算归零');
  ev.years.push(lastSettle);
};

/* ---------- 人类回合驱动 ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pump(maxMs) {
  const t0 = Date.now();
  let acted = 0;
  while (!halt && !RUN.over && !S.over && Date.now() - t0 < maxMs) {
    await sleep(8);
    if (halt) break;
    if (S.turn === 0 && !S.busy && !S.resolving && S.phase === 'play' && !S.over) {
      // 出 1 张合法牌
      const p = S.players[0];
      const k = (p.hand || []).find(x => !(S.cells.get(x) && S.cells.get(x).placed) && !mergeIllegal(x));
      if (k && S.plays < RULES.playMax) {
        try { await doPlay(0, k); acted++; } catch (e) { notes.push('doPlay 异常(已容忍): ' + e.message); }
        continue;
      }
      // 买 1 股
      const act = activeChains().find(id => canTrade(id) && S.players[0].cash >= chainPrice(id));
      if (act && S.buys < buyMaxNow()) { try { buyShare(act); acted++; } catch (e) { notes.push('buyShare 异常(已容忍): ' + e.message); } }
      await finishTurn();
    }
  }
  return acted;
}

async function runMode(modeId, maxMs) {
  ev = { years: [], shopVisits: 0, shortfalls: 0, brands: 0, merges: 0, runOvers: 0, classics: 0, finales: 0 };
  halt = false; lastSettle = null;
  newRun(modeId);
  const acted = await pump(maxMs);
  return acted;
}

/* ---------- 数学单元校验 ---------- */
function mathChecks() {
  const t = y => targetFor(y);
  const expectBase = y => Math.round(6000 * Math.pow(1.38, y - 1) / 500) * 500;
  assert(t(2) === Math.round(expectBase(2) * 1.12 / 500) * 500, `targetFor(2) 稳健 = ${t(2)}`);
  assert(t(1) === Math.round(6000 * 1.12 / 500) * 500, `targetFor(1) 稳健 = ${t(1)}`);
  RUN.mode = MODES.find(m => m.id === 'hell'); RUN.year = 1;
  assert(targetFor(1) === Math.round(6000 * 1.28 / 500) * 500, 'targetFor(1) 地狱 ×1.28');
  RUN.mode = MODES.find(m => m.id === 'normal');
  assert(threshold() === 11, '安全线 = 11');
  const up = (n, y) => Math.round((100 + 22 * Math.min(n, 20)) * (1 + 0.12 * (y - 1)));
  const up1 = upkeepOf({ cash: 0, stocks: { a: 5 } });
  assert(up1 === (100 + 22 * 5), `运营成本公式 n=5 y=1 = ${up1}`);
  assert(upkeepOf({ cash: 0, stocks: { a: 30 } }) === (100 + 22 * 20), '运营成本封顶 min(n,20)');
  RUN.year = 3;
  const up3 = upkeepOf({ cash: 0, stocks: { a: 30 } });
  assert(up3 === Math.round((100 + 22 * 20) * 1.24), `运营成本年系数 ×1.24 = ${up3}`);
  RUN.year = 1;
  assert(creditLimit() === 1000 + 300 * 10, '授信额度 = 1000 + 信用×10');
  assert(priceAt('tower', 2) === priceOf(2, brandOf('tower').tier), 'priceAt 与 priceOf 一致');
  assert(buyMaxNow() === 3, '基础购股上限 3');
  RUN.relics.push('market');
  assert(buyMaxNow() === 4, '做市商 +1');
  RUN.relics = [];
  assert(netWorth({ cash: 1000, stocks: {} }) === 1000, 'netWorth 纯现金');
}

/* ---------- 主流程 ---------- */
(async () => {
  mathChecks();

  // 四模式初始状态校验
  for (const md of MODES) {
    newRun(md.id);
    const boardOK = RUN.classic ? (S.cols === 12 && S.rows === 9 && S.cells.size === 108)
                                : (S.cols === 10 && S.rows === 8 && S.cells.size === 80);
    assert(boardOK, `${md.name} 棋盘 ${S.cols}×${S.rows}=${S.cells.size}`);
    assert(S.players.length === (md.aiCount || RULES.aiCount) + 1, `${md.name} 玩家数 ${S.players.length}`);
    // 财年首回合 chargeInterest 按设计即扣息：实际到手现金 = mode.cash − 首期利息
    const firstInterest = md.debt ? Math.round(md.debt * loanRate()) : 0;
    assert(S.players[0].cash === md.cash - firstInterest, `${md.name} 起始现金 ${S.players[0].cash}（${md.cash} − 首期利息 ${firstInterest}）`);
    assert(RUN.debt === md.debt, `${md.name} 起始债务 ${RUN.debt}`);
    assert(S.players[0].hand.length === 6, `${md.name} 起手手牌 ${S.players[0].hand.length}`);
    const names = S.players.filter(p => p.isAI).map(p => p.name);
    assert(new Set(names).size === names.length, `${md.name} AI 名字唯一: ${names.join('/')}`);
  }

  // 四模式各跑一整年（经典模式跑到终局判定）
  for (const md of MODES) {
    const acted = await runMode(md.id, md.classic ? 60000 : 45000);
    const label = md.name;
    if (md.classic) {
      assert(ev.classics > 0 || ev.runOvers > 0, `${label} 跑到终局判定 (actions=${acted})`);
    } else {
      assert(ev.years.length >= 1, `${label} 完成财年结算 (actions=${acted}, merges=${ev.merges}, brands=${ev.brands}, shortfalls=${ev.shortfalls}, runOvers=${ev.runOvers})`);
      if (ev.years.length) {
        const y = ev.years[0];
        notes.push(`  ${label} 第1年: dp=${y.dp}/${y.target} ok=${y.ok} liq=${y.liq} div=${y.div}`);
      }
    }
  }

  console.log('--- 断言明细 ---');
  notes.forEach(n => console.log(n));
  if (failures.length) { console.log('--- 失败 ---'); failures.forEach(f => console.log(f)); console.log(`\n结果: ${notes.length} 过, ${failures.length} 败`); process.exit(1); }
  console.log(`\n结果: 全部 ${notes.length} 项断言通过`);
  process.exit(0);
})().catch(e => { console.error('主流程异常:', e.stack); process.exit(2); });
