/* ===== 新手教程：脚本化真实对局（经典 12×9 底子，沈万山客串教练）===== */
/* 设计要点：
   - 牌堆注入固定牌保证剧本可复现；AI 停用（aiTurn 被接管，直接跳回真人）
   - 教练气泡底部居中 + 聚光框（四边暗幕挖洞圈住目标，其他区域不可点）
   - 模态弹窗（建链选牌/并购三选一）出现时自动收起聚光，弹窗可正常操作
   - 毕业 → localStorage 标记 + 成就「出师」→ 模式选择解锁肉鸽三模式 */
const TUT_KEY = 'acq_tut_done';
function tutDone(){ try { return localStorage.getItem(TUT_KEY) === '1'; } catch(e) { return false; } }
function markTutDone(){ try { localStorage.setItem(TUT_KEY, '1'); } catch(e) {} unlock('tut_done'); }

const TUT = { active:false, step:0, ov:null, timer:0 };
/* N = 牌显示名（列号+行字母，如 4_1 → 5B），文案里永远用显示名 */
const TUT_N = k => tileName(k);
/* 玩家创立的连锁：按起始格 1_1 的归属识别（activeChains 顺序不可靠，preset 建链后 [0] 未必是玩家的） */
function TUT_MINE_ID(){ const c = S.cells.get('1_1'); return (c && c.chain) || activeChains()[0] || null; }
function TUT_MINE(){ const id = TUT_MINE_ID(); return id ? brandOf(id).zh : '你的连锁'; }
const TUT_STEPS = [
  { say:'我是沈万山。经典桌游《并购风云》的玩法一句话：<b>打牌连成连锁 → 买连锁股票 → 并购吃分红</b>。这局教程不带胜负，只带你把原版规则的每一步亲手做一遍。先看看这块 12×9 的棋盘，每个格位都能落一张牌。',
    target:'.board-area' },
  { say:'现在轮到你。<b>点击手牌里的「' + TUT_N('1_1') + '」</b>（已高亮），放到棋盘上闪烁的位置——它会和左边两块灰砖连成 3 格，弹出窗口让你<b>挑一个品牌开业</b>。开业即送创始人 1 股。',
    target:'#hand .htile[data-k="1_1"]',
    wait:() => activeChains().length > 0 },
  { say(){ const nm = TUT_MINE();
      return '公司开张了！连锁<b>规模越大，股价越贵</b>——看右侧列表，' + nm + ' 已经在涨。再打出「' + TUT_N('3_1') + '」，把地盘扩到 4 格。'; },
    target:'#hand .htile[data-k="3_1"]',
    wait:() => activeChains().some(id => S.chains[id].size >= 4) },
  { say(){ return '落子阶段结束，进入<b>购股</b>。点击下方列表里的 ' + TUT_MINE() + '，<b>买 1 股</b>。股票是赚大钱的根：将来这家连锁并购别人（或被并购），你手里的每一股都能<b>换股或按现价变现</b>。'; },
    target:'#buyzone',
    preset(){ S.phase = 'buy'; renderAll(); },
    wait:() => S.buys >= 1 },
  { say:'买好了就点<b>「结束回合 · 补 1 张牌」</b>。回合是轮流进行的：你打完、买完，轮到别人，再轮回来时补 1 张牌。',
    target:'#actions .btn.primary',
    preset(){ S.phase = 'buy'; renderAll(); },
    wait:() => S.phase === 'play' && S.plays === 0 && S.turn === RUN.firstHuman },
  { say(){ const sm = TUT.smallId ? brandOf(TUT.smallId).zh : '那家小公司';
      return '见证关键操作——<b>并购</b>：打出「' + TUT_N('4_1') + '」，它把你的 ' + TUT_MINE() + ' 和那家 3 格小公司 ' + sm + '<b>连成一体，大的吞小的</b>。你手里正好捏着 ' + sm + ' 2 股，弹窗里二选一：<b>换成大公司股票</b>（继续吃分红）或<b>按现价变现</b>（落袋为安）。'; },
    target:'#hand .htile[data-k="4_1"]',
    preset(){
      ['5_1', '6_1', '7_1'].forEach(k => { const c = S.cells.get(k); if (c) c.placed = true; });
      /* 小公司品牌动态避开玩家已选的连锁，避免同牌冲突 */
      const mineId = TUT_MINE_ID();
      TUT.smallId = Object.keys(S.chains).find(b => !S.chains[b].size && b !== mineId) || 'luxor';
      foundGroup(['5_1', '6_1', '7_1'], TUT.smallId, S.players[0]);
      S.players[0].stocks[TUT.smallId] = 2;
      if (!S.players[0].hand.includes('4_1')) {
        const di = S.deck.indexOf('4_1');
        if (di >= 0) S.deck.splice(di, 1);
        S.players[0].hand.push('4_1');
      }
      renderAll();
    },
    wait:() => TUT.smallId && S.chains[TUT.smallId].size === 0 && !S.resolving },
  { say:'干净利落，这就是并购。再看连锁列表里的<b>「安全」标记</b>：连锁达到 <code>11 格</code>就<b>不可被并购</b>——把自家连锁养大，就是最硬的保护伞。',
    target:'#chains' },
  { say:'你刚玩的是<b>原版并购</b>：纯比净资产，一局定胜负。<b>肉鸽模式</b>在此之上多了三层：①每财年有 <b>DP 目标线</b>，达标才能进下一年；②年末<b>董事会采购遗物</b>，攒构筑；③运营成本、银行、监管年等事件。',
    target:'.topbar' },
  { say:'毕业课，给你一条进阶路线：<b>①先来一局「经典并购」</b>，完整体验原版规则的对抗；<b>②再玩「肉鸽入门」</b>——最温和的肉鸽档，学会 DP 目标线、遗物、银行这些新系统；<b>③最后挑战「稳健开局」</b>。按这个顺序爬，一步一个台阶。去吧！',
    target:null }
];

/* ---------- 界面组件 ---------- */
function tutOverlayBuild(){
  const ov = document.createElement('div');
  ov.className = 'tut-layer';
  ov.innerHTML = `
    <div class="tut-frame" id="tfT" style="top:0;left:0;right:0"></div>
    <div class="tut-frame" id="tfB" style="bottom:0;left:0;right:0"></div>
    <div class="tut-frame" id="tfL" style="top:0;left:0;bottom:0"></div>
    <div class="tut-frame" id="tfR" style="top:0;right:0;bottom:0"></div>
    <div class="tut-coach" id="tutCoach">
      <div class="tut-coach-head">
        <span class="tut-av" title="沈万山"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="1" width="1" height="1" fill="#191411"/><rect x="5" y="1" width="1" height="1" fill="#191411"/><rect x="6" y="1" width="1" height="1" fill="#191411"/><rect x="7" y="1" width="1" height="1" fill="#191411"/><rect x="8" y="1" width="1" height="1" fill="#191411"/><rect x="9" y="1" width="1" height="1" fill="#191411"/><rect x="10" y="1" width="1" height="1" fill="#191411"/><rect x="11" y="1" width="1" height="1" fill="#191411"/><rect x="4" y="2" width="1" height="1" fill="#191411"/><rect x="5" y="2" width="1" height="1" fill="#191411"/><rect x="6" y="2" width="1" height="1" fill="#e0a473"/><rect x="7" y="2" width="1" height="1" fill="#e0a473"/><rect x="8" y="2" width="1" height="1" fill="#e0a473"/><rect x="9" y="2" width="1" height="1" fill="#e0a473"/><rect x="10" y="2" width="1" height="1" fill="#191411"/><rect x="11" y="2" width="1" height="1" fill="#191411"/><rect x="4" y="3" width="1" height="1" fill="#e0a473"/><rect x="5" y="3" width="1" height="1" fill="#e0a473"/><rect x="6" y="3" width="1" height="1" fill="#e0a473"/><rect x="7" y="3" width="1" height="1" fill="#e0a473"/><rect x="8" y="3" width="1" height="1" fill="#e0a473"/><rect x="9" y="3" width="1" height="1" fill="#e0a473"/><rect x="10" y="3" width="1" height="1" fill="#e0a473"/><rect x="11" y="3" width="1" height="1" fill="#e0a473"/><rect x="4" y="4" width="1" height="1" fill="#14161c"/><rect x="5" y="4" width="1" height="1" fill="#9fc6ee"/><rect x="6" y="4" width="1" height="1" fill="#14161c"/><rect x="7" y="4" width="1" height="1" fill="#14161c"/><rect x="8" y="4" width="1" height="1" fill="#14161c"/><rect x="9" y="4" width="1" height="1" fill="#14161c"/><rect x="10" y="4" width="1" height="1" fill="#9fc6ee"/><rect x="11" y="4" width="1" height="1" fill="#14161c"/><rect x="4" y="5" width="1" height="1" fill="#e0a473"/><rect x="5" y="5" width="1" height="1" fill="#14161c"/><rect x="6" y="5" width="1" height="1" fill="#14161c"/><rect x="7" y="5" width="1" height="1" fill="#e0a473"/><rect x="8" y="5" width="1" height="1" fill="#e0a473"/><rect x="9" y="5" width="1" height="1" fill="#14161c"/><rect x="10" y="5" width="1" height="1" fill="#14161c"/><rect x="11" y="5" width="1" height="1" fill="#e0a473"/><rect x="4" y="6" width="1" height="1" fill="#e0a473"/><rect x="5" y="6" width="1" height="1" fill="#e0a473"/><rect x="6" y="6" width="1" height="1" fill="#e0a473"/><rect x="7" y="6" width="1" height="1" fill="#b57848"/><rect x="8" y="6" width="1" height="1" fill="#b57848"/><rect x="9" y="6" width="1" height="1" fill="#e0a473"/><rect x="10" y="6" width="1" height="1" fill="#e0a473"/><rect x="11" y="6" width="1" height="1" fill="#e0a473"/><rect x="4" y="7" width="1" height="1" fill="#e0a473"/><rect x="5" y="7" width="1" height="1" fill="#e0a473"/><rect x="6" y="7" width="1" height="1" fill="#e0a473"/><rect x="7" y="7" width="1" height="1" fill="#e0a473"/><rect x="8" y="7" width="1" height="1" fill="#b57848"/><rect x="9" y="7" width="1" height="1" fill="#b57848"/><rect x="10" y="7" width="1" height="1" fill="#e0a473"/><rect x="11" y="7" width="1" height="1" fill="#e0a473"/><rect x="5" y="8" width="1" height="1" fill="#e0a473"/><rect x="6" y="8" width="1" height="1" fill="#e0a473"/><rect x="7" y="8" width="1" height="1" fill="#e0a473"/><rect x="8" y="8" width="1" height="1" fill="#e0a473"/><rect x="9" y="8" width="1" height="1" fill="#e0a473"/><rect x="10" y="8" width="1" height="1" fill="#e0a473"/><rect x="6" y="9" width="1" height="1" fill="#b57848"/><rect x="7" y="9" width="1" height="1" fill="#b57848"/><rect x="8" y="9" width="1" height="1" fill="#b57848"/><rect x="9" y="9" width="1" height="1" fill="#b57848"/><rect x="2" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="3" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="4" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="5" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="6" y="10" width="1" height="1" fill="#ece8dd"/><rect x="7" y="10" width="1" height="1" fill="#d8b45f"/><rect x="8" y="10" width="1" height="1" fill="#d8b45f"/><rect x="9" y="10" width="1" height="1" fill="#ece8dd"/><rect x="10" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="11" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="12" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="13" y="10" width="1" height="1" fill="#2b2f3a"/><rect x="2" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="3" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="4" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="5" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="6" y="11" width="1" height="1" fill="#ece8dd"/><rect x="7" y="11" width="1" height="1" fill="#d8b45f"/><rect x="8" y="11" width="1" height="1" fill="#d8b45f"/><rect x="9" y="11" width="1" height="1" fill="#ece8dd"/><rect x="10" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="11" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="12" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="13" y="11" width="1" height="1" fill="#2b2f3a"/><rect x="2" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="3" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="4" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="5" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="6" y="12" width="1" height="1" fill="#ece8dd"/><rect x="7" y="12" width="1" height="1" fill="#d8b45f"/><rect x="8" y="12" width="1" height="1" fill="#d8b45f"/><rect x="9" y="12" width="1" height="1" fill="#ece8dd"/><rect x="10" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="11" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="12" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="13" y="12" width="1" height="1" fill="#2b2f3a"/><rect x="3" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="4" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="5" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="6" y="13" width="1" height="1" fill="#ece8dd"/><rect x="7" y="13" width="1" height="1" fill="#d8b45f"/><rect x="8" y="13" width="1" height="1" fill="#d8b45f"/><rect x="9" y="13" width="1" height="1" fill="#ece8dd"/><rect x="10" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="11" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="12" y="13" width="1" height="1" fill="#2b2f3a"/><rect x="4" y="14" width="1" height="1" fill="#1c1f28"/><rect x="5" y="14" width="1" height="1" fill="#1c1f28"/><rect x="6" y="14" width="1" height="1" fill="#1c1f28"/><rect x="7" y="14" width="1" height="1" fill="#1c1f28"/><rect x="8" y="14" width="1" height="1" fill="#1c1f28"/><rect x="9" y="14" width="1" height="1" fill="#1c1f28"/><rect x="10" y="14" width="1" height="1" fill="#1c1f28"/><rect x="11" y="14" width="1" height="1" fill="#1c1f28"/></svg></span>
        <b>沈万山 · 教练</b>
        <span class="tut-skip" id="tutSkip">跳过教程</span>
      </div>
      <div class="tut-say" id="tutSay"></div>
      <div class="tut-actions">
        <button class="btn" id="tutNext">知道了</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  return ov;
}
function tutSpotlight(sel){
  const frames = ['tfT', 'tfB', 'tfL', 'tfR'].map(id => TUT.ov.querySelector('#' + id));
  const el = sel && document.querySelector(sel);
  if (!el || !el.getBoundingClientRect) {
    frames.forEach(f => { f.style.display = 'none'; });
    return;
  }
  el.scrollIntoView({ block: 'nearest', behavior: 'instant' in window ? 'instant' : 'auto' });
  const r = el.getBoundingClientRect();
  const pad = 6;
  const x1 = Math.max(0, r.left - pad), y1 = Math.max(0, r.top - pad);
  const x2 = Math.min(window.innerWidth, r.right + pad), y2 = Math.min(window.innerHeight, r.bottom + pad);
  // 四块暗幕拼出挖洞
  frames[0].style.cssText = `top:0;left:0;right:0;height:${y1}px`;
  frames[1].style.cssText = `top:${y2}px;left:0;right:0;bottom:0`;
  frames[2].style.cssText = `top:${y1}px;left:0;width:${x1}px;height:${y2 - y1}px`;
  frames[3].style.cssText = `top:${y1}px;left:${x2}px;right:0;height:${y2 - y1}px`;
  frames.forEach(f => { f.style.display = 'block'; });
}
function tutCoach(say){
  const box = TUT.ov.querySelector('#tutSay');
  box.innerHTML = typeof say === 'function' ? say() : say;
  const nextBtn = TUT.ov.querySelector('#tutNext');
  const cur = TUT_STEPS[TUT.step];
  nextBtn.style.display = cur.wait ? 'none' : 'inline-block';
}

/* ---------- 主流程 ---------- */
function startTutorial(){
  document.querySelectorAll('.overlay').forEach(o => o.remove());
  hideHome();
  TUT.active = true; TUT.step = 0;
  newRun('classic', 1);
  S.players.filter(p => p.isAI && p.name === '沈万山').forEach(p => { p.name = '顾北辰'; });   // 教练名字留给气泡
  /* 脚本化：初始孤儿砖 + 定向手牌 */
  const p = S.players[0];
  ['2_1', '2_2'].forEach(k => { const c = S.cells.get(k); if (c) { c.placed = true; c.chain = null; } });
  p.hand = ['1_1', '3_1', '8_5', '9_8', '6_6', '3_4'];
  p.hand.forEach(k => { const di = S.deck.indexOf(k); if (di >= 0) S.deck.splice(di, 1); });
  S.phase = 'play'; S.plays = 0; S.buys = 0;
  renderAll();
  TUT.ov = tutOverlayBuild();
  TUT.ov.querySelector('#tutNext').onclick = () => tutAdvance();
  TUT.ov.querySelector('#tutSkip').onclick = () => {
    if (confirm('跳过教程？肉鸽模式将立即解锁，但建议新手完整走一遍。')) {
      tutSkipNow();
    }
  };
  /* AI 停用：轮到 AI 直接跳回 1 号位 */
  const origAiTurn = aiTurn;
  aiTurn = function(p0){
    if (TUT.active) { S.turn = RUN.firstHuman; startTurn(); }
    else { origAiTurn(p0); }
  };
  /* 空格键快进禁用 */
  tutApply();
}
function tutApply(){
  const st = TUT_STEPS[TUT.step];
  if (!st) { tutGraduate(); return; }
  if (st.preset) st.preset();
  tutCoach(st.say);
  /* 竖屏：气泡默认钉在顶部（不遮手牌/购股区）；讲顶栏时换到底部 */
  const portrait = document.body.classList.contains('l-portrait');
  TUT.ov.querySelector('#tutCoach').classList.toggle('tut-top',
    portrait && (st.target || '').indexOf('.topbar') !== 0);
  tutSpotlight(st.target);
  clearInterval(TUT.timer);
  TUT.timer = setInterval(() => {
    try {
      /* 有业务弹窗时收起聚光，让弹窗可操作 */
      const bizModal = document.querySelector('.overlay:not(.tut-layer)');
      ['tfT', 'tfB', 'tfL', 'tfR'].forEach(id => {
        const f = TUT.ov.querySelector('#' + id);
        if (f) f.style.display = bizModal ? 'none' : 'block';
      });
      if (window.__TUT_DEBUG) console.log('TUT_POLL step=' + TUT.step + ' stIdx=' + TUT_STEPS.indexOf(st) + ' sameS=' + (window.__S_REF ? S === window.__S_REF : '?') + ' selfTower=' + S.chains.tower.size + ' sizes=' + JSON.stringify(activeChains().map(c => c.size)));
      if (window.__TUT_DEBUG) console.log('POLL5 step=' + TUT.step + ' overlays=' + document.querySelectorAll('.overlay').length + ' resolving=' + !!S.resolving + ' luxor=' + S.chains.luxor.size + ' busy=' + S.busy);
      if (!bizModal && st.wait && st.wait()) {
        clearInterval(TUT.timer);
        tutAdvance();
      }
    } catch(e) { console.error('TUT_POLL_ERR', e.message); }
  }, 300);
}
function tutAdvance(){
  TUT.step++;
  if (TUT.step >= TUT_STEPS.length) { tutGraduate(); return; }
  tutApply();
}
function tutGraduate(){
  clearInterval(TUT.timer);
  TUT.active = false;
  markTutDone();
  if (TUT.ov) { TUT.ov.remove(); TUT.ov = null; }
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal celebrate';
  m.style.maxWidth = '480px';
  m.innerHTML = `<div class="m-title">教程完成 · 出师</div>
    <div class="m-sub">沈万山：孺子可教，肉鸽模式已解锁。进阶路线：<b>经典并购</b>（练熟原版对抗）→ <b>肉鸽入门</b>（学肉鸽新系统）→ <b>稳健开局</b>（正式挑战）。</div>
    <div class="m-close"><button class="btn primary" id="tutGo">去实战 →</button></div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  fireworks(1800);
  m.querySelector('#tutGo').onclick = () => { ov.remove(); stopFireworks(); showModeSelect(); };
}
function tutSkipNow(){
  clearInterval(TUT.timer);
  TUT.active = false;
  markTutDone();
  if (TUT.ov) { TUT.ov.remove(); TUT.ov = null; }
  toast('肉鸽模式已解锁');
  showModeSelect();
}
function tutExitSkip(){
  clearInterval(TUT.timer);
  TUT.active = false;
  if (TUT.ov) { TUT.ov.remove(); TUT.ov = null; }
  showModeSelect();
}
/* 步骤 5 等待条件的辅助：turnPassed 在 aiTurn 接管跳回时由 startTurn 间接成立 */
