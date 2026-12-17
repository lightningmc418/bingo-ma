/* ===== AI ===== */
/* ---------- AI ---------- */
function aiLevel(){
  const off = (RUN.mode && RUN.mode.lvOffset) || 0;
  return Math.min(5, Math.max(0, (RUN.year || 1) - 1 + off));
}

/* 基础启发式（Lv.0 使用） */
function scoreTile(p, k){
  const { group, adj } = analyze(k);
  const my = c => p.stocks[c] || 0;
  let score = 0;
  if (adj.length === 0) {
    if (group.length >= 2) {
      if (!availableBrands().length) return -20;
      score = 28 + (S.turnNo <= 4 ? 12 : 0);
    } else score = 4;
  } else if (adj.length === 1) {
    const c = S.chains[adj[0]];
    score = 24 + c.size * 0.6 + my(adj[0]) * 36 + group.length * 4;
    if (!c.safe && c.size + group.length >= threshold()) score += 28;
    if (my(adj[0]) === 0) score -= 10;
  } else {
    const sorted = adj.map(id => S.chains[id]).sort((a, b) => b.size - a.size);
    const surv = sorted[0], abs = sorted.slice(1);
    score = 55 + my(surv.id) * 46 + surv.size * 0.5;
    for (const a of abs) score += my(a.id) * 32 + 14;
    if (!surv.safe && surv.size + group.length >= threshold()) score += 20;
  }
  return score;
}

/* 期望收益评估：把"这一手能拿到多少钱、又会送给对手多少钱"折成分数 */
function evalPlacement(p, k){
  const { group, adj } = analyze(k);
  const me = p.id;
  let val = group.length * 7;
  if (adj.length === 0) {
    if (group.length >= 2) val += availableBrands().length ? 30 : -26;
    return val;
  }
  if (adj.length === 1) {
    const id = adj[0], ch = S.chains[id];
    const mine = p.stocks[id] || 0;
    val += ch.size * 0.8 + mine * 34 + group.length * 6;
    if (!ch.safe && ch.size + group.length >= threshold()) val += 24;
    if (mine === 0) val -= 9;
    return val;
  }
  // 并购：按存续规模估分红
  const list = adj.map(id => S.chains[id]).sort((a, b) => b.size - a.size);
  const surv = list[0];
  const newSize = surv.size + list.slice(1).reduce((a, c) => a + c.size, 0) + group.length;
  const basis = priceOf(newSize, brandOf(surv.id).tier);
  let myGain = 0, oppGain = 0;
  for (const a of list.slice(1)) {
    const holders = holdingsOf(a.id);
    if (!holders.length) continue;
    const top = holders[0].n;
    const majors = holders.filter(h => h.n === top);
    const majEach = Math.floor(RULES.majMul * basis / majors.length);
    const rest = holders.filter(h => h.n < top);
    let minEach = 0;
    if (rest.length) {
      const t2 = rest[0].n;
      minEach = Math.floor(RULES.minMul * basis / rest.filter(h => h.n === t2).length);
    }
    for (const h of holders) {
      let gain = 0;
      if (h.n === top) gain = majEach;
      else if (rest.length && h.n === rest[0].n) gain = minEach;
      if (h.p.id === me) myGain += gain; else oppGain += gain;
    }
  }
  val += myGain * 0.032 - oppGain * (0.020 + 0.010 * aiLevel()) + surv.size * 1.1;
  return val;
}
/* 当前领跑者（用于"压制第一名"的策略） */
function aiLeader(excludeId){
  const list = S.players.filter(p => !p.bankrupt && p.id !== excludeId);
  if (!list.length) return null;
  return list.slice().sort((a, b) => netWorth(b) - netWorth(a))[0];
}

function pickBestTile(p, cands){
  const lv = aiLevel();
  const leader = lv >= 3 ? aiLeader(p.id) : null;
  let best = null, bestScore = -1e9;
  for (const k of cands) {
    const base = scoreTile(p, k);
    let sc = lv >= 1 ? base * 0.45 + evalPlacement(p, k) : base;
    const style = investor(p), links = analyze(k).adj;
    if(style===0 && links.length>1) sc+=24;
    if(style===1 && links.length===1 && p.stocks[links[0]]) sc+=18;
    if(style===2 && !links.length && analyze(k).group.length>1) sc+=16;
    if (leader && lv >= 3) {
      // 压制：优先选择能削减领先者收益、或能截断其连锁扩张的落点
      const { group, adj } = analyze(k);
      const leadHeld = adj.some(id => (leader.stocks[id] || 0) > 0);
      if (adj.length >= 2 && leadHeld) sc += 26 * (lv >= 4 ? 1.4 : 1);
      if (adj.length === 1 && !S.chains[adj[0]].safe && S.chains[adj[0]].size + group.length >= threshold()
          && (leader.stocks[adj[0]] || 0) > 0) sc += 18;
    }
    if (sc > bestScore) { bestScore = sc; best = k; }
  }
  return bestScore < -18 ? null : best;
}

function aiChooseBrand(p, avail){
  const lv = aiLevel();
  const sorted = [...avail].sort((a, b) => brandOf(b).tier - brandOf(a).tier);
  if (lv < 1) return sorted[Math.floor(rollH() * sorted.length)];
  const cap = Math.max(500, p.cash * 0.3);
  const aff = sorted.filter(id => priceOf(2, brandOf(id).tier) <= cap);
  return aff[0] || sorted[sorted.length - 1];
}

function aiBuy(p){
  if(p.noLiquidate)return;
  const lv = aiLevel();
  const cap = RULES.buyMax + (lv >= 2 ? 1 : 0);
  for (let i = 0; i < cap; i++) {
    const reserve = (lv >= 3 ? upkeepOf(p) + 120 : 0) + (investor(p)===1 ? 450 : 0);   // 高等级会留过冬粮
    let best = null, bestScore = -1e9;
    for (const id of activeChains()) {
      const ch = S.chains[id], price = chainPrice(id);
      if (!canTrade(id) || ch.issued >= RULES.shareCap) continue;
      if (price > p.cash - reserve) continue;
      const mine = p.stocks[id] || 0;
      const holders = holdingsOf(id);
      const top = holders.length ? holders[0].n : 0;
      const lead = aiLevel() >= 2 ? aiLeader(p.id) : null;
      let sc = ch.size * 1.1 + mine * 2;
      if(investor(p)===0 && !ch.safe) sc+=12;
      if(investor(p)===1) sc+=Math.min(ch.size,14);
      if(investor(p)===2) sc+=Math.max(0,22-price/35);
      if(investor(p)===3 && top && mine<=top && top-mine<=2) sc+=25;
      if (mine > 0 && mine >= top) sc += 34;                        // 已是多数，加厚护城河
      else if (mine > 0) sc += Math.max(0, 10 - (top - mine)) * 3.4; // 逼近多数
      else sc += 4;                                                  // 空仓入场要不要？
      if (!ch.safe && ch.size >= threshold() - 2) sc += 18;          // 临近并购，先抢座
      if (ch.safe) sc -= 14;                                         // 安全链吃不到分红
      const lv = aiLevel();
      if (lead && lv >= 2) {
        const leadN = lead.stocks[id] || 0;
        if (leadN > 0) sc += 6;                                      // 领先者持仓的链值得介入
        if (leadN >= top && top >= 2) sc += 10 * (lv >= 4 ? 1.5 : 1); // 直接抢他的多数股
      }
      sc -= price * 0.006;
      if (sc > bestScore) { bestScore = sc; best = { id, price }; }
    }
    if (!best) break;
    p.cash -= best.price;
    S.chains[best.id].issued++;
    p.stocks[best.id] = (p.stocks[best.id] || 0) + 1;
    S.buys++;
  }
  addLog(`${p.name} 完成购股`);
}

/* Lv.4+：对手也会发动敌意收购，逼你交出多数股 */
/* ---------- AI 回合驱动 ---------- */
function aiBank(p){
  if (!RUN.mode.aiSkill || p.noLiquidate || RUN.classic) return;
  const need = upkeepOf(p);
  if (p.cash < need * 1.5) {
    const room = 4000 - (p.aiDebt || 0);
    if(room<=0)return;
    const amt = Math.min(room,Math.max(Math.round(need * 5), 2000));
    p.cash += amt;
    p.aiDebt = (p.aiDebt || 0) + amt;
    addLog(`${p.name} 向银行拆借 ${money(amt)}`);
  }
}
function aiAggression(p){
  if (!RUN.mode.aiSkill || RUN.aiSqueezedTurn) return;
  if ((RUN.aiSqueezeCount || 0) >= 1) return;        // 每财年最多抽贷 1 次
  const me = FH();
  const pressure = upkeepOf(me) * 2 + interestDue();
  if (me.cash >= pressure) return;
  if (rollH() > RUN.mode.squeeze) return;
  me.squeeze = 3;
  RUN.aiSqueezedTurn = true;
  RUN.aiSqueezeCount = (RUN.aiSqueezeCount || 0) + 1;
  addLog(`<b>${p.name} 收紧信贷</b>：你下回合运营成本 ×3（本财年对手抽贷机会已用完）`);
  toast(`${p.name} 收紧信贷：下回合成本 ×3`);
}
async function aiTurn(p){
  const gen = S.gen;
  S.busy = true;
  renderAll();
  for (let i = 0; i < 3; i++) {
    const dead = p.hand.filter(k => (S.cells.get(k) && S.cells.get(k).placed) || mergeIllegal(k));
    if (dead.length) {
      const dk = dead[0];
      p.hand.splice(p.hand.indexOf(dk), 1);
      const t = S.deck.pop(); if (t) p.hand.push(t);
    }
    if (!dead.length) break;
  }
  aiBank(p);
  let guard = 0;
  while (S.plays < RULES.playMax && guard++ < 6 && !S.over) {
    if (gen !== S.gen) return;
    const cands = p.hand.filter(k => S.cells.get(k) && !S.cells.get(k).placed && !mergeIllegal(k));
    if (!cands.length) break;
    const best = pickBestTile(p, cands);
    if (best == null) break;
    // 思考：停顿 + 卡片状态提示，让玩家看清对手在做什么
    p.thinking = true;
    renderAll();
    await aiWait(480 + Math.random() * 340);
    if (gen !== S.gen) return;
    p.thinking = false;
    await doPlay(p.id, best);
    if (gen !== S.gen) return;
    await aiWait(340);
    if (gen !== S.gen) return;
  }
  S.phase = 'buy';
  p.thinking = true;
  renderAll();
  await aiWait(460);
  if (gen !== S.gen) return;
  aiBuy(p);
  p.thinking = false;
  renderAll();
  await aiWait(300);
  if (gen !== S.gen) return;
  if (aiLevel() >= 4) {
    p.thinking = true;
    renderAll();
    await aiWait(420);
    if (gen !== S.gen) return;
    p.thinking = false;
  }
  await aiHostile(p);
  renderAll();
  await aiWait(260);
  if (gen !== S.gen) return;
  S.busy = false;
  aiAggression(p);
  finishTurn();
}

async function aiHostile(p){
  if (aiLevel() < 4 || S.over) return;
  const pairs = hostilePairs();
  if (!pairs.length) return;
  const cost = 1100 + 500 * (RUN.year - 1);
  if (p.cash < cost * 2.2) return;
  let best = null, bestGain = 0;
  for (const [a, b] of pairs) {
    const surv = S.chains[a].size >= S.chains[b].size ? a : b;
    const abs = surv === a ? b : a;
    const lead = aiLeader(p.id);
    const strip = lead ? (lead.stocks[abs] || 0) * 90 + (lead.stocks[surv] || 0) * 40 : 0;
    const gain = (p.stocks[abs] || 0) * 320 + (p.stocks[surv] || 0) * 110 + strip;
    if (gain > bestGain) { bestGain = gain; best = [surv, abs]; }
  }
  if (!best || bestGain < 480) return;
  p.cash -= cost;
  addLog(`<b>${p.name} 发动敌意收购</b>：${brandOf(best[0]).zh} 吞并 ${brandOf(best[1]).zh}`);
  await absorbChain(best[0], best[1]);
}
