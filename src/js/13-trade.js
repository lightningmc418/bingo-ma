/* ===== 买股/回合/扩张 ===== */
/* ---------- 买股 / 回合 ---------- */
function buyShare(cid){
  if (S.busy || S.over || !isHumanTurn() || S.phase !== 'buy') return;
  if (CP().squeeze > 1) return toast('融资渠道被切断，本回合无法购股');
  if (S.buys >= buyMaxNow()) return;
  const p = CP(), ch = S.chains[cid];
  const price = priceH(cid);
  if (!canTrade(cid)) return toast('该连锁已停牌，暂不可交易');
  if (ch.issued >= RULES.shareCap) return toast('该连锁股票已售罄');
  if (p.cash < price) return toast('现金不足');
  p.cash -= price; ch.issued++; p.stocks[cid] = (p.stocks[cid] || 0) + 1; S.buys++;
  RUN.turnBuys.push({ id: cid, price });
  addLog(`你购入 1 股 <b>${brandOf(cid).zh}</b>（${money(price)}）`);
  renderAll();
}

/* 撤回本回合最近一笔购股：按成交价原路退回，股票回池 */
function undoLastBuy(){
  if (S.busy || S.over || !isHumanTurn() || S.phase !== 'buy') return;
  if (!RUN.turnBuys || !RUN.turnBuys.length) return;
  const last = RUN.turnBuys[RUN.turnBuys.length - 1];
  const p = CP(), ch = S.chains[last.id];
  p.cash += last.price;
  p.stocks[last.id] = Math.max(0, (p.stocks[last.id] || 0) - 1);
  ch.issued = Math.max(0, ch.issued - 1);
  S.buys = Math.max(0, S.buys - 1);
  RUN.turnBuys.pop();
  addLog(`撤回购股：<b>${brandOf(last.id).zh}</b> 1 股，退回 ${money(last.price)}`);
  renderAll();
}
async function finishTurn(){
  if(!CP().isAI && !S.resolving)saveDesk();
  if (S.resolving) return;
  const p = S.players[S.turn];
  const t = S.deck.pop();
  if (t) p.hand.push(t);

  // 人类：现金不足时不自动抛售，交给玩家决定
  if (!p.isAI && !RUN.classic) {
    const sq = (p.squeeze && p.squeeze > 1) ? p.squeeze : 1;
    const cost = Math.round(upkeepOf(p) * sq);
    if (p.cash < cost) {
      S.resolving = true; S.busy = true;
      renderAll();
      const sf = await askShortfall(p, cost);
      if (sf && sf.concede) {
        addLog('<b>商业认输</b>：你宣告破产，本局结束');
        S.resolving = false; S.busy = false;
        RUN.over = true;
        showRunOver('你在现金不足时选择商业认输，本局以破产告终');
        return;
      }
      p.squeeze = 1; p.noLiquidate = false;
      p.cash -= cost;
      if (p.cash < 0) p.cash = 0;
      S.resolving = false;
      S.busy = false;
      S.turn = (S.turn + 1) % S.players.length;
      S.turnNo++;
      startTurn();
      return;
    }
  }

  const res = chargeUpkeep(p);
  if (p.isAI) {
    p.cashShown = p.cash;
    if (res.sold) addLog(`${p.name} 现金流吃紧，被迫抛售 ${res.sold} 股`);
    if (res.waived) addLog(`<b>${p.name}</b> 融资被切断，银行宽限 ${money(res.waived)}——没有被压垮`);
    if (!res.ok) bankruptAI(p);
  } else {
    if (res.sold) addLog(`<b>现金流断裂</b>：折价抛售 ${res.sold} 股，勉强补上 ${money(res.cost)} 运营成本`);
    /* 现金充裕时不引入利息：留钱的价值由运营成本与敌意收购承担 */
    if (!res.ok) {
      S.over = true; RUN.over = true;
      addLog(`<b>破产</b>：运营成本 ${money(res.cost)} 无法支付，资产被强制清算`);
      renderAll();
      showRunOver('现金链断裂：运营成本无法支付，资产被强制清算');
      return;
    }
  }
  S.turn = (S.turn + 1) % S.players.length;
  S.turnNo++;
  startTurn();
}
function bankruptAI(p){
  const worth = netWorth(p);
  const reward = Math.max(0,Math.round(worth * 0.12));
  for (const id in p.stocks) {
    const n = p.stocks[id] || 0;
    if (n) S.chains[id].issued = Math.max(0, S.chains[id].issued - n);
  }
  p.bankrupt = true; p.stocks = {}; p.cash = 0;
  RUN.dp += reward;
  addLog(`<b>对手破产</b>：${p.name} 现金链断裂退出本财年，你获得 ${reward.toLocaleString('en-US')} DP 清算红利`);
  chime([294,220,147]); toast(`${p.name} 破产 · +${reward.toLocaleString('en-US')} DP`);
  unlock('hunter');
  if (RUN.squeezedName === p.name) unlock('squeeze_win');
  if (S.players.filter(x => x.isAI).every(x => x.bankrupt)) unlock('all_out');
  checkVictory();
}
/* 终局：所有对手本年全部破产，且净资产达标 → 最大赢家 */
/* 对手全部出局 → 立刻进入收官结算（胜负由净资产判定） */
function checkVictory(){
  if (RUN.over || S.over) return;
  const ais = S.players.filter(p => p.isAI);
  if (!ais.length || !ais.every(p => p.bankrupt)) return;
  RUN.finale = true;retireH();
  const stamp=S.gen;setTimeout(() => { if (stamp!==S.gen) return; triggerFinale(); }, 700);
}
function triggerFinale(){
  if (RUN.over || S.over) return;
  RUN.over = true; S.over = true;
  S.gen++; S.busy = true;
  let liq = 0, div = 0;
  S.players.filter(x => !x.isAI).forEach(p => {          // 多人局：全员清算
    for (const id in p.stocks) {
      const n = p.stocks[id] || 0;
      if (!n) continue;
      const ch = S.chains[id];
      if (ch && ch.size) liq += n * Math.round(chainPrice(id) * (ch.frozen > 0 ? 0.6 : 1));
      p.stocks[id] = 0;
    }
  });
  const fee = Math.round(liq * 0.08);
  liq -= fee;
  div = Math.round(liq * 0.5);
  if (RUN.reg && RUN.reg.noDiv) div = 0;
  RUN.dp += div;
  FH().cash += liq;                              // 清算款归桌面 → 1 号位
  S.carryCash = FH().cash;
  renderAll();
  const net = myNet();
  const line = RUN.mode ? RUN.mode.winNet : 0;
  const tycoon = net >= line;                 // 财富线只影响成就，不影响通关
  unlock('victory');
  if (RUN.mode && RUN.mode.id === 'hell') unlock('hell_victory');
  
  if (tycoon) unlock('tycoon');
  addLog(`<b>最大赢家</b>：对手全部出局，净资产 ${money(net)}${tycoon ? '（越过财富成就线）' : ''}`);
  recordH(true);retireH();showFinale(net, div, liq, tycoon, line);
}
function startTurn(){
  document.querySelectorAll(".alertH,.rivalDetailH").forEach(e=>e.remove());
  if(RUN.finale){S.busy=true;return;}
  S.phase = 'play'; S.plays = 0; S.buys = 0;
  RUN.turnBuys = [];                           // 撤回只限本回合：新回合清空，防止跨回合退款
  RUN.hostileThisTurn = false; RUN.squeezeUsed = false; RUN.aiSqueezedTurn = false;
  if (S.turn === RUN.firstHuman) S.fastAI = false;   // 加速状态保持整轮，回到 1 号位才复位
  S.players.forEach(x => x.thinking = false);
  let sk = 0;
  while (S.players[S.turn].bankrupt && sk++ < S.players.length) S.turn = (S.turn + 1) % S.players.length;
  const p = S.players[S.turn];
  if (RUN.over) return;
  if (RUN.classic) {
    if (classicOver()) { endClassic(); return; }
  } else if (S.turn === RUN.firstHuman) {
    // 财年节奏：每个人类座位各打满 turnsPerYear 回合；回到 1 号位且全员用尽 → 结年
    const allUsed = S.players.every((pl, i) => pl.isAI || (RUN.seatTurns[i] || 0) >= RULES.turnsPerYear);
    if ((RUN.playerTurns > 0 && allUsed) || emptyCount() === 0) { endYear(); return; }
    if (RUN.playerTurns > 0) tickFinance();
    RUN.playerTurns++;
    RUN.seatTurns[S.turn] = (RUN.seatTurns[S.turn] || 0) + 1;
    chargeInterest();
    if (RUN.over) return;
    S.roundNo++;
    tickNews();
  } else if (!p.isAI) {
    RUN.seatTurns[S.turn] = (RUN.seatTurns[S.turn] || 0) + 1;
  }
  pulseTurn();
  renderAll();
  if (S.over) return;
  if (p.isAI) {
    S.busy = true;
    checkpointH('ai');
    const generation=S.gen; setTimeout(() => { if(S.gen===generation) aiTurn(p); }, 420);
  } else {
    S.busy = false;
    checkpointH();
    const hm0 = document.getElementById('home');
    if (!(hm0 && !hm0.classList.contains('hide'))) showTurnBanner(RUN.humans > 1 ? `${p.name} 的回合` : '你的回合');
    const who = RUN.humans > 1 ? `<b>${p.name}</b>` : '<b>你</b>';
    addLog(RUN.classic
      ? `—— 第 ${S.turnNo} 回合 · 轮到${who} ——`
      : `—— 第 ${(RUN.seatTurns[S.turn] || 0)}/${RULES.turnsPerYear} 回合 · 轮到${who} ——`);
    renderAll();
  }
}

/* ---------- 棋盘扩张（地块无上限） ---------- */
function expandBoard(){
  // 按接近 4:3 的比例扩张，避免只向右无限变宽
  const addCols = (S.cols / S.rows <= 4 / 3) || S.rows >= 14;
  if (addCols) {
    const add = 2, startC = S.cols;
    for (let c = startC; c < startC + add; c++)
      for (let r = 0; r < S.rows; r++) {
        const k = c + '_' + r;
        S.cells.set(k, { c, r, placed:false, chain:null });
        S.deck.push(k);
      }
    S.cols += add;
  } else {
    const add = 1, startR = S.rows;
    for (let r = startR; r < startR + add; r++)
      for (let c = 0; c < S.cols; c++) {
        const k = c + '_' + r;
        S.cells.set(k, { c, r, placed:false, chain:null });
        S.deck.push(k);
      }
    S.rows += add;
  }
  shuffle(S.deck);
  buildBoard(); paintBoard();
  toast(`棋盘扩张至 ${S.cols}×${S.rows}，新增地块进入牌堆`);
  addLog(`<b>棋盘扩张</b>：${S.cols}×${S.rows}`);
}
