/* ===== 财年结算 ===== */
/* ---------- 财年结算 ---------- */
function endYear(){
  S.gen++; S.busy = true; S.over = true;
  const p0 = FH();
  const humans = S.players.filter(x => !x.isAI);
  let liqSum = 0, divSum = 0, feeSum = 0;
  /* 多人局：每个座位各自清算持股，分红计入共享 DP */
  humans.forEach(p => {
    let liq = 0;
    for (const id in p.stocks) {
      const n = p.stocks[id] || 0;
      if (!n) continue;
      const ch = S.chains[id];
      if (ch && ch.size) liq += n * Math.round(chainPrice(id) * (ch.frozen > 0 ? 0.6 : 1));
      p.stocks[id] = 0;
    }
    const fee = Math.round(liq * 0.08);      // 清算手续费 8%
    liq -= fee;
    let div = Math.round(liq * (traitH("expert")?.7:.5));         // 分红按"实际到手"的净额计算
    if (RUN.reg && RUN.reg.noDiv) div = 0;
    RUN.dp += div;
    p.cash += liq;
    liqSum += liq; divSum += div; feeSum += fee;
  });
  // 财年末：理财与债券强制到期（桌面共担资金 → 归 1 号位）
  let fin = 0, finBad = 0;
  RUN.deposits.forEach(d => { fin += Math.round(d.amt * (1 + depositRate() * (3 - d.left) / 3)); });
  RUN.bonds.forEach(b => {
    const ch = S.chains[b.chainId];
    if (ch && ch.size > 0) fin += b.face;
    else finBad += b.face;
  });
  p0.cash += fin;
  RUN.deposits = []; RUN.bonds = [];
  if (fin) addLog(`<b>金融到期</b>：收回 ${money(fin)}`);
  if (finBad) addLog(`<b>违约核销</b>：${money(finBad)} 本金归零`);
  const liq = liqSum, div = divSum, fee = feeSum;
  S.carryCash = p0.cash;
  RUN.seatCash = humans.map(p => Math.round(p.cash));   // 各座位现金带入下财年
  RUN.totalDP += RUN.dp;
  renderAll();
  // 年末董事会：先结清"记账"欠款（现金不足则转入债务；桌面共担 → 由 1 号位支付）
  if (RUN.arrears > 0) {
    const pay = Math.min(p0.cash, RUN.arrears);
    p0.cash -= pay;
    const rest = RUN.arrears - pay;
    if (rest > 0) {
      RUN.debt = (RUN.debt || 0) + rest;
      addLog(`<b>记账欠款</b>：付现 ${money(pay)}，其余 ${money(rest)} 转入债务`);
    } else {
      addLog(`<b>记账欠款</b>：${money(pay)} 已从现金扣除`);
    }
    RUN.arrears = 0;
    RUN.seatCash[0] = Math.round(p0.cash);
  }
  S.carryCash = p0.cash; renderAll();
  const ok = RUN.dp >= RUN.target;
  if (ok && !RUN.classic && RUN.dp >= RUN.target * 1.5) unlock('overachieve');
  addLog(`<b>财年 ${RUN.year} 结束</b>：结息 +${div.toLocaleString('en-US')} DP · 合计 ${RUN.dp.toLocaleString('en-US')} / ${RUN.target.toLocaleString('en-US')} · 清算 ${money(liq)}（手续费 ${money(fee)}）`);
  if(RUN.h){
    Object.assign(RUN.h,{liq,div,counted:true});
    if(!ok){RUN.over=true;retireH()}
    else{recordH();if(RUN.year===8)return wonH();checkpointH('year')}
  }
  showYearEnd(ok, liq, div);
}
function beginNextYear(){
  if (RUN.seatCash) RUN.seatCash[0] = S.carryCash = FH().cash;
  RUN.year++;
  RUN.bestYear = Math.max(RUN.bestYear, RUN.year - 1);
  startYear();
}
function gameOver(){
  RUN.over = true;
  showRunOver();
}