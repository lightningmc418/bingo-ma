/* ===== 渲染 ===== */
/* ---------- 渲染 ---------- */
function renderAll(){
  queueDeskSave();
  const prPanel = document.querySelector('.panel.right');
  const _st0 = prPanel ? prPanel.scrollTop : 0;   // 竖屏连点购股：保留滚动位置
  paintBoard();
  renderPlayers();
  renderChains();
  renderHand();
  renderActions();
  renderBuy();
  const pct = RUN.target ? Math.min(100, RUN.dp / RUN.target * 100) : 0;
  const fill = $('#dpFill');
  if (fill) { fill.style.width = pct + '%'; fill.parentNode.classList.toggle('full', pct >= 100); }
  const cur = $('#dpCur'); if (cur) cur.textContent = Math.round(RUN.dp).toLocaleString('en-US');
  const tar = $('#dpTar'); if (tar) tar.textContent = Math.round(RUN.target).toLocaleString('en-US');
  const y = $('#stYear'); if (y) y.textContent = RUN.year;
  const t = $('#stTurn'); if (t) t.textContent = RUN.classic ? String(S.turnNo) : `${RUN.playerTurns}/${RULES.turnsPerYear}`;
  const c = $('#stCash'); if (c) c.textContent = money((isHumanTurn() ? CP() : FH()).cash);
  trackCash();
  paintAmbient();
  const db = $('#stDebt');
  if (db) {
    const v = RUN.debt || 0;
    db.textContent = money(v);
    db.style.color = v > 0 ? '#E2675A' : '';
    db.title = v > 0 ? `利率 ${(loanRate() * 100).toFixed(1)}%/回合，每回合利息 ${money(interestDue())}` : '无负债';
  }
  const lm = $('#logoMode'); if (lm && RUN.mode) {
    lm.textContent = RUN.mode.name;
    lm.style.setProperty('--mc-bg', RUN.mode.color);   // 模式色做实底
    // 按底色亮度自动配深/浅文字，保证可读
    const h = RUN.mode.color.replace('#', '');
    const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    lm.style.color = (r * 0.299 + g * 0.587 + b * 0.114) > 150 ? '#3a2f22' : '#fff';
  }
  renderRelics();
  renderNews();
  const cc = $('#chainCount');
  if (cc) cc.textContent = `${activeChains().length} 家上市 · 安全 ${threshold()}`;
  const hi = $('#handInfo');
  if (hi) {
    const up = document.body.classList.contains('l-portrait');
    const hp = isHumanTurn() ? CP() : FH();
    hi.textContent = (up && !RUN.classic)
      ? `${hp.hand.length} 张 · 维护 ${money(upkeepOf(hp))}`
      : `出牌 ${S.plays}/${RULES.playMax} · 购股 ${S.buys}/${buyMaxNow()} · ${hp.hand.length} 张`;
  }
  refreshFocusG();marketH();
  if (prPanel) prPanel.scrollTop = _st0;
}
function showTurnBanner(txt){
  const d = document.createElement('div');
  d.className = 'turnbanner';
  d.textContent = txt || '你的回合';
  document.body.appendChild(d);
  setTimeout(() => d.classList.add('out'), 620);
  setTimeout(() => d.remove(), 1150);
}
function renderNews(){
  const w = $('#newsBar'); if (!w) return;
  let html = '';
  if (S.news) html += `<span class="nw now ${S.news.tpl.kind}">${S.news.tpl.title} · ${S.news.text}</span>`;
  if (S.newsForecast) html += `<span class="nw next">预告 · ${S.newsForecast.text}</span>`;
  if (!html) html = '<span class="nw calmer">市场平静 · 无突发事件</span>';
  w.innerHTML = html; orderBar(w);
}
function renderRelics(){
  const w = $('#relicStrip'); if (!w) return;
  w.innerHTML = '';
  RUN.relics.forEach(id => {
    const r = RELIC_MAP[id]; if (!r) return;
    const d = document.createElement('div');
    d.className = 'relic t-' + r.tag + (r.rarity === 'legend' ? ' legend' : '');
    d.textContent = r.short;
    const pair=combinations().find(c=>c.ids.includes(id)&&c.ids.every(hasRelic));
    if(pair){d.style.outline='2px solid #f8ce78';d.style.boxShadow='0 0 8px #ffe390'}
    d.style.cursor='pointer';
    d.onclick=()=>deskModal(r.name,'<p>'+r.desc+'</p>'+ (pair?'<p>已激活 · '+pair.name+' ×'+pair.mul+'</p>':pairTip(id)));
    d.title = `${r.name} · ${r.desc}`;
    w.appendChild(d);
  });
  for (let i = RUN.relics.length; i < RELIC_SLOTS; i++) {
    const d = document.createElement('div');
    d.className = 'relic empty'; d.textContent = '·';
    w.appendChild(d);
  }
}
function renderPlayers(){
  const wrap = $('#players'); wrap.innerHTML = '';
  S.players.forEach((p, i) => {
    const c = document.createElement('div');
    c.className = 'pcard' + (i === S.turn ? ' active' : '') + (p.isAI ? ' ai' : '') + (p.bankrupt ? ' bankrupt' : '');
    const fog = p.isAI && !hasRelic('intel');
    const chips = fog ? '<span class="none">持股 ?</span>'
      : (Object.entries(p.stocks).filter(([, n]) => n > 0).map(([id, n]) => {
          const b = brandOf(id);
          return `<span class="chip" style="background:${b.color}" title="${b.en} ${b.zh}">${n}</span>`;
        }).join('') || '<span class="none">无持股</span>');
    const cashShown = fog ? (p.cashShown != null ? p.cashShown : p.cash) : p.cash;
    const cashLabel = fog ? '现金(上回合)' : '现金';
    const netShow = (p.isAI || RUN.classic) ? netWorth(p) : netWorth(p) - (RUN.debt || 0);
    const assetRow = fog
      ? '<div class="pc-row asset"><span>总资产</span><b class="nw">—</b></div>'
      : `<div class="pc-row asset"><span>净资产</span><b class="nw${netShow < 0 ? ' neg' : ''}">${money(netShow)}</b></div>`;
    const upRow = (p.isAI || RUN.classic) ? '' : `<div class="pc-row up"><span>运营成本</span><b>${money(upkeepOf(p))}/回合</b></div>`;
    const tight = !p.isAI && p.cash < upkeepOf(p) + (RUN.debt || 0) * loanRate();
    if (tight) c.classList.add('danger');
    /* 一次性遗物技能条：竖屏放在当前行动玩家的卡片里，有遗物才出现，用完即消失 */
    let skillHtml = '';
    if (!p.isAI && i === S.turn && isHumanTurn() && !S.over) {
      const sk = [];
      if (hasRelic('squeeze')) sk.push('<button class="pcskill" data-sk="squeeze">断贷施压</button>');
      const bannedH = RUN.reg && (RUN.reg.id === 'noHostile'||RUN.reg.noHostile);
      if (hasRelic('hostile') && !RUN.classic && !bannedH) sk.push('<button class="pcskill" data-sk="hostile">敌意收购</button>');
      if (sk.length) skillHtml = `<div class="skillstrip">${sk.join('')}</div>`;
    }
    c.innerHTML =
      `<div class="pc-top">
         <span class="pc-av" style="background:${p.color};color:${p.color}"></span>
         <span class="pc-name">${brokerIcon(p)}${p.name}${p.isAI?'<small class="styleTag">'+styleName(p)+'</small>':''}</span>
         ${i === S.turn ? `<span class="pc-turn${p.thinking ? ' thinking' : ''}">${p.thinking ? '思考中' : '行动中'}</span>` : ''}
       </div>
       ${skillHtml}
       <div class="pc-row cash"><span><em class="lbl-long">${cashLabel}</em><em class="lbl-short" title="上回合结束时的现金">现金*</em></span><b>${money(cashShown)}</b></div>
       ${assetRow}
       ${upRow}
       <div class="pc-stocks">${chips}</div>`;
    wrap.appendChild(c);
    c.querySelectorAll('.pcskill').forEach(btn => {
      btn.onclick = () => { if (S.busy || S.over) return; btn.dataset.sk === 'squeeze' ? showSqueeze() : showHostile(); };
    });
  });
}
function renderChains(){
  const wrap = $('#chains'); wrap.innerHTML = '';
  S.unlocked.forEach(id => {
    const b = brandOf(id), ch = S.chains[id], mine = (isHumanTurn() ? CP() : FH()).stocks[id] || 0;
    const founded = ch.size > 0;
    const d = document.createElement('div');
    d.className = 'crow' + (founded ? '' : ' off');
    d.innerHTML =
      `${brandTile(id)}
       <span class="cname"><b class="en">${b.en}</b><i class="zh">${b.zh}</i></span>
       <span class="csize${ch.safe ? ' safe' : ''}" title="${ch.safe ? '安全连锁，不可被并购' : ''}">${founded ? ch.size : '—'}</span>
       <span class="cprice${(ch.priceMod || 0) < 0 ? ' down' : ((ch.priceMod || 0) > 0 ? ' up' : '')}">${founded ? money(chainPrice(id)) : ''}</span>
       <span class="csafe${ch.frozen ? ' frozen' : ''}">${ch.frozen ? '停牌' : (ch.safe ? '安全' : '')}</span>
       <span class="cmine">${mine ? '持' + mine : ''}</span>`;
    wrap.appendChild(d);
  });
}
function renderHand(){
  const wrap = $('#hand'); wrap.innerHTML = '';
  const p = isHumanTurn() ? CP() : FH();   // 显示当前行动玩家的手牌（AI 回合时观战 1 号位）
  if (!p.hand.length) { wrap.innerHTML = '<div class="none" style="padding:4px 0">手牌已空，回合结束时补牌</div>'; return; }
  const sorted = [...p.hand].sort((a, b) => {
    const [ac, ar] = a.split('_').map(Number), [bc, br] = b.split('_').map(Number);
    return ac - bc || ar - br;
  });
  sorted.forEach(k => {
    const dead = !!(S.cells.get(k) && S.cells.get(k).placed) || mergeIllegal(k);
    const btn = document.createElement('button');
    btn.className = 'htile' + (dead ? ' dead' : '');
    btn.dataset.k = k;
    btn.textContent = tileName(k);
    if(!dead&&!RUN.classic&&isHumanTurn()&&S.phase==='play'){btn.dataset.kind=actionName(k);btn.setAttribute?.('aria-label',tileName(k)+' '+btn.dataset.kind)}
    const canPlay = !dead && isHumanTurn() && S.phase === 'play' && S.plays < RULES.playMax && !S.busy;
    if (dead) { btn.title = '该格已被占，点击弃掉换 1 张新牌'; btn.onclick = () => discardDead(k); }
    else if (canPlay) { btn.title = '拖到棋盘，或直接点击落子'; btn.onclick = () => { if (_suppressClick) return; humanPlace(k); }; }
    else btn.disabled = true;
    wrap.appendChild(btn);
  });
}
function renderActions(){
  const a = $('#actions'); a.innerHTML = '';
  if (S.over) return;
  if (!isHumanTurn()) {
    const p = S.players[S.turn];
    a.innerHTML = `<div class="wait">${p.name} 正在行动…</div><div class="hint">等待出牌 / 并购 / 购股</div>`;
    return;
  }
  const b = document.createElement('button');
  b.className = 'btn primary';
  const row = document.createElement('div');
  row.className = 'actions-row';
  const bank = document.createElement('button');
  // 多人局：银行/债务为桌面共担，仅 1 号位可操作
  if (S.turn !== RUN.firstHuman && RUN.humans > 1) { /* 非 1 号位人类回合不放银行按钮 */ }
  else {
    bank.id = 'btnBank';
    bank.className = 'btn';
    bank.textContent = '银行';
    bank.onclick = () => { if (S.busy) return; showBank(); };
    const on = bankHintOn();
    bank.classList.toggle('hint', on);
    bank.title = on ? '现金吃紧，可以向银行借款周转' : '信贷 / 理财 / 公司债';
  }
  if (S.phase === 'play') {
    b.textContent = '结束出牌 → 进入购股';
    b.onclick = () => { if (S.busy) return; S.phase = 'buy'; renderAll(); };
    row.appendChild(b); row.appendChild(bank);
    a.appendChild(row);
    a.appendChild(Object.assign(document.createElement('div'), { className:'hint', textContent:`${RUN.classic?"经典":(S.combo||0)+" 连击"}　·　已出 ${S.plays}/${RULES.playMax} 张` }));
    const pairs = hostilePairs();
    if (RUN.classic) return;

    if (hasRelic('squeeze')) {
      const sb = document.createElement('button');
      sb.className = 'btn sk';
      sb.textContent = '断贷施压（一次性）';
      const sOff = !S.players.some(x => x.isAI && !x.bankrupt);
      if (sOff) sb.style.opacity = '.4';
      else sb.onclick = () => { if (S.busy) return; showSqueeze(); };
      a.appendChild(sb);
    }
    if(!hasRelic('hostile'))return;
    const banned = RUN.reg && (RUN.reg.id === 'noHostile'||RUN.reg.noHostile);
    const hb = document.createElement('button');
    hb.className = 'btn sk';
    hb.textContent = banned ? '敌意收购 · 本年已被禁止' : '敌意收购（一次性）';
    const disabled = banned || !pairs.length;
    if (disabled) hb.style.opacity = '.4';
    else hb.onclick = () => { if (S.busy) return; showHostile(); };
    a.appendChild(hb);
  } else {
    b.textContent = '结束回合 · 补 1 张牌';
    b.onclick = () => { if (S.busy || S.resolving) return; finishTurn(); };
    row.appendChild(b); row.appendChild(bank);
    a.appendChild(row);
    a.appendChild(Object.assign(document.createElement('div'), { className:'hint', textContent:`已购 ${S.buys}/${buyMaxNow()} 股` }));
  }
}
function renderBuy(){
  const z = $('#buyzone'); z.innerHTML = '';
  if (!(isHumanTurn() && S.phase === 'buy' && !S.over)) { z.style.display = 'none'; return; }
  const cp = CP();
  z.style.display = 'block';
  const t = document.createElement('div');
  t.className = 'sec-title'; t.textContent = RUN.humans > 1 ? `购入股票 · ${cp.name}` : '购入股票';
  z.appendChild(t);
  const list = document.createElement('div'); list.className = 'buylist';
  const ids = activeChains();
  if (!ids.length) list.innerHTML = '<div class="none">暂无已上市连锁</div>';
  ids.forEach(id => {
    const b = brandOf(id), ch = S.chains[id], price = priceH(id);
    const left = RULES.shareCap - ch.issued;
    const btn = document.createElement('button');
    btn.className = 'buyrow';
    btn.innerHTML = `${brandTile(id, 17)}
      <span class="bn">${b.zh} <em style="font-style:normal;color:#7F8A9C;font-size:9.5px">${ch.size} 格</em></span>
      <span class="bp">${money(price)}</span>
      <span class="bl">余 ${left} 股</span>`;
    if (!canTrade(id)) {
      btn.classList.add('dis');
      btn.querySelector('.bp').textContent = '停牌';
    } else if (S.buys >= buyMaxNow() || cp.cash < price || left <= 0) btn.classList.add('dis');
    else btn.onclick = () => buyShare(id);
    list.appendChild(btn);
  });
  z.appendChild(list);
  if (RUN.turnBuys && RUN.turnBuys.length) {
    const u = document.createElement('button');
    u.className = 'undo-buy';
    u.textContent = `↩ 撤回上一笔（退回 ${money(RUN.turnBuys[RUN.turnBuys.length - 1].price)}）`;
    u.onclick = undoLastBuy;
    z.appendChild(u);
  }
}
