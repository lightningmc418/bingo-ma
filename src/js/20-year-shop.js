/* ===== 财年结算/商店/终局 ===== */
/* ---------- 财年结算 / 商店 / 终局 ---------- */
function showYearEnd(ok, liq, div){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '560px';
  m.innerHTML = `<div class="m-title">第 ${RUN.year} 财年结算</div>
    <div class="m-sub">${ok ? '达成目标，可以进入下一财年' : '未达目标，本局结束'}</div>
    <div class="hero-line">
      <div class="hero-stat"><span>本年 DP</span><b class="${ok ? 'ok' : 'bad'}">${Math.round(RUN.dp).toLocaleString('en-US')}</b></div>
      <div class="hero-stat"><span>目标</span><b>${Math.round(RUN.target).toLocaleString('en-US')}</b></div>
      <div class="hero-stat"><span>其中股息</span><b>${Math.round(div || 0).toLocaleString('en-US')}</b></div>
      <div class="hero-stat"><span>持股清算</span><b>${money(liq)}</b><em class="fs">已扣 8% 手续费</em></div>
    </div>
    ${(RUN.debt > 0 || RUN.totalDP >= 0) && RUN.debt > 0 ? `<div class="debt-box">
      <div class="db-row"><span>债务余额</span><b>${money(RUN.debt)}</b></div>
      <div class="db-row"><span>下回合利息</span><b>${money(interestDue())}（${(loanRate() * 100).toFixed(1)}%）</b></div>
      <div class="db-row"><span>累计已付利息</span><b>${money(RUN.debtPaid || 0)}</b></div>
      <div class="db-row"><span>累计滚存</span><b class="${RUN.capitalized ? 'bad' : ''}">${money(RUN.capitalized || 0)}</b></div>
    </div>` : ''}
    <div class="m-close">
      ${ok ? `<button class="btn primary" id="yeOk">${RUN.h?'选择路线':'进入董事会'}</button>`
           : '<button class="btn primary" id="yeEnd">查看本局战绩</button>'}
    </div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  if (ok) m.querySelector('#yeOk').onclick = () => { ov.remove(); RUN.h?routesH():showShop(); };
  else m.querySelector('#yeEnd').onclick = () => { ov.remove(); showRunOver(); };
}
function drawOffers(pool, n){
  const w = { common:6, rare:3, legend:1 };
  const bag = [];
  pool.forEach(r => { for (let i = 0; i < (w[r.rarity] || 1); i++) bag.push(r); });
  const out = [];
  let guard = 0;
  while (out.length < n && bag.length && guard++ < 80) {
    const pick = bag[Math.floor(rollH() * bag.length)];
    if (!out.some(x => x.id === pick.id)) out.push(pick);
  }
  return out;
}
function showShop(){
  const resume=RUN.h?.shop;
  let bought = resume?.bought||0, rerolls = resume?.rerolls||0;
  const MAXBUY = 2;
  const rerollCost = () => 500 + 350 * rerolls + 150 * (RUN.year - 1);
  let offers = TUT.active?['market','premium','boardroom'].map(id=>RELIC_MAP[id]):resume?resume.ids.map(id=>RELIC_MAP[id]):drawOffers(RELICS.filter(r => !RUN.relics.includes(r.id)), 3);

  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="m-title">董事会 · 第 ${RUN.year} 财年结束</div>
    <div class="m-sub" id="shopSub"></div>
    <div class="shop-grid" id="shopGrid"></div>
    <div class="m-close">
      <button class="btn" id="shopReroll">刷新</button>
      <button class="btn primary" id="skipShop">结束采购，进入下一财年</button>
    </div>`;
  const grid = m.querySelector('#shopGrid');
  const sub = m.querySelector('#shopSub');
  const reBtn = m.querySelector('#shopReroll');

  function paint(){
    if(RUN.h){RUN.h.shop={ids:offers.map(r=>r.id),bought,rerolls};checkpointH('shop')}
    const cash = FH().cash;
    const free = RELIC_SLOTS - RUN.relics.length;   // 实时计算：一次性遗物用完会腾出空位
    const cost = rerollCost();
    const canReroll = cash >= cost && bought < MAXBUY && offers.length;
    sub.textContent = free <= 0
      ? `遗物槽已满 ${RELIC_SLOTS}/${RELIC_SLOTS} ｜ 可购入新遗物并替换持有的 ｜ 持有 ${money(cash)}`
      : `遗物槽 ${RUN.relics.length}/${RELIC_SLOTS} ｜ 本次采购还可购 ${Math.max(0, MAXBUY - bought)} 件 ｜ 持有 ${money(cash)}`;
    reBtn.textContent = `刷新 · ${money(cost)}`;
    reBtn.style.opacity = canReroll ? '1' : '.4';

    grid.innerHTML = '';
    if (!offers.length) {
      grid.innerHTML = '<div class="bk-none" style="grid-column:1/-1">遗物已全部集齐</div>';
      return;
    }
    offers.forEach(r => {
      const owned = RUN.relics.includes(r.id);
      const price = Math.round(relicPrice(r) * (1 + 0.6 * bought));
      const full = free <= 0;
      const quota = bought >= MAXBUY;
      const ok = !owned && !quota && cash >= price;
      const card = document.createElement('button');
      card.className = 'relic-card t-' + r.tag + ' r-' + r.rarity;
      if (!ok) card.style.opacity = '.45';
      const pickTxt = owned ? '已购入'
        : quota ? '本次采购额度已用完'
        : full ? (cash >= price ? '替换持有遗物 · ' + money(price) : '现金不足')
        : (cash >= price ? '购入 · ' + money(price) : '现金不足');
      card.innerHTML = `<div class="rc-tag">${RARITY_NAME[r.rarity]} · ${r.tag}</div>
        <div class="rc-ic">${r.short}</div>
        <div class="rc-name">${r.name}</div>
        <div class="rc-desc">${r.desc}${pairTip(r.id)}</div>
        <div class="rc-pick">${pickTxt}</div>`;
      card.onclick = () => {
        if (owned || quota) return;
        if (FH().cash < price) { toast('现金不足'); return; }
        if (full) { askReplace(r, price); return; }
        doBuy(r, price);
      };
      grid.appendChild(card);
    });
  }

  function doBuy(r, price, replaced){
    FH().cash -= price;
    S.carryCash = FH().cash;
    RUN.relics.push(r.id);
    if (RUN.relics.length >= RELIC_SLOTS) unlock('relicfull');
    bought++;
    addLog(`<b>购入遗物</b>：${r.name}（${RARITY_NAME[r.rarity]}，${money(price)}）${replaced ? '，替换 ' + replaced : ''}`);
    offers = offers.filter(x => x.id !== r.id);
    paint();
  }

  /* 满格时：选择要替换掉的持有遗物 */
  function askReplace(newRelic, price){
    const rov = document.createElement('div'); rov.className = 'overlay';
    const rm = document.createElement('div'); rm.className = 'modal';
    rm.innerHTML = `<div class="m-title">替换遗物</div>
      <div class="m-sub">装备 <b>${newRelic.name}</b> 需要移除一件持有遗物（移除后立即失去效果，不可恢复）</div>
      <div class="shop-grid" id="repGrid"></div>
      <div class="m-close"><button class="btn" id="repCancel">取消</button></div>`;
    const rg = rm.querySelector('#repGrid');
    RUN.relics.forEach(id => {
      const r = RELIC_MAP[id]; if (!r) return;
      const card = document.createElement('button');
      card.className = 'relic-card t-' + r.tag + ' r-' + r.rarity;
      card.innerHTML = `<div class="rc-tag">${RARITY_NAME[r.rarity]} · ${r.tag}</div>
        <div class="rc-ic">${r.short}</div>
        <div class="rc-name">${r.name}</div>
        <div class="rc-desc">${r.desc}${pairTip(r.id)}</div>
        <div class="rc-pick">移除并装备新遗物</div>`;
      card.onclick = () => {
        RUN.relics = RUN.relics.filter(x => x !== id);
        rov.remove();
        doBuy(newRelic, price, r.name);
      };
      rg.appendChild(card);
    });
    rov.appendChild(rm); document.body.appendChild(rov);
    rm.querySelector('#repCancel').onclick = () => rov.remove();
    rov.onclick = e => { if (e.target === rov) rov.remove(); };
  }
  paint();
  ov.appendChild(m); document.body.appendChild(ov);

  reBtn.onclick = () => {
    const cost = rerollCost();
    if (FH().cash < cost) return toast('现金不足，无法刷新');
    FH().cash -= cost;
    S.carryCash = FH().cash;
    rerolls++;
    offers = drawOffers(RELICS.filter(r => !RUN.relics.includes(r.id)), 3);
    addLog(`董事会重新物色人选（${money(cost)}）`);
    paint();
  };

  m.querySelector('#skipShop').onclick = () => {
    ov.remove();
    if (bought === 0) { FH().cash += 300; S.carryCash = FH().cash; addLog('未采购，保留现金 +¥300'); }
    if(TUT.active)return lessonWin();
    beginNextYear();
  };
}

function showRunOver(reason){
  RUN.over=true;retireH();
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '520px';
  m.innerHTML = `<div class="m-title">本局结束</div>
    <div class="m-sub">${reason || `第 ${RUN.year} 财年未达 ${Math.round(RUN.target).toLocaleString('en-US')} DP`}</div>
    <div class="hero-line">
      <div class="hero-stat"><span>抵达财年</span><b>${RUN.year}</b></div>
      <div class="hero-stat"><span>累计 DP</span><b>${Math.round(RUN.totalDP + (RUN.h?.counted?0:RUN.dp)).toLocaleString('en-US')}</b></div>
      <div class="hero-stat"><span>遗物</span><b>${RUN.relics.length}</b></div>
    </div>
    <div class="m-sub">${RUN.h?RUN.h.trait.name+' · 种子 '+RUN.h.seed:''}　${RUN.relics.map(id=>RELIC_MAP[id].name).join(' · ')}</div>
    <div class="m-close"><button class="btn" id="roHome">主页</button><button class="btn primary" id="roNew">再来一局</button></div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#roHome').onclick=()=>{ov.remove();showHome()};
  m.querySelector('#roNew').onclick = () => { ov.remove(); embarkH(RUN.mode.id,RUN.humans,RUN.seats); };
}
function showSettle(){
  const ranked = [...S.players].sort((a, b) => netWorth(b) - netWorth(a));
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="m-title">本财年战况 · 第 ${RUN.playerTurns}/${RULES.turnsPerYear} 回合</div>
    <div class="m-sub">净资产 = 现金 + 持股 × 当前股价 ｜ DP ${Math.round(RUN.dp).toLocaleString('en-US')} / ${Math.round(RUN.target).toLocaleString('en-US')}</div>
    <div class="rank">${ranked.map((p, i) => `
      <div class="rrow${!p.isAI ? ' me' : ''}">
        <span class="rk">${i + 1}</span>
        <span class="rn">${p.name}</span>
        <span class="rv">现金 <b>${money(p.cash)}</b></span>
        <span class="rv">合计 <b>${money(netWorth(p))}</b></span>
      </div>`).join('')}</div>
    <div class="m-close"><button class="btn primary" id="stClose">回到牌桌</button></div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#stClose').onclick = () => ov.remove();
}
