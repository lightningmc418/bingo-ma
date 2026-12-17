/* Mod 系统专项测试（jsdom）：文件夹嵌入/补丁/复位 */
const fs = require('fs');
const { JSDOM } = require('jsdom');
let html = fs.readFileSync('acquire-rogue.html', 'utf-8');
html = html.replace('</body>', `<script>window.__G = {
  get S(){return S}, get RUN(){return RUN}, get RULES(){return RULES},
  get pendingMod(){return PENDING_MOD}, set pendingMod(v){ PENDING_MOD = v },
  get userMods(){return USER_MODS}, get allMods(){return allMods}
};</script></body>`);
const ctxStub = new Proxy({}, {get:(t,p)=>p==='measureText'?()=>({width:10}):(t[p]||(t[p]=()=>{})),set:()=>true});
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://bingoma.test/',
  beforeParse(window){ window.HTMLCanvasElement.prototype.getContext = () => ctxStub; window.confirm = () => true; } });
const w = dom.window;
let ok = 0, bad = 0;
const A = (c,n) => { if(c){ok++; console.log('PASS', n)} else {bad++; console.log('FAIL', n)} };
w.showTurnBanner = () => {}; w.askBrand = a => Promise.resolve(a[0]);
w.askMergeChoice = o => Promise.resolve(o.convShares>0?'convert':'cash');
w.askShortfall = () => Promise.resolve({});
w.showYearEnd = () => {}; w.showRunOver = () => {}; w.showFinale = () => {}; w.showShop = () => {};

A(w.allMods().length >= 4, '嵌入 Mod 已加载: ' + w.allMods().length + ' 个');

w.__G.pendingMod = w.allMods().find(m => m.id === 'mod-vegas');
w.newRun('debt', 1);
let RUN = w.__G.RUN;
A(RUN.mode.cash === 6000, '豪赌之夜：现金 ×2 = ' + RUN.mode.cash);
A(RUN.mode.debt === 4000, '债务减半 = ' + RUN.mode.debt);

w.__G.pendingMod = w.allMods().find(m => m.id === 'mod-sprint');
w.newRun('normal', 1);
RUN = w.__G.RUN; let RULES = w.__G.RULES;
A(RULES.turnsPerYear === 8 && Math.abs(RUN.mode.targetMul - 1.12 * 0.8) < 1e-9, '极速财年补丁生效');

w.__G.userMods.push({ id:'my-test', name:'我的模组', rules:{ cashMul:9, board:[14,10], buyMax:5 } });
w.__G.pendingMod = w.allMods().find(m => m.id === 'my-test');
w.newRun('normal', 1);
let S = w.__G.S; RUN = w.__G.RUN; RULES = w.__G.RULES;
A(RUN.mode.cash === 46800, '自定义 Mod：现金 ×9');
A(RULES.buyMax === 5 && S.cols === 14 && S.rows === 10, '自定义棋盘/购股上限生效');

w.__G.pendingMod = null;
w.newRun('normal', 1);
RUN = w.__G.RUN; RULES = w.__G.RULES;
A(RULES.turnsPerYear === 12 && RULES.buyMax === 3 && RULES.board.cols === 10 && RUN.mode.cash === 5200 && RUN.mode.debt === 0, '无 Mod 局规则完全复位');

console.log('RESULT: ' + ok + ' 过, ' + bad + ' 败');
process.exit(bad ? 1 : 0);
