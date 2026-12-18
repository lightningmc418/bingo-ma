/* ===== 状态/坐标/初始化 ===== */
/* ---------- 状态 ---------- */
const S = {
  cols:12, rows:9, cells:new Map(), deck:[], players:[],
  chains:{}, unlocked:[], turn:0, phase:'play', plays:0, buys:0,
  era:1, turnNo:1, thresholdBonus:0, log:[], busy:false, over:false,
  gen:0, lastUnlockTurn:-1, everFounded:new Set(),
  news:null, newsForecast:null, roundNo:1
};

/* ---------- 坐标工具 ---------- */
const colLabel = c => String(c + 1);
function rowLabel(r){ let s='', n=r; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; }
const tileName = k => { const [c, r] = k.split('_').map(Number); return colLabel(c) + rowLabel(r); };
function neighbors(k){
  const [c, r] = k.split('_').map(Number);
  const out = [];
  if (S.cells.has((c+1)+'_'+r)) out.push((c+1)+'_'+r);
  if (S.cells.has((c-1)+'_'+r)) out.push((c-1)+'_'+r);
  if (S.cells.has(c+'_'+(r+1))) out.push(c+'_'+(r+1));
  if (S.cells.has(c+'_'+(r-1))) out.push(c+'_'+(r-1));
  return out;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rollH() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const threshold = () => RULES.safeAt + S.thresholdBonus + (hasRelic('antitrust') ? 4 : 0);
const activeChains = () => S.unlocked.filter(id => S.chains[id].size > 0);
const availableBrands = () => S.unlocked.filter(id => S.chains[id].size === 0);

/* ---------- 初始化：一局 Roguelike = 若干财年 ----------
   humans: 人类数量（座位连续排布）；seats: 显式座位数组（'human'|'ai'，可交错，最多 8 位） */
function newRun(modeId, humans, seats,journey=null){
  RUN.h=journey;
  /* 创意工坊：先复位基础规则，再应用 Mod 补丁 */
  Object.assign(RULES, JSON.parse(JSON.stringify(BASE_RULES)));
  window.deskPlaying=!!window.deskReady && !TUT.active;
  window.deskYear=0; RUN.finale=false;
  RUN.mod = null;
  if (typeof PENDING_MOD !== 'undefined' && PENDING_MOD) {
    RUN.mod = PENDING_MOD;
    const pr = PENDING_MOD.rules || {};
    if (pr.turnsPerYear != null) RULES.turnsPerYear = pr.turnsPerYear;
    if (pr.shareCap != null) RULES.shareCap = pr.shareCap;
    if (pr.buyMax != null) RULES.buyMax = pr.buyMax;
    if (pr.playMax != null) RULES.playMax = pr.playMax;
    if (pr.aiCount != null) RULES.aiCount = pr.aiCount;
    if (pr.board) { RULES.board.cols = pr.board[0]; RULES.board.rows = pr.board[1]; }
    PENDING_MOD = null;
  }
  RUN.mode = applyModToMode(MODES.find(m => m.id === modeId) || MODES[0], RUN.mod);
  if (Array.isArray(seats) && seats.length) {
    RUN.seats = seats.filter(s => s === 'human' || s === 'ai').slice(0, 8);
  } else {
    const h = Math.max(1, Math.min(8, humans || 1));
    const aiN = Math.max(0, ((RUN.mode && RUN.mode.aiCount) || RULES.aiCount) - (h - 1));
    RUN.seats = Array(h).fill('human').concat(Array(aiN).fill('ai'));
  }
  RUN.humans = RUN.seats.filter(s => s === 'human').length;
  RUN.seatCash = null; S.resolving = false; RUN.year = 1; RUN.dp = 0; RUN.totalDP = 0; RUN.playerTurns = 0;
  RUN.relics = []; RUN.hostileUsed = 0; RUN.over = false; RUN.bestYear = 0;
  RUN.credit = RUN.mode.credit;
  RUN.debt = RUN.mode.debt;
  RUN.debtPaid = 0; RUN.capitalized = 0; RUN.arrears = 0;
  RUN.deposits = []; RUN.bonds = [];
  RUN.aiSqueezedTurn = false;
  RUN.classic = !!RUN.mode.classic;
  document.body.classList.toggle('mode-classic', RUN.classic);
  startTraitsH();
  RUN.target = targetFor(1);
  S.carryCash = RUN.mode.cash;
  startYear();
}
/* 净资产（含债务）：这是终局的唯一衡量口径 */
function myNet(){
  return netWorth(FH()) - (RUN.debt || 0);
}
function targetFor(year){
  if (RUN.mode && RUN.mode.classic) return 0;
  const mul = (RUN.mode && RUN.mode.targetMul) || 1;
  return Math.round(6000 * Math.pow(RUN.h?({rookie:1.17,normal:1.205,debt:1.22,hell:1.285}[RUN.mode.id]||1.205):1.38, year - 1) * mul / 500) * 500;
}
function relicPrice(r){
  const base = RARITY_PRICE[(r && r.rarity) || 'common'];
  return Math.round(base * (hasRelic("saleH")?.75:1) * (1 + 0.18 * (RUN.year - 1)));
}
function startYear(){
  S.pendingAlertH=null; RUN.orders={}; S.payouts=null;
  S.gen++;                        // 作废在途异步步骤
  const cols = RUN.classic ? 12 : RULES.board.cols;
  const rows = RUN.classic ? 9 : RULES.board.rows;
  S.cols = cols; S.rows = rows; S.cells.clear(); S.deck = [];
  S.turn = 0; S.phase = 'play'; S.plays = 0; S.buys = 0;
  S.era = 1; S.turnNo = 1; S.thresholdBonus = 0; S.log = []; S.over = false; S.busy = false;
  S.lastUnlockTurn = -1; S.everFounded = new Set();
  S.news = null; S.newsForecast = null; S.roundNo = 1;
  RUN.mergerMul = 1; RUN.buyPenalty = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    S.cells.set(c + '_' + r, { c, r, placed:false, chain:null });
  S.deck = [...S.cells.keys()]; shuffle(S.deck);
  S.chains = {};
  BRANDS.forEach(b => S.chains[b.id] = { id:b.id, size:0, safe:false, issued:0 });
  S.unlocked = BRANDS.slice(0, 7).map(b => b.id);
  S.everFounded = new Set();

  RUN.reg = RUN.h&&!RUN.h.endless ? RUN.h.bosses[RUN.year]||null : (!RUN.classic && RUN.year % 3 === 0) ? REGS[Math.floor(rollH() * REGS.length)] : null;
  if(RUN.h&&RUN.reg?.dpCap){
    const cap=4000+1000*(RUN.year-3);
    RUN.reg={...RUN.reg,dpCap:cap,desc:RUN.reg.desc.replace('¥4,000',cap.toLocaleString('en-US'))};
  }
  const HUMCOL = ['#D8B45F', '#4a7fb5', '#5c8a4a', '#b03a2e', '#7d5aa0', '#a06a8f', '#3e7a3e', '#c9a24a'];
  const POOL = ['沈万山', '吕慕白', '顾北辰', '孟千棠', '陆云舟', '宋知远', '韩清野', '白景舟', '苏鸿儒', '唐书白'];
  for (let i = POOL.length - 1; i > 0; i--) { const j = Math.floor(rollH() * (i + 1)); [POOL[i], POOL[j]] = [POOL[j], POOL[i]]; }
  const AICOL = ['#8b7355', '#a06a8f', '#7d5aa0', '#5c8a4a', '#4a7fb5', '#b03a2e'];
  const aiBase = ((RUN.mode && RUN.mode.aiCash) || 5000) + 1000 * (RUN.year - 1);
  const aiCash = Math.round(aiBase * (RUN.reg && RUN.reg.aiCashCut ? RUN.reg.aiCashCut : 1));
  S.players = [];
  let humIdx = 0, aiIdx = 0;
  RUN.seats.forEach((kind, idx) => {
    if (kind === 'human') {
      // 多人局：各自带走上财年现金；单人局沿用 carryCash
      const carry = RUN.humans > 1 ? (RUN.seatCash ? RUN.seatCash[humIdx] : RUN.mode.cash)
                                   : (humIdx === 0 ? S.carryCash : RUN.mode.cash);
      const cash = carry + (humIdx===0&&hasRelic("grantH")?1600:0) + (humIdx === 0 && hasRelic('parachute') ? 2500 : 0);
      S.players.push({ id:idx, name: RUN.humans > 1 ? ('玩家' + (humIdx + 1)) : '你', isAI:false,
                       cash: Math.max(0, Math.round(cash)), hand:[], stocks:{}, color:HUMCOL[humIdx % HUMCOL.length] });
      humIdx++;
    } else {
      S.players.push({ id:idx, name:POOL[aiIdx % POOL.length] || ('对手 ' + (aiIdx + 1)), isAI:true,
                       cash:aiCash, hand:[], stocks:{}, color:AICOL[aiIdx % AICOL.length] });
      aiIdx++;
    }
  });
  RUN.firstHuman = S.players.findIndex(p => !p.isAI);
  const hs = handSizeNow();
  S.players.forEach(p => { for (let i = 0; i < (p.isAI&&RUN.h?RULES.startHand:hs); i++) { const t = S.deck.pop(); if (t) p.hand.push(t); } p.cashShown = p.cash });

  RUN.dp = 0; RUN.playerTurns = 0; RUN.hostileUsed = 0;
  RUN.aiSqueezeCount = 0;
  RUN.turnBuys = [];
  RUN.seatTurns = new Array(S.players.length).fill(0);
  RUN.deposits = []; RUN.bonds = [];
  RUN.target = targetFor(RUN.year);
  if (RUN.year >= 5) unlock('year5');
  if (RUN.year >= 8) unlock('year8');

  $('#log').innerHTML = '';
  addLog(RUN.classic
    ? `<b>经典对局</b> 开始 · 棋盘 12×9 · 只比净资产`
    : `<b>第 ${RUN.year} 财年</b> 开始 · 目标 ${RUN.target.toLocaleString('en-US')} DP · 棋盘 ${S.cols}×${S.rows}`);
  if(RUN.h){RUN.h.orderWon=false;RUN.h.shop=null;RUN.h.stage='turn';RUN.h.counted=false;
    if(RUN.h.receipt){toast(RUN.h.receipt);addLog(RUN.h.receipt);RUN.h.receipt=null}
    if(RUN.reg)S.pendingAlertH=['监管财年',RUN.reg.name,RUN.reg.desc,'boss','第 '+RUN.year+' 年'];
    else if(nextBossH())S.pendingAlertH=['下年监管预告',nextBossH().name,nextBossH().desc,'boss','第 '+(RUN.year+1)+' 年']
  }
  if (RUN.reg) { addLog(`<b>监管年</b>：${RUN.reg.name} — ${RUN.reg.desc}`); if(!RUN.h)toast(`监管年：${RUN.reg.name}`); }
  if (aiLevel() > 0) addLog(`<b>对手强度</b> Lv.${aiLevel()}　${['','会算分红账','多买一股','懂得留现金','会打敌意收购','全力绞杀'][aiLevel()] || ''}`);
  if (RUN.humans > 1) unlock('multi');
  if (RUN.humans >= 8) unlock('party8');
  if (RUN.mod) unlock('modded');
  window.__S_REF = S;
  buildBoard(); renderAll(); startTurn(); if(window.deskPlaying)saveDesk();
}
