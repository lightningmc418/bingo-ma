/* ===== 现金不足/经典终局 ===== */
/* ---------- 现金不足：不自动抛售，由玩家选择 ---------- */
function askShortfall(p, cost){
  return new Promise(resolve => {
    const short = cost - p.cash;
    let sel = {};
    const ids = Object.keys(p.stocks).filter(id => (p.stocks[id] || 0) > 0);
    const ov = document.createElement('div'); ov.className = 'overlay';
    const m = document.createElement('div'); m.className = 'modal';
    m.style.maxWidth = '600px';
    m.innerHTML = `<div class="m-title">现金不足</div>
      <div class="m-sub">本回合运营成本 ${money(cost)}，你手上有 ${money(p.cash)}，还差 <b style="color:#E2675A">${money(short)}</b>。</div>
      <div class="sell-list" id="sfList"></div>
      <div class="m-note" id="sfNote"></div>
      <div class="m-close">
        <button class="btn" id="sfConcede" style="color:#b03a2e;border-color:#b03a2e">商业认输 · 破产</button>
        <button class="btn" id="sfArrears">先记账 · 年末结算</button>
        <button class="btn" id="sfBorrow">向银行借款 ${money(short)}</button>
        <button class="btn primary" id="sfOk" disabled>确认卖出</button>
      </div>`;
    ov.appendChild(m); document.body.appendChild(ov);
    const list = m.querySelector('#sfList');
    const note = m.querySelector('#sfNote');
    const okBtn = m.querySelector('#sfOk');
    const borrowBtn = m.querySelector('#sfBorrow');
    const arrBtn = m.querySelector('#sfArrears');
    m.querySelector('#sfConcede').onclick = () => { done('concede'); };

    const room = Math.max(0, creditLimit() - (RUN.debt || 0));

    function income(){
      let v = 0;
      for (const id in sel) v += sel[id] * chainPrice(id);
      return Math.round(v);
    }
    function paint(){
      list.innerHTML = '';
      if (!ids.length) {
        list.innerHTML = '<div class="none">你没有任何持股，只能借款或记账。</div>';
      }
      ids.forEach(id => {
        const n = p.stocks[id] || 0;
        const price = chainPrice(id);
        const cur = sel[id] || 0;
        const row = document.createElement('div');
        row.className = 'srow';
        row.innerHTML = `${brandTile(id, 16)}
          <span class="sn">${brandOf(id).zh}</span>
          <span class="sq">持有 ${n} 股 · 当前 ${money(price)}</span>
          <button class="sbtn" data-op="-">−</button>
          <b class="sc">${cur}</b>
          <button class="sbtn" data-op="+">＋</button>
          <span class="sv">${money(cur * price)}</span>`;
        row.querySelector('[data-op="-"]').onclick = () => { sel[id] = Math.max(0, cur - 1); paint(); };
        row.querySelector('[data-op="+"]').onclick = () => { sel[id] = Math.min(n, cur + 1); paint(); };
        list.appendChild(row);
      });
      const got = income();
      const enough = got >= short;
      okBtn.disabled = !enough;
      okBtn.textContent = enough ? `确认卖出 · 得 ${money(got)}` : `还差 ${money(short - got)}`;
      borrowBtn.disabled = room <= 0;
      borrowBtn.textContent = room > 0 ? `向银行借款 ${money(short)}` : '授信已满，无法借款';
      note.innerHTML = `卖出按当前市价即时成交。<br>借款会记入债务（每回合计息 ${(loanRate() * 100).toFixed(1)}%，可用额度 ${money(room)}）。<br>「先记账」不产生利息，但会在<b>年末董事会结算时一次性扣款</b>。`;
    }
    paint();

    function done(kind){
      ov.remove();
      if (kind === 'concede') { unlock('concede'); resolve({ concede:true }); return; }
      if (kind === 'sell') {
        for (const id in sel) {
          const n = sel[id];
          if (!n) continue;
          const price = chainPrice(id);
          p.stocks[id] -= n;
          p.cash += n * price;
          S.chains[id].issued = Math.max(0, S.chains[id].issued - n);
        }
        addLog(`你卖出持股，得 ${money(income())}，用于支付运营成本`);
      } else if (kind === 'borrow') {
        RUN.debt = (RUN.debt || 0) + short;
        p.cash += short;
        addLog(`<b>向银行借款</b> ${money(short)}，债务升至 ${money(RUN.debt)}`);
      } else {
        p.cash += short;                       // 视为已垫付
        RUN.arrears = (RUN.arrears || 0) + short;
        addLog(`<b>记账 ${money(short)}</b>：年末董事会结算时扣款`);
      }
      resolve(true);
    }
    okBtn.onclick = () => { if (!okBtn.disabled) done('sell'); };
    borrowBtn.onclick = () => { if (!borrowBtn.disabled) done('borrow'); };
    arrBtn.onclick = () => done('arrears');
  });
}

/* ---------- 经典模式：全员安全即终局 ---------- */
function classicOver(){
  if (emptyCount() === 0) return true;              // 棋盘填满
  const act = activeChains();
  if (!act.length) return false;
  if (act.some(id => S.chains[id].size >= 41)) return true;   // 原版：单链达到 41 格即终局
  return act.every(id => S.chains[id].safe);        // 全部安全
}
function endClassic(){
  S.gen++; S.busy = true; S.over = true; RUN.over = true;
  const ranked = [...S.players].sort((a, b) => netWorth(b) - netWorth(a));
  const rank = ranked.findIndex(p => p === FH()) + 1;
  if (rank === 1) unlock('classic_champ');
  addLog(`<b>经典对局结束</b>：你以 ${money(netWorth(FH()))} 净资产排名第 ${rank}`);
  showClassicResult(ranked, rank);
}
function showClassicResult(ranked, rank){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal ' + (rank === 1 ? 'celebrate' : '');
  m.style.maxWidth = '560px';
  m.innerHTML = `<div class="m-title">经典对局结束 · 第 ${rank} 名</div>
    <div class="m-sub">所有连锁都已安全，牌局收官。经典模式只比净资产，没有破产与负债。</div>
    <div class="rank">${ranked.map((p, i) => `
      <div class="rrow${p === FH() ? ' me' : ''}">
        <span class="rk">${i + 1}</span>
        <span class="rn">${p.name}</span>
        <span class="rv">现金 <b>${money(p.cash)}</b></span>
        <span class="rv">合计 <b>${money(netWorth(p))}</b></span>
      </div>`).join('')}</div>
    <div class="m-note">${rank === 1
      ? '净资产第一。接下来可以试「稳健开局」：会多出运营成本、遗物构筑与逐年提高的目标线。'
      : '净资产不是第一。经典模式没有惩罚，多打几局熟悉并购节奏即可。'}</div>
    <div class="m-close">
      <button class="btn" id="clAgain">换个模式</button>
      <button class="btn primary" id="clSame">再来一局</button>
    </div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  if (rank === 1) { fireworks(2200); m.classList.add('shake'); }
  m.querySelector('#clAgain').onclick = () => { ov.remove(); stopFireworks(); showModeSelect(); };
  m.querySelector('#clSame').onclick = () => { ov.remove(); stopFireworks(); newRun('classic'); };
}
