/* ===== 定价/现价/银行 ===== */
/* ---------- 定价：按规模分档，41 格以上无限增长 ---------- */
const TIER_OFF = [0, 100, 200];
function priceOf(size, tier){
  if (!size || size < 2) return 0;
  const base =
    size === 2 ? 200 :
    size === 3 ? 300 :
    size === 4 ? 400 :
    size === 5 ? 500 :
    size <= 10 ? 600 :
    size <= 20 ? 700 :
    size <= 30 ? 800 :
    size <= 40 ? 900 :
    1000 + Math.floor((size - 41) / 10) * 100;  // 无限：每超 10 格 +100
  return base + TIER_OFF[tier || 0];
}

/* ---------- 现价：叠加新闻扰动 / 停牌 ---------- */
function chainMod(id){
  const ch = S.chains[id];
  return ch && ch.priceMod ? 1 + ch.priceMod : 1;
}
function priceAt(id, size){
  return Math.max(50, Math.round(priceOf(size, brandOf(id).tier) * chainMod(id)));
}
function chainPrice(id){
  const ch = S.chains[id];
  if (!ch || !ch.size) return 0;
  return priceAt(id, ch.size);
}
function canTrade(id){
  const ch = S.chains[id];
  return !(ch && ch.frozen > 0);
}

/* ---------- 银行：信贷 / 理财 / 债券 ---------- */
function creditLimit(){ return 1000 + RUN.credit * 10; }
/* 现金是否吃紧到需要借钱翻盘（连下回合成本 + 一股都吃不下） */
function bankHintOn(){
  if (RUN.classic || !RUN.mode) return false;
  if (!S.players || !S.players[0]) return false;
  if (creditLimit() - RUN.debt <= 0) return false;      // 没额度，提示也没用
  const p = FH();
  const need = upkeepOf(p) + interestDue();
  const prices = activeChains().map(id => chainPrice(id)).filter(v => v > 0);
  const minShare = prices.length ? Math.min(...prices) : 0;
  return p.cash < need + minShare + 300;
}
function loanRate(){ return (traitH('bank')?.5:1)*Math.max(0.025, 0.05 - RUN.credit / 20000); }
function interestDue(){ return Math.round(RUN.debt * loanRate()); }
/* 负债等级：按"债务 / 授信额度"分黄红两级 */
function debtLevel(){
  if (RUN.classic || !RUN.debt) return '';
  const limit = Math.max(1, creditLimit());
  const r = RUN.debt / limit;
  if (r >= 0.95) return 'danger';
  if (r >= 0.6) return 'warn';
  return '';
}
function paintAmbient(){
  const el = document.getElementById('ambient');
  if (!el) return;
  const lv = debtLevel();
  el.classList.toggle('warn', lv === 'warn');
  el.classList.toggle('danger', lv === 'danger');
}
/* 每回合开始结息：付不出的部分并入本金（复利），超额授信则强制平仓 */
function chargeInterest(){
  if (RUN.classic || !RUN.debt) return;
  const p = FH();
  const due = interestDue();
  if (due <= 0) return;
  const pay = Math.min(p.cash, due);
  p.cash -= pay;
  RUN.debtPaid = (RUN.debtPaid || 0) + pay;
  const short = due - pay;
  if (short > 0) {
    RUN.debt += short;
    RUN.capitalized = (RUN.capitalized || 0) + short;
    addLog(`<b>利息滚存</b>：欠息 ${money(short)} 并入本金，债务升至 ${money(RUN.debt)}`);
    toast(`利息未付，${money(short)} 滚入本金`);
  }
  // 仅在"欠息滚存导致超限"时追缴，避免初始状态异常就直接判死
  const limit = creditLimit();
  if (short > 0 && RUN.debt > limit) {
    let need = RUN.debt - limit;
    const ids = Object.keys(p.stocks).filter(id => (p.stocks[id] || 0) > 0)
      .sort((a, b) => chainPrice(b) - chainPrice(a));
    let sold = 0;
    for (const id of ids) {
      while (need > 0 && (p.stocks[id] || 0) > 0) {
        const v = Math.round(chainPrice(id) * 0.7);
        p.stocks[id]--; S.chains[id].issued = Math.max(0, S.chains[id].issued - 1);
        p.cash += v; RUN.debt -= v; need -= v; sold++;
      }
      if (need <= 0) break;
    }
    if (sold) addLog(`<b>强制平仓</b>：银行低价变现 ${sold} 股抵债，债务降至 ${money(RUN.debt)}`);
    if (RUN.debt > limit) {
      S.over = true; RUN.over = true;
      addLog(`<b>资不抵债</b>：债务 ${money(RUN.debt)} 已超出授信 ${money(limit)}，抵押物不足`);
      renderAll();
      showRunOver('资不抵债：债务滚存超出授信额度，抵押物被清零');
      return;
    }
  }
  renderAll();
}
function creditDelta(v){ RUN.credit = Math.max(0, Math.min(1000, RUN.credit + v)); }
function borrowAmt(v){

  const room = creditLimit() - RUN.debt;
  if (room <= 0) { toast('已超授信额度，须先还款'); return 0; }
  const amt = Math.min(v, room);
  if (amt <= 0) return 0;
  RUN.debt += amt;
  FH().cash += amt;
  creditDelta(-3);
  addLog(`<b>贷款</b>：借入 ${money(amt)}，欠款 ${money(RUN.debt)}`);
  return amt;
}
function repayAmt(v){
  const amt = Math.min(v, RUN.debt, FH().cash);
  if (amt <= 0) return 0;
  RUN.debt -= amt;
  FH().cash -= amt;
  creditDelta(5);
  if (RUN.debt <= 0) unlock('debt_clear');
  addLog(`<b>还款</b>：偿还 ${money(amt)}，欠款 ${money(RUN.debt)}`);
  return amt;
}
function depositCost(){ return 3000; }
function depositRate(){ return 0.12; }
function buyDeposit(){
  const c = depositCost();
  if (FH().cash < c) return toast('现金不足');
  FH().cash -= c;
  RUN.deposits.push({ amt:c, left:3 });
  creditDelta(8);
  addLog(`<b>理财</b>：投入 ${money(c)}，锁定 3 回合，到期 +12%`);
  renderAll();
}
function bondFace(){ return 2000; }
function bondCoupon(){ return 150; }
function bondTurns(){ return 4; }
function bondableChains(){ return activeChains().filter(id => !RUN.bonds.some(b => b.chainId === id)); }
function buyBond(chainId){
  const f = bondFace();
  if (FH().cash < f) return toast('现金不足');
  FH().cash -= f;
  RUN.bonds.push({ chainId, face:f, coupon:bondCoupon(), left:bondTurns() });
  creditDelta(4);
  addLog(`<b>认购债券</b>：${brandOf(chainId).zh} 公司债 ${money(f)}，每回合票息 ${money(bondCoupon())}，4 回合后还本；该连锁被并购则违约`);
  renderAll();
}
/* 每回合理财/债券结算 */
function tickFinance(){
  const me = FH();
  for (let i = RUN.deposits.length - 1; i >= 0; i--) {
    const d = RUN.deposits[i];
    d.left--;
    if (d.left <= 0) {
      const back = Math.round(d.amt * (1 + depositRate()));
      me.cash += back;
      creditDelta(12);
      unlock('deposit');
      addLog(`<b>理财到期</b>：收回 ${money(back)}`);
      RUN.deposits.splice(i, 1);
    }
  }
  for (let i = RUN.bonds.length - 1; i >= 0; i--) {
    const b = RUN.bonds[i];
    const ch = S.chains[b.chainId];
    if (!ch || ch.size === 0) {
      creditDelta(-30);
      unlock('bond_default');
      addLog(`<b>债券违约</b>：${brandOf(b.chainId).zh} 已被并购，本金 ${money(b.face)} 归零`);
      RUN.bonds.splice(i, 1);
      continue;
    }
    me.cash += b.coupon;
    creditDelta(3);
    b.left--;
    if (b.left <= 0) {
      me.cash += b.face;
      creditDelta(10);
      addLog(`<b>债券兑付</b>：${brandOf(b.chainId).zh} 还本 ${money(b.face)}`);
      RUN.bonds.splice(i, 1);
    }
  }
}
