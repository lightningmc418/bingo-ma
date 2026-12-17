/* ===== 模式选择/银行/敌意收购 ===== */
/* ---------- 模式选择 ---------- */
function showModeSelect(){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '760px';
  const tdone = tutDone() || deskRead("skip",false);
  m.innerHTML = `<div class="m-title">选择开局</div>
    <div class="m-sub">${tdone
      ? '肉鸽一命闯八年，淘汰全部对手可提前通关。经典模式可自由存读档。'
      : '第一次来？先玩「新手教程」，沈万山手把手教你 5 分钟入门。教程毕业前，肉鸽模式处于锁定状态。'}</div>
    <div class="mode-grid" id="modeGrid"></div>
    <div class="m-close"><button class="btn" id="skipIntro">${tdone?"重玩教程":"跳过教程"}</button> <button class="btn" id="mdBack">返回</button></div>`;
  const grid = m.querySelector('#modeGrid');
  /* 新手教程卡（未毕业时置顶） */
  if (!tdone) {
    const tc = document.createElement('button');
    tc.className = 'mode-card tut-card';
    tc.style.setProperty('--mc', '#c9a24a');
    tc.innerHTML = `<div class="md-tag">✦ 建议先玩</div>
      <div class="md-name">新手教程</div>
      <div class="md-desc">在原版并购 12×9 棋盘上，沈万山手把手教你：落子建链、购股、并购、安全线。约 5 分钟，毕业即解锁肉鸽模式。</div>
      <div class="md-stats"><span>棋盘 <b>12×9</b></span><span>规则 <b>原版</b></span><span>时长 <b>≈5 分钟</b></span><span>奖励 <b>解锁肉鸽</b></span></div>
      <div class="md-go">开始教程</div>`;
    tc.onclick = () => { ov.remove(); startTutorial(); };
    grid.appendChild(tc);
  }
  const LOCKED = ['rookie', 'normal', 'debt', 'hell'];
  MODES.forEach(md => {
    const card = document.createElement('button');
    card.style.setProperty('--mc', md.color);
    if (!tdone && LOCKED.includes(md.id)) {
      card.className = 'mode-card locked';
      card.innerHTML = `<div class="md-tag">🔒 未解锁</div>
        <div class="md-name">${md.name}</div>
        <div class="md-desc">完成「新手教程」后解锁。${md.tag} · ${money(md.cash)} 起步${md.debt ? '，欠 ' + money(md.debt) : '，无债'}。</div>
        <div class="md-go" style="opacity:.5">锁定</div>`;
      card.onclick = () => toast('完成新手教程后解锁');
      grid.appendChild(card);
      return;
    }
    card.className = 'mode-card';
    card.innerHTML = `<div class="md-tag">${md.tag}</div>
      <div class="md-name">${md.name}</div>
      <div class="md-desc">${md.desc}</div>
      <div class="md-stats">${md.classic
        ? `<span>现金 <b>${money(md.cash)}</b></span>
           <span>棋盘 <b>12×9</b></span>
           <span>规则 <b>原版</b></span>
           <span>目标 <b>净资产第一</b></span>`
        : `<span>现金 <b>${money(md.cash)}</b></span>
           <span>欠款 <b${md.debt ? ' class="bad"' : ''}>${money(md.debt)}</b></span>
           <span>信用 <b>${md.credit}</b></span>
           <span>成就线 <b>${money(md.winNet)}</b></span>`}</div>
      <div class="md-go">开始</div>`;
    card.onclick = () => { ov.remove(); embarkH(md.id, PENDING_HUMANS || 1); PENDING_HUMANS = 1; };
    grid.appendChild(card);
  });
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#skipIntro').onclick=()=>{ov.remove();if(tdone)startTutorial();else{deskWrite('skip',true);showModeSelect()}};
  m.querySelector('#mdBack').onclick = () => {ov.remove();showHome()};
  ov.onclick = e => { if (e.target === ov) {ov.remove();showHome()} };
}

/* ---------- 银行 ---------- */
function showBank(){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '660px';
  m.innerHTML = `<div class="m-title">商业银行</div>
    <div class="m-sub">杠杆能放大收益，也会放大破产。欠款利息每回合自动扣除。</div>
    <div class="bank-grid">
      <div class="bank-col">
        <div class="bk-h">信贷</div>
        <div class="bk-row"><span>信用分</span><b id="bkCredit">0</b></div>
        <div class="bk-row"><span>额度</span><b id="bkLimit">0</b></div>
        <div class="bk-row"><span>欠款</span><b id="bkDebt">0</b></div>
        <div class="bk-row"><span>每回合利息</span><b id="bkInt">0</b></div>
        <div class="bk-row"><span>累计已付利息</span><b id="bkPaid">0</b></div>
        <div class="bk-row"><span>累计滚存</span><b id="bkCap">0</b></div>
        <div class="bk-btns">
          <button class="btn" id="bkBorrow">借款 ¥2,000</button>
          <button class="btn" id="bkRepay">还款 ¥2,000</button>
        </div>
      </div>
      <div class="bank-col">
        <div class="bk-h">理财</div>
        <div class="bk-note">投入 ¥3,000，锁定 3 回合，到期 +12%；信用 +8</div>
        <div id="bkDep"></div>
        <button class="btn" id="bkBuyDep">购买理财</button>
      </div>
    </div>
    <div class="bk-h" style="margin-top:16px">公司债 <span class="bk-note-inline">面值 ¥2,000 · 每回合票息 ¥150 · 4 回合还本 · 发行连锁被并购即违约（本金归零）</span></div>
    <div id="bkBonds"></div>
    <div class="m-close"><button class="btn primary" id="bkClose">离开</button></div>`;
  const paint = () => {
    m.querySelector('#bkCredit').textContent = Math.round(RUN.credit);
    m.querySelector('#bkLimit').textContent = money(creditLimit());
    m.querySelector('#bkDebt').textContent = money(RUN.debt);
    m.querySelector('#bkInt').textContent = money(interestDue()) + ` / 回合（${(loanRate()*100).toFixed(1)}%）`;
    m.querySelector('#bkLimit').style.color = RUN.debt > creditLimit() ? '#E2675A' : '';
    m.querySelector('#bkPaid').textContent = money(RUN.debtPaid || 0);
    m.querySelector('#bkCap').textContent = money(RUN.capitalized || 0);
    m.querySelector('#bkCap').style.color = RUN.capitalized ? '#E2675A' : '';
    const dep = m.querySelector('#bkDep');
    dep.innerHTML = RUN.deposits.length
      ? RUN.deposits.map(d => `<div class="bk-item">¥${d.amt.toLocaleString('en-US')} · 还剩 ${d.left} 回合</div>`).join('')
      : '<div class="bk-none">暂无理财</div>';
    const bl = m.querySelector('#bkBonds');
    const can = bondableChains();
    let html = RUN.bonds.map(b => `<div class="bk-item">${brandOf(b.chainId).zh} · 还本 ${b.left} 回合 · 票息 ¥${b.coupon}</div>`).join('');
    if (can.length) {
      html += can.map(id => `<button class="hostile-row bk-bond" data-id="${id}">
        ${brandTile(id, 17)}
        <span>${brandOf(id).zh}</span>
        <span class="vs">${S.chains[id].size} 格 · 年息约 ${(bondCoupon()*bondTurns()/bondFace()*100).toFixed(0)}%</span>
        <span class="cost">认购 ¥${bondFace().toLocaleString('en-US')} →</span></button>`).join('');
    }
    if (!html) html = '<div class="bk-none">暂无可认购债券（需有已上市连锁）</div>';
    bl.innerHTML = html;
    bl.querySelectorAll('.bk-bond').forEach(el2 => {
      el2.onclick = () => { buyBond(el2.dataset.id); paint(); };
    });
  };
  paint();
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#bkBorrow').onclick = () => { borrowAmt(2000); paint(); renderAll(); };
  m.querySelector('#bkRepay').onclick = () => { repayAmt(2000); paint(); renderAll(); };
  m.querySelector('#bkBuyDep').onclick = () => { buyDeposit(); paint(); };
  m.querySelector('#bkClose').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ---------- 敌意收购 ---------- */
function adjacentChainsBetween(a, b){
  for (const [k, c] of S.cells) {
    if (c.chain !== a) continue;
    for (const n of neighbors(k)) {
      const cl = S.cells.get(n);
      if (cl && cl.chain === b) return true;
    }
  }
  return false;
}
function hostilePairs(){
  const ids = activeChains(), out = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j];
    if (!adjacentChainsBetween(a, b)) continue;
    if (S.chains[a].safe && S.chains[b].safe) continue;
    out.push([a, b]);
  }
  return out;
}
function showHostile(){
  const pairs = hostilePairs();
  if (!pairs.length) return toast('没有可强行合并的两家相邻连锁');
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '560px';
  m.innerHTML = `<div class="m-title">敌意收购</div>
    <div class="m-sub">选择要强行合并的两家相邻连锁 · 规模大的一方存续。<b>每次使用都会招来反垄断调查</b>（白手套可挡前 2 次）。</div>
    <div id="hlist"></div>
    <div class="m-close"><button class="btn" id="hx">取消</button></div>`;
  const list = m.querySelector('#hlist');
  pairs.forEach(([a, b]) => {
    const A = S.chains[a], B = S.chains[b];
    const surv = A.size >= B.size ? a : b, abs = surv === a ? b : a;
    const btn = document.createElement('button');
    btn.className = 'hostile-row';
    btn.innerHTML = `${brandTile(a, 17)}
      <span>${brandOf(a).zh} ${A.size}</span><span class="vs">合入</span>
      ${brandTile(b, 17)}
      <span>${brandOf(b).zh} ${B.size}</span>
      <span class="cost">→ 存续 ${brandOf(surv).zh}</span>`;
    btn.onclick = () => { ov.remove(); doHostile(surv, abs); };
    list.appendChild(btn);
  });
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#hx').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
function showSqueeze(){
  const targets = S.players.filter(p => p.isAI && !p.bankrupt);
  if (!targets.length) return toast('没有可施压的对手');
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '520px';
  m.innerHTML = `<div class="m-title">断贷施压</div>
    <div class="m-sub">切断指定对手本回合的融资渠道：运营成本 ×3、当回合禁止购股与抛股补缴；现金见底时由银行宽限，<b>不会因此破产</b>。真正的绞杀要靠棋盘上的并购。</div>
    <div id="sqList"></div>
    <div class="m-close"><button class="btn" id="sqX">取消</button></div>`;
  const list = m.querySelector('#sqList');
  targets.forEach(p => {
    const btn = document.createElement('button');
    btn.className = 'hostile-row';
    const shown = hasRelic('intel') ? p.cash : (p.cashShown != null ? p.cashShown : p.cash);
    btn.innerHTML = `<span class="cdot" style="background:${p.color}"></span>
      <span>${p.name}</span>
      <span class="vs">现金 ${money(shown)}</span>
      <span class="cost">施压 →</span>`;
    btn.onclick = () => { ov.remove(); doSqueeze(p); };
    list.appendChild(btn);
  });
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#sqX').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
function doSqueeze(p){
  if (!hasRelic('squeeze')) return;
  RUN.relics = RUN.relics.filter(x => x !== 'squeeze');   // 一次性：用后消失
  p.squeeze = 3;
  p.noLiquidate = true;
  RUN.squeezedName = p.name;
  unlock('squeeze_use');
  addLog(`<b>断贷施压</b>：使用一次性技能切断 ${p.name} 的融资渠道，本回合运营成本 ×3 且不得购股与抛股补缴`);
  toast(`断贷：${p.name} 本回合融资被切断`);
  renderAll();
}
async function doHostile(survId, absId){
  if (RUN.reg && (RUN.reg.id === 'noHostile'||RUN.reg.noHostile)) { toast('本年监管禁止敌意收购'); return; }
  const p = FH();
  if (!hasRelic('hostile')) return;
  RUN.relics = RUN.relics.filter(x => x !== 'hostile');      // 一次性：用后消失
  RUN.hostileUsed++;
  if (RUN.hostileUsed >= 2) unlock('hostile2');
  RUN.hostileThisTurn = true;
  unlock('hostile');
  let inv;
  if (hasRelic('gloves') && RUN.hostileUsed <= 2) {
    inv = '白手套斡旋，躲过反垄断调查';
  } else {
    const fine = Math.max(600, Math.round(p.cash * 0.12));
    p.cash -= fine;
    RUN.buyPenalty = 1;                                      // 本年度购股上限 −1
    inv = `反垄断调查：罚款 ${money(fine)}，本年度购股上限 −1`;
  }
  addLog(`<b>敌意收购</b>：${brandOf(survId).zh} 强行吞并 ${brandOf(absId).zh}（${inv}）`);
  toast(`敌意收购成功 · ${inv}`);
  await absorbChain(survId, absId);
  renderAll();
}