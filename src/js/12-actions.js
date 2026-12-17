/* ===== 连通/放置/核心动作/出牌 ===== */
/* ---------- 连通与放置 ---------- */
function orphanGroup(startKey){
  const seen = new Set([startKey]), stack = [startKey], out = [];
  while (stack.length) {
    const cur = stack.pop(); out.push(cur);
    for (const n of neighbors(cur)) {
      if (seen.has(n)) continue;
      const cl = S.cells.get(n);
      if (cl && cl.placed && !cl.chain) { seen.add(n); stack.push(n); }
    }
  }
  return out;
}
function adjChainsOf(group){
  const s = new Set();
  for (const k of group) for (const n of neighbors(k)) {
    const cl = S.cells.get(n);
    if (cl && cl.placed && cl.chain) s.add(cl.chain);
  }
  return [...s];
}
/* 不落子地预演放置结果 */
function analyze(k){
  const seen = new Set([k]), stack = [k], group = [];
  while (stack.length) {
    const cur = stack.pop(); group.push(cur);
    for (const n of neighbors(cur)) {
      if (seen.has(n)) continue;
      const cl = S.cells.get(n);
      if (cl && cl.placed && !cl.chain) { seen.add(n); stack.push(n); }
    }
  }
  return { group, adj: adjChainsOf(group) };
}

/* ---------- 核心动作 ---------- */
function foundGroup(group, chainId, player){
  const ch = S.chains[chainId];
  group.forEach(k => S.cells.get(k).chain = chainId);
  ch.size = group.length;
  ch.safe = ch.size >= threshold();
  S.everFounded.add(chainId);
  // 原版：开业者可免费获得该公司 1 股（库存无股则没有）
  if (ch.issued < RULES.shareCap) {
    ch.issued++;
    player.stocks[chainId] = (player.stocks[chainId] || 0) + 1;
  }
  addLog(`<b>${player.name}</b> 在 ${tileName(group[0])} 一带创立 <b>${brandOf(chainId).zh}</b>（${ch.size} 格，赠 1 股）`);
  toast(`${player.name} 创立 ${brandOf(chainId).zh}`);
}
function joinChain(group, chainId, player){
  const ch = S.chains[chainId];
  group.forEach(k => S.cells.get(k).chain = chainId);
  ch.size += group.length;
  ch.safe = ch.size >= threshold();
  addLog(`${player.name} 将 ${group.length} 格并入 <b>${brandOf(chainId).zh}</b>（现有 ${ch.size} 格）`);
}
function holdingsOf(cid){
  return S.players.map(p => ({ p, n: p.stocks[cid] || 0 })).filter(h => h.n > 0).sort((a, b) => b.n - a.n);
}
/* 分红点数：只有你的分红计入得分，倍率只放大分数、不影响现金 */
function awardDP(p, base, kind, size){
  if (p.isAI) return;
  const parts = dpFactors(kind, size);
  if(!RUN.classic && p===CP() && S.linkBonus>1)parts.unshift({l:'连击收购',v:S.linkBonus});
  if(RUN.h)factorH(parts,p,kind,size);
  const mul = parts.reduce((a, x) => a * x.v, 1);
  RUN.mergerMul = 1;
  let v = Math.round(base * mul);
  let capped = false;
  if (RUN.reg && RUN.reg.dpCap && v > RUN.reg.dpCap) { v = RUN.reg.dpCap; capped = true; }
  if (hasRelic('shortsell')) v += Math.round(size * 200);
  if(hasRelic("cashH"))p.cash+=Math.round(base*.1);
  RUN.dp += v;
  unlock('first_merge');
  if (kind === 'maj') unlock('majority');
  if (RUN.dp >= 50000) unlock('dp50k');
  showScorePop(kind === 'maj' ? '多数股分红' : '少数股分红', base, parts, v, capped,p.name);
  addLog(`<b>分红计分</b>：+${v.toLocaleString('en-US')} DP${parts.length ? '　' + parts.map(x => x.l + '×' + x.v.toFixed(2)).join(' ') : ''}`);
  if(S.payouts && fullMotionF() && !RUN.classic)return;
  const el = $('#dpCur'); if (el) el.textContent = Math.round(RUN.dp).toLocaleString('en-US');
  const fill = $('#dpFill');
  if (fill) {
    fill.style.width = Math.min(100, RUN.dp / RUN.target * 100) + '%';
    const bar = fill.parentNode;
    if (bar && bar.classList) {
      bar.classList.remove('pulse');
      void bar.offsetWidth;
      bar.classList.add('pulse');
      setTimeout(() => bar.classList.remove('pulse'), 700);
    }
  }
}
/* 计分分解：把 base × 倍率链 = 总分 一行行摊开 */
function showScorePop(title, base, parts, total, capped,who){
  const args=[title,base,parts,total,capped,who];
  if(S.payouts)S.payouts.push(args);else dividendE(...args);
}
/* 原版规则：被并购方的股东在领完奖金后，可自行决定换股还是变现 */
function askMergeChoice(o){
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'overlay';
    const m = document.createElement('div'); m.className = 'modal';
    m.style.maxWidth = '560px';
    m.innerHTML = `<div class="m-title">${o.owner} · 并购处置 · ${o.absName}</div>
      <div class="m-sub">${o.survName} 吞并了 ${o.absName}，你持有 ${o.n} 股。选择如何处理这些股票。</div>
      <div class="merge-opts">
        <button class="mopt" id="moConv" ${o.convShares > 0 ? '' : 'disabled'}>
          <div class="mo-h">换购</div>
          <div class="mo-b">${o.ratio[0]} : ${o.ratio[1]} 换 ${o.survName}</div>
          <div class="mo-r">可得 <b>${o.convShares}</b> 股${o.convCash ? ` ＋ 折现 ${money(o.convCash)}` : ''}</div>
        </button>
        <button class="mopt" id="moCash">
          <div class="mo-h">出售</div>
          <div class="mo-b">按 ${money(o.absPrice)}/股 结算</div>
          <div class="mo-r">可得 <b>${money(o.allCash)}</b></div>
        </button>
        <button class="mopt" id="moKeep">
          <div class="mo-h">继续持有</div>
          <div class="mo-b">保留 ${o.n} 股 ${o.absName}</div>
          <div class="mo-r">公司重新开业后<b>恢复生效</b></div>
        </button>
      </div>
      <div class="m-note">换购保住存续方话语权；出售立刻回血；继续持有则是押注这家公司将来重新开业——停业期间不计价格，重新开业后股票自动恢复。原版三种处置方式都在这里。</div>`;
    ov.appendChild(m); document.body.appendChild(ov);
    const done = v => { ov.remove(); resolve(v); };
    m.querySelector('#moConv').onclick = () => { if (o.convShares > 0) done('convert'); };
    m.querySelector('#moCash').onclick = () => done('cash');
    m.querySelector('#moKeep').onclick = () => done('keep');
  });
}

async function absorbChain(survId, absId){
  S.acquiredH=absId;S.payouts=[];
  const gen = S.gen;
  const surv = S.chains[survId], abs = S.chains[absId];
  const absBrand = brandOf(absId), survBrand = brandOf(survId);
  const absPrice = chainPrice(absId);
  const basis = RULES.bonusBasis === 'survivor'
      ? priceAt(survId, surv.size + abs.size)
      : absPrice;
  const holders = holdingsOf(absId);
  const lines = [];

  const newSize = surv.size + abs.size;
  if (holders.length) {
    const top = holders[0].n;
    const majors = holders.filter(h => h.n === top);
    const cut = v => Math.floor(v / 100) * 100;          // 原版：不足 100 元舍去
    if (majors.length > 1) {
      // 并列最大股东：多人平分 15 倍股价，且第二名无分红
      const each = cut(15 * basis / majors.length);
      majors.forEach(h => { h.p.cash += each; awardDP(h.p, each, 'maj', newSize); });
      lines.push(`并列最大（${majors.length} 人）：${majors.map(h => h.p.name).join('、')} 各得 ${money(each)}（平分 15 倍，无第二名分红）`);
    } else {
      const majEach = cut(RULES.majMul * basis);
      majors.forEach(h => { h.p.cash += majEach; awardDP(h.p, majEach, 'maj', newSize); });
      lines.push(`最大股东：${majors[0].p.name} 得 ${money(majEach)}`);
      const rest = holders.filter(h => h.n < top);
      if (rest.length) {
        const t2 = rest[0].n;
        const minors = rest.filter(h => h.n === t2);
        const minEach = cut(RULES.minMul * basis / minors.length);
        if (minEach > 0) {
          minors.forEach(h => { h.p.cash += minEach; awardDP(h.p, minEach, 'min', newSize); });
          lines.push(`第二大股东：${minors.map(h => h.p.name).join('、')} 各得 ${money(minEach)}`);
        }
      }
    }
  }
  // 股份处置：由股东自行选择"换股"或"变现"（原版规则）
  const ratio = hasRelic('swap') ? [3, 2] : [2, 1];
  let keptTotal = 0;
  for (const h of holders) {
    const p = h.p;
    const n = h.n;
    const avail = RULES.shareCap - surv.issued;
    const blocks = Math.min(Math.floor(n / ratio[0]), Math.max(0, Math.floor(avail / ratio[1])));
    const convShares = blocks * ratio[1];
    const restLeft = n - blocks * ratio[0];
    const convCash = restLeft * absPrice;
    const allCash = n * absPrice;

    let mode = 'cash';
    if (!p.isAI) {
      mode = await askMergeChoice({ owner:p.name,
        n, ratio, absName: absBrand.zh, survName: survBrand.zh,
        absPrice, convShares, convCash, allCash
      });
      if (gen !== S.gen) return { survId, absId, lines };
    } else {
      // 对手：换股后能拿到存续方多数才换，否则落袋为安
      const mine = p.stocks[survId] || 0;
      const tops = holdingsOf(survId);
      const top = tops.length ? tops[0].n : 0;
      mode = (convShares > 0 && mine + convShares > top) ? 'convert' : 'cash';
      if (aiLevel() >= 4 && !(convShares > 0)) mode = rollH() < 0.3 ? 'keep' : 'cash';
    }

    if (mode === 'keep') {
      keptTotal += n;                       // 股票留在停业公司，重新开业后恢复
      lines.push(`${p.name}：${n} 股 ${absBrand.zh} 继续持有（待公司重新开业）`);
      continue;
    }
    p.stocks[absId] = 0;
    if (mode === 'convert' && blocks > 0) {
      surv.issued += convShares;
      p.stocks[survId] = (p.stocks[survId] || 0) + convShares;
      if (convCash) p.cash += convCash;
      lines.push(`${p.name}：${blocks * ratio[0]} 股 ${absBrand.zh} 换得 ${convShares} 股 ${survBrand.zh}${convCash ? `，余 ${restLeft} 股折现 ${money(convCash)}` : ''}`);
    } else {
      p.cash += allCash;
      lines.push(`${p.name}：${n} 股 ${absBrand.zh} 变现 ${money(allCash)}`);
    }
  }
  const lostTiles=chainCells(absId);
  for (const cell of S.cells.values()) if (cell.chain === absId) cell.chain = survId;
  surv.size += abs.size;
  surv.safe = surv.size >= threshold();
  abs.size = 0; abs.safe = false;
  abs.issued = keptTotal;                   // 休眠股份仍占用发行额度，重新开业后可继续交易
  addLog(`<b>并购</b>：${survBrand.zh} 吞并 ${absBrand.zh} → ${surv.size} 格${surv.safe ? '（安全）' : ''}`);
  const payouts=S.payouts||[];S.payouts=null;
  let shown=false;
  try{shown=await mergerF(survId,absId,lostTiles,payouts)}catch(err){console.warn('并购动画',err)}
  if(!shown)payouts.forEach(a=>dividendE(...a));
  return { survId, absId, lines };
}
/* 原版：两家安全规模（≥11）的公司不能互相合并 */
function mergeIllegal(k){
  const { adj } = analyze(k);
  if (adj.length < 2) return false;
  let safeN = 0;
  for (const id of adj) if (S.chains[id] && S.chains[id].safe) safeN++;
  return safeN >= 2;
}
async function mergeChains(chainIds, group, player){
  const list = chainIds.map(id => S.chains[id])
    .sort((a, b) => (b.size - a.size) || (brandOf(a.id).tier - brandOf(b.id).tier));
  const surv = list[0], before = dealSnapshot(surv);
  if (group && group.length) joinChain(group, surv.id, player);
  const reports = [];
  for (let i = 1; i < list.length; i++) reports.push(await absorbChain(surv.id, list[i].id));
  const detail = reports.map(r => r.lines.join('；')).filter(Boolean).join(' ／ ');
  toast(`并购：${brandOf(surv.id).zh} 吸并 ${reports.map(r => brandOf(r.absId).zh).join('、')}`);
  dealReport(surv,reports,before,player);
  if (detail) addLog('　' + detail);
  checkEra();
}
function checkEra(){
  // 小盘肉鸽模式：品牌固定 7 家，不做纪元扩张
  return;
}
function recountSafe(){
  S.unlocked.forEach(id => { const ch = S.chains[id]; ch.safe = ch.size >= threshold(); });
}

/* ---------- 反垄断拆分：防止无限棋盘被单一连锁吞并后彻底停摆 ---------- */
function placedCount(){ let n = 0; for (const c of S.cells.values()) if (c.placed) n++; return n; }
function emptyCount(){ let n = 0; for (const c of S.cells.values()) if (!c.placed) n++; return n; }
/* 小盘模式：棋盘固定不扩张，牌堆抽完即停 */
function ensureSpace(){ /* no-op */ }
function chainCells(id){ const out = []; for (const [k, c] of S.cells) if (c.chain === id) out.push(k); return out; }
function largestComponentFrom(set){
  const seen = new Set(); let best = [];
  for (const s of set) {
    if (seen.has(s)) continue;
    const comp = [], q = [s]; seen.add(s);
    while (q.length) {
      const cur = q.pop(); comp.push(cur);
      for (const n of neighbors(cur)) if (set.has(n) && !seen.has(n)) { seen.add(n); q.push(n); }
    }
    if (comp.length > best.length) best = comp;
  }
  return best;
}
function checkTrust(actor){
  if (!RULES.trustBust.on) return;
  const placed = placedCount();
  for (const id of activeChains()) {
    const ch = S.chains[id];
    if (ch.size < RULES.trustBust.minSize) continue;
    if (ch.size <= placed * RULES.trustBust.ratio) continue;
    const brand = availableBrands()[0];
    if (!brand) return;
    const cells = chainCells(id);
    const seed = cells.slice().sort()[0];
    const dist = new Map([[seed, 0]]), q = [seed];
    while (q.length) {
      const cur = q.shift();
      for (const n of neighbors(cur)) {
        if (S.cells.get(n).chain === id && !dist.has(n)) { dist.set(n, dist.get(cur) + 1); q.push(n); }
      }
    }
    const target = Math.floor(cells.length * 0.45);
    const sorted = [...dist.entries()].sort((a, b) => b[1] - a[1]);
    const comp = largestComponentFrom(new Set(sorted.slice(0, target).map(e => e[0])));
    if (comp.length < 2 || comp.length > cells.length - 2) return;
    comp.forEach(k => S.cells.get(k).chain = brand);
    ch.size -= comp.length; ch.safe = ch.size >= threshold();
    const nb = S.chains[brand]; nb.size = comp.length; nb.safe = nb.size >= threshold();
    addLog(`<b>反垄断拆分</b>：${brandOf(id).zh} 占比过高，剥离 ${comp.length} 格成立 <b>${brandOf(brand).zh}</b>`);
    toast(`反垄断：${brandOf(brand).zh} 自 ${brandOf(id).zh} 剥离`);
    return;
  }
}

/* ---------- 出牌 ---------- */
async function doPlay(playerIdx, k){
  const gen = S.gen;
  const p = S.players[playerIdx];
  const i = p.hand.indexOf(k);
  if (i < 0) return;
  const cell0 = S.cells.get(k);
  if (!cell0 || cell0.placed) return;          // 同一格绝不允许落两次，否则链规模会重复计数
  p.hand.splice(i, 1);
  S.plays++;
  const cell = cell0;
  cell.placed = true; cell.chain = null;
  paintBoard();
  const cel = document.querySelector('.cell[data-k="' + k + '"]');
  if (cel) { cel.classList.add('flash'); spawnRing(cel); setTimeout(() => cel.classList.remove('flash'), 480); }
  scrollCellIntoView(k);
  await sleep(110);
  if (gen !== S.gen) return;                     // 期间重开 / 结算过
  if (cell.chain) return;                        // 期间已被其他行动并入连锁，本次不再重复计入

  const group = orphanGroup(k);
  const adj = adjChainsOf(group);

  if (adj.length === 0) {
    if (group.length >= 2) {
      const avail = availableBrands();
      if (avail.length) {
        let pick = null;
        if (p.isAI) pick = aiChooseBrand(p, avail);
        else pick = await askBrand(avail);
        if (gen !== S.gen) return;
        if (pick) foundGroup(group, pick, p);
        else addLog(`${p.name} 打出 ${tileName(k)}（孤立地块，暂不建链）`);
      } else {
        addLog(`${p.name} 打出 ${tileName(k)}（无可用品牌，暂存为孤立地块）`);
      }
    } else {
      addLog(`${p.name} 打出 ${tileName(k)}`);
    }
  } else if (adj.length === 1) {
    joinChain(group, adj[0], p);
  } else {
    S.linkBonus=p.isAI?1:1+Math.min(2,S.combo||0)*.25;
    try{await mergeChains(adj, group, p)}finally{if(S.gen===gen)S.linkBonus=1}
  }
  if(gen!==S.gen)return;
  if(!p.isAI&&adj.length===1&&traitH("land"))p.cash+=180;
  if(!p.isAI&&cell.chain&&adj.length===0&&hasRelic("buildH"))p.cash+=450;
  if(!p.isAI&&adj.length===1&&hasRelic("rentH"))p.cash+=120;
  pulsePlay(p,k,adj.length>1?"并购":adj.length?"扩张":"创立");
  checkTrust(p);
  checkEra();
  renderAll();
}

async function flyTileToCell(k){
  if(deskRead('fast',false))return;
  const t = document.querySelector('.htile[data-k="' + k + '"]');
  const cell = document.querySelector('.cell[data-k="' + k + '"]');
  if (!t || !cell) return;
  const r1 = t.getBoundingClientRect(), r2 = cell.getBoundingClientRect();
  const g = document.createElement('div');
  g.className = 'fly-tile';
  g.textContent = t.textContent;
  g.style.left = (r1.left + r1.width / 2) + 'px';
  g.style.top = (r1.top + r1.height / 2) + 'px';
  document.body.appendChild(g);
  await sleep(170);                       // 举手
  g.classList.add('fly');
  g.style.left = (r2.left + r2.width / 2) + 'px';
  g.style.top = (r2.top + r2.height / 2) + 'px';
  await sleep(300);                       // 落下
  g.remove();
}
async function humanPlace(k){
  if (S.busy || S.over) return;
  if (!isHumanTurn() || S.phase !== 'play') return;
  if (S.plays >= RULES.playMax) return;
  if (!CP().hand.includes(k)) return;
  if (!S.cells.get(k) || S.cells.get(k).placed) return;
  if (mergeIllegal(k)) { toast('这条链会让两家安全公司合并，规则不允许'); return; }
  S.busy = true;
  const gen = S.gen;
  await flyTileToCell(k);
  if (gen !== S.gen) return;
  await doPlay(S.turn, k);
  if (gen !== S.gen) return;
  if (S.plays >= RULES.playMax) S.phase = 'buy';
  S.busy = false;
  renderAll();
}
function onCellClick(k){
  if (!isHumanTurn() || S.phase !== 'play' || S.busy) return;
  if (CP().hand.includes(k) && !S.cells.get(k).placed) humanPlace(k);
}
function discardDead(k){
  if (S.busy || !isHumanTurn() || S.phase !== 'play') return;
  if (!S.cells.get(k) || !S.cells.get(k).placed) return;
  const p = CP();
  const i = p.hand.indexOf(k); if (i < 0) return;
  p.hand.splice(i, 1);
  const t = S.deck.pop(); if (t) p.hand.push(t);
  addLog(`弃掉死牌 ${tileName(k)}，补抽 ${t ? '1 张' : '失败（牌堆已空）'}`);
  renderAll();
}