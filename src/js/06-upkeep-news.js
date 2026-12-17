/* ===== 运营成本/新闻机制 ===== */
/* ---------- 运营成本：现金的常规出口 ---------- */
function upkeepOf(p){
  if (RUN.classic) return 0;
  let shares = 0;
  for (const id in p.stocks) shares += p.stocks[id] || 0;
  const regMul = RUN.reg && RUN.reg.costMul ? RUN.reg.costMul : 1;
  // 持股计入成本的上限 20 股：避免大盘面下"多持股 = 罚款"
  const weighed = Math.min(shares, 20);
  return (!p.isAI&&traitH("eye")?80:0)+Math.round((100 + 22 * weighed) * (1 + 0.12 * (RUN.year - 1)) * regMul * (!p.isAI&&hasRelic("shieldH")?.75:1));
}
/* AI 付不出才按 7 折强制抛售；人类玩家走 askShortfall 弹窗 */
function interestOf(p){ return Math.min(5, Math.floor(p.cash / 6000)) * 150; }
function chargeUpkeep(p){
  const sq = (p.squeeze && p.squeeze > 1) ? p.squeeze : 1;
  const noLiq = !!p.noLiquidate;
  p.squeeze = 1; p.noLiquidate = false;
  const fee=Math.round((p.aiDebt||0)*.04);
  const cost = Math.round(upkeepOf(p) * sq)+fee;
  if(fee)addLog(p.name+' 本回合应付拆借利息 '+money(fee));
  if (p.cash >= cost) { p.cash -= cost; return { ok:true, cost, sold:0, broke:false }; }
  // 被施压者：现金见底时由银行宽限（不再因断贷直接破产），缺口部分免除
  if (noLiq) {
    const short = cost - p.cash;
    p.cash = 0;
    addLog(`${p.name} 融资受阻，现金见底；银行宽限 ${money(short)}，本回合勉强维持`);
    return { ok:true, cost, sold:0, broke:false, waived:short };
  }
  let need = cost - p.cash, sold = 0;
  const ids = Object.keys(p.stocks).filter(id => (p.stocks[id] || 0) > 0)
    .sort((a, b) => chainPrice(b) - chainPrice(a));
  for (const id of ids) {
    while (need > 0 && (p.stocks[id] || 0) > 0) {
      const v = Math.round(chainPrice(id) * 0.7);
      p.stocks[id]--; p.cash += v; sold++;
      S.chains[id].issued = Math.max(0, S.chains[id].issued - 1);
      need -= v;
    }
    if (need <= 0) break;
  }
  if (p.cash < cost) { p.cash = 0; return { ok:false, cost, sold, broke:true }; }
  p.cash -= cost;
  return { ok:true, cost, sold, broke:false };
}

/* ---------- 新闻：先出风声，下一回合才生效 ---------- */
function drawNews(){
  const act = activeChains();
  const pool=NEWS.filter(t=>(act.length||!t.text.includes('{c}'))&&(!t.buyPenalty||!RUN.buyPenalty)&&(!t.mergerMul||RUN.mergerMul===1));
  const tpl = pool[Math.floor(rollH()*pool.length)];
  let chainId = null;
  if (tpl.text.includes('{c}')) {
    if (!act.length) return null;
    chainId = act[Math.floor(rollH() * act.length)];
  }
  const text = tpl.text.replace('{c}', chainId ? brandOf(chainId).zh : '');
  return { tpl, chainId, text, turns: tpl.turns || 1 };
}
function applyNews(n){
  const t = n.tpl;
  if(n.chainId&&!S.chains[n.chainId]?.size){
    n.cancelled=true;n.text=brandOf(n.chainId).zh+' 已退市，本次事件取消';n.turnsLeft=1;
    if(RUN.h)S.pendingAlertH=['行情变更',t.title,n.text,'boss','已取消'];
    addLog(n.text);return;
  }
  if (t.mod) {
    if (n.chainId) {
      const ch = S.chains[n.chainId];
      ch.priceMod = t.mod; ch.modTurns = n.turns;
    } else {
      activeChains().forEach(id => { const ch = S.chains[id]; ch.priceMod = t.mod; ch.modTurns = n.turns; });
    }
  }
  if (t.freeze && n.chainId) S.chains[n.chainId].frozen = 1;
  if (t.mergerMul) RUN.mergerMul = t.mergerMul;
  if (t.buyPenalty) RUN.buyPenalty = 1;
  if (t.grant) FH().cash += t.grant;
  addLog(`<b>新闻</b>：${n.text}`);
  if(RUN.h)S.pendingAlertH=['市场生效',t.title,n.text,t.kind,eventDurationH(t)];else toast(n.text);
}
function decayNews(){
  for (const id in S.chains) {
    const ch = S.chains[id];
    if (ch.modTurns > 0) { ch.modTurns--; if (ch.modTurns === 0) ch.priceMod = 0; }
  }
}
function tickNews(){
  decayNews();
  if (S.news && --S.news.turnsLeft <= 0) S.news = null;
  if (S.newsForecast) {
    S.news = S.newsForecast;
    S.newsForecast = null;
    S.news.turnsLeft = S.news.turns;
    applyNews(S.news);
  }
  if (S.roundNo % 3 === 0 && !S.newsForecast && !S.news && (RUN.h||activeChains().length) && RUN.playerTurns<RULES.turnsPerYear) {
    const n = drawNews();
    if (n) {
      S.newsForecast = n;
      if(RUN.h)S.pendingAlertH=['下轮预告',n.tpl.title,n.text,n.tpl.kind,eventDurationH(n.tpl)];
      addLog(`<b>风声</b>：${n.text}（下回合生效）`);
    }
  }
}
