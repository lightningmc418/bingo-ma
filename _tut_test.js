/* 新手教程 e2e 测试：完整走一遍教程流程 */
const fs = require('fs');
const { JSDOM } = require('jsdom');
let html = fs.readFileSync('acquire-rogue.html', 'utf-8');
html = html.replace('</body>', `<script>window.__TUT_DEBUG = true; window.__G = {
  get S(){return S}, get RUN(){return RUN},
  get tutActive(){return TUT.active}, get tutStep(){return TUT.step},
  get tutDone(){return tutDone()}
};</script></body>`);
const ctxStub = new Proxy({}, {get:(t,p)=>p==='measureText'?()=>({width:10}):(t[p]||(t[p]=()=>{})),set:()=>true});
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://bingoma.test/',
  beforeParse(window){
    window.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    window.confirm = () => true;
    window.HTMLElement.prototype.scrollIntoView = () => {};
  } });
const w = dom.window;
let ok = 0, bad = 0;
const A = (c,n) => { if(c){ok++; console.log('PASS', n)} else {bad++; console.log('FAIL', n)} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitStep(n, timeout = 8000){
  for (let i = 0; i < timeout / 100; i++) {
    if (w.__G.tutStep === n) return true;
    await sleep(100);
  }
  return w.__G.tutStep === n;
}
w.fireworks = () => {}; w.stopFireworks = () => {};
w.showTurnBanner = () => {};
w.askBrand = a => Promise.resolve(a[0]);
w.askMergeChoice = o => Promise.resolve((o.convShares > 0) ? 'convert' : 'cash');
w.askShortfall = () => Promise.resolve({});
w.showYearEnd = () => {}; w.showRunOver = () => {}; w.showFinale = () => {}; w.showShop = () => {};

(async () => {
  // T1 模式选择锁定：教程卡 + 经典可见，肉鸽三模式锁定
  w.showModeSelect();
  const grid = w.document.querySelector('#modeGrid');
  const names = [...grid.querySelectorAll('.md-name')].map(x => x.textContent);
  A(names[0] === '新手教程', '教程卡置顶: ' + names.join(','));
  A(grid.querySelectorAll('.mode-card.locked').length === 4, '肉鸽四模式锁定（含肉鸽入门）');
  w.__G; // noop
  // 进入教程
  [...grid.querySelectorAll('.mode-card')][0].click();
  await sleep(600);
  A(w.__G.tutActive === true, '教程已激活');
  A(w.__G.S.players.length === 3, '经典底子 1 人 + 2 AI');
  A(w.__G.tutStep === 0, 'Step0 欢迎');
  A(!!w.document.querySelector('.tut-coach'), '教练气泡存在');
  A(w.document.querySelector('#tutSay').textContent.includes('沈万山'), '教练是沈万山');
  // T2 Step1 落子建链
  w.document.querySelector('#tutNext').click();  // 知道了 → step1
  await sleep(400);
  A(w.__G.tutStep === 1, '进入 Step1');
  await w.humanPlace('1_1');                     // 落子 → 建链选牌（自动选第一个）
  await sleep(2500);                             // 等 wait 轮询（含 doPlay 异步动画）
  A(w.__G.tutStep >= 2, '建链完成 → Step2 (step=' + w.__G.tutStep + ')');
  // T3 Step2 扩张
  if (w.__G.tutStep === 2) {
    const S0 = w.__G.S;
    console.log('diag pre2: busy=', S0.busy, 'plays=', S0.plays, 'hand=', JSON.stringify(S0.players[0].hand), 'tower=', S0.chains.tower ? S0.chains.tower.size : 'none');
    await w.humanPlace('3_1');
    console.log('diag post2: busy=', S0.busy, 'plays=', S0.plays, 'tower=', S0.chains.tower ? S0.chains.tower.size : 'none', 'luxor=', S0.chains.luxor.size);
    await sleep(2000);
  }
  A(w.__G.tutStep >= 3, '扩张完成 → Step3 (step=' + w.__G.tutStep + ')');
  // T4 Step3 购股
  if (w.__G.tutStep === 3) {
    await sleep(300);
    const bid = w.__G.S.unlocked.find(id => w.__G.S.chains[id].size > 0);
    w.buyShare(bid);
    await sleep(2500);
  }
  A(w.__G.tutStep >= 4, '购股完成 → Step4 (step=' + w.__G.tutStep + ')');
  // T5 Step4 结束回合
  if (w.__G.tutStep === 4) {
    await sleep(300);
    w.finishTurn();
    await sleep(3000);                           // 等 AI 跳回 + 轮询
  }
  A(w.__G.tutStep >= 5, '回合流转 → Step5 (step=' + w.__G.tutStep + ')');
  // T6 Step5 并购
  if (w.__G.tutStep === 5) {
    console.log('DIAG5 hand=', JSON.stringify(w.__G.S.players[0].hand), 'placed5_1=', w.__G.S.cells.get('5_1').placed, 'chain5_1=', w.__G.S.cells.get('5_1').chain);
    await w.humanPlace('4_1');
    console.log('DIAG5 after: busy=', w.__G.S.busy, 'plays=', w.__G.S.plays, 'hand=', JSON.stringify(w.__G.S.players[0].hand), 'tower=', w.__G.S.chains.tower.size, 'luxor=', w.__G.S.chains.luxor.size);                   // 桥接 → 并购弹窗（自动选择换股）
    await sleep(3500);                           // 等并购动画 + 三选一 + 轮询
  }
  A(w.__G.tutStep >= 6, '并购完成 → Step6 (step=' + w.__G.tutStep + ')');
  A(w.__G.S.chains.luxor.size === 0, 'luxor 已被吸收');
  // T7 走完纯讲解步骤 → 毕业
  if (w.__G.tutStep >= 6 && w.__G.tutActive) {
    for (let i = 0; i < 5; i++) {
      const btn = w.document.querySelector('#tutNext');
      if (!btn || !w.__G.tutActive) break;
      btn.click();
      await sleep(250);
    }
  }
  A(w.__G.tutActive === false, '教程毕业退出');
  A(w.__G.tutDone === true, 'localStorage 标记完成');
  // T8 模式解锁
  w.showModeSelect();
  const g2 = w.document.querySelector('#modeGrid');
  const n2 = [...g2.querySelectorAll('.md-name')].map(x => x.textContent);
  A(n2.includes('肉鸽入门'), '肉鸽入门已解锁: ' + n2.join(','));
  A(g2.querySelectorAll('.mode-card.locked').length === 0, '无锁定卡');
  A(!w.document.querySelector('.tut-card'), '教程卡不再置顶');
  console.log('RESULT: ' + ok + ' 过, ' + bad + ' 败');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('EXCEPTION:', e.message); process.exit(1); });
