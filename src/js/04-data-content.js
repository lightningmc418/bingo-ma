/* ===== 新闻事件/成就/模式/监管年/遗物 ===== */
/* ---------- 成就 ---------- */
const ACH_KEY = 'acq_ach_v1';
const ACHIEVEMENTS = [
  { id:'first_merge', name:'第一桶金',   desc:'吃到第一次并购分红' },
  { id:'majority',    name:'绝对控股',   desc:'以多数股身份拿到分红' },
  { id:'hostile',     name:'野蛮人',     desc:'发动一次敌意收购' },
  { id:'hunter',      name:'猎手',       desc:'让一名对手现金链断裂' },
  { id:'squeeze_win', name:'抽贷收网',   desc:'因你断贷而让对手破产' },
  { id:'all_out',     name:'一网打尽',   desc:'同一财年让所有对手出局' },
  { id:'victory',     name:'最大赢家',   desc:'达成终局胜利条件' },
  { id:'hell_victory',name:'地狱归来',   desc:'在地狱开局获胜' },
  { id:'year5',       name:'五年计划',   desc:'打到第 5 财年' },
  { id:'year8',       name:'长跑者',     desc:'打到第 8 财年' },
  { id:'debt_clear',  name:'无债一身轻', desc:'还清全部贷款' },
  { id:'deposit',     name:'理财达人',   desc:'理财到期兑付一次' },
  { id:'bond_default',name:'踩雷',       desc:'持有的债券发生违约' },
  { id:'dp50k',       name:'五万点',     desc:'单财年 DP 突破 50,000' },
  { id:'classic_champ', name:'经典冠军',   desc:'在经典并购模式拿下净资产第一' },
  { id:'tycoon',      name:'富可敌国',   desc:'通关时净资产越过该模式的财富成就线' },
  { id:'multi',       name:'多人同乐',   desc:'开启一局本地多人对局' },
  { id:'modded',      name:'模组玩家',   desc:'用创意工坊的 Mod 开一局' },
  { id:'party8',      name:'高朋满座',   desc:'开一局 8 人对局' },
  { id:'concede',     name:'商业认输',   desc:'在现金不足时主动选择破产' },
  { id:'relicfull',   name:'藏品齐身',   desc:'集满全部 5 个遗物槽位' },
  { id:'squeeze_use', name:'银行杀手',   desc:'使用一次断贷施压技能' },
  { id:'hostile2',    name:'收购狂人',   desc:'同一局发动 2 次敌意收购' },
  { id:'overachieve', name:'超额达标',   desc:'单财年 DP 超过目标线的 150%' },
  { id:'tut_done',    name:'出师',       desc:'完成新手教程，解锁肉鸽模式' }
];
function achLoad(){
  try { return JSON.parse(localStorage.getItem(ACH_KEY) || '{}'); } catch (e) { return {}; }
}
function achSave(o){
  try { localStorage.setItem(ACH_KEY, JSON.stringify(o)); } catch (e) {}
}
function unlock(id){
  if(window.lessonRunning)return;
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (!a) return;
  const got = achLoad();
  if (got[id]) return;
  got[id] = Date.now();
  achSave(got);
  toast(`成就解锁 · ${a.name}`, 'ach');
  addLog(`<b>成就解锁</b>：${a.name} — ${a.desc}`);
}
function showAchievements(){
  const got = achLoad();
  const n = ACHIEVEMENTS.filter(a => got[a.id]).length;
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '720px';
  m.innerHTML = `<div class="m-title">成就</div>
    <div class="m-sub">已解锁 ${n} / ${ACHIEVEMENTS.length}</div>
    <div class="ach-grid" id="achGrid"></div>
    <div class="m-close"><button class="btn primary" id="achClose">关闭</button></div>`;
  const g = m.querySelector('#achGrid');
  ACHIEVEMENTS.forEach(a => {
    const on = !!got[a.id];
    const d = document.createElement('div');
    d.className = 'ach ' + (on ? 'on' : 'lock');
    d.innerHTML = `<div class="ach-tag">${on ? '已解锁' : '未解锁'}</div>
      <div class="ach-name">${a.name}</div>
      <div class="ach-desc">${a.desc}</div>`;
    g.appendChild(d);
  });
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#achClose').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ---------- 三种开局模式 ---------- */
const MODES = [
  { id:'classic', name:'经典并购', tag:'新手入门', color:'#8FA0B8', classic:true,
    desc:'原汁原味的并购：12×9 大盘，只比净资产。没有负债、银行、遗物与年度目标，先把规则玩明白。',
    cash:6000, debt:0, credit:0, aiCash:6000, targetMul:0, winNet:0, aiSkill:0, squeeze:0 },
  { id:'rookie', name:'肉鸽入门', tag:'比标准低一档', color:'#5c8a4a',
    desc:'肉鸽玩法的温和版：现金更厚、目标线更低、对手更弱。建议先打一局「经典并购」再过来，作为肉鸽玩法的第一站。',
    cash:6000, debt:0, credit:300, aiCash:5600, targetMul:0.92, winNet:70000,
    aiSkill:0, squeeze:0.15, lvOffset:0 },
  { id:'normal', name:'稳健开局', tag:'标准', color:'#3e7a3e',
    desc:'无负债，但对手起手更厚、目标线更陡，而且从第一年就会算分红账。',
    cash:5200, debt:0, credit:300, aiCash:6800, targetMul:1.12, winNet:85000,
    aiSkill:1, squeeze:0.28, lvOffset:1 },
  { id:'debt', name:'负债开局', tag:'逆风翻盘', color:'#D8B45F',
    desc:'开局欠银行 ¥8,000、现金只有 ¥3,000。对手起手更厚、段位更高，每财年还会主动抽你一次贷。',
    cash:3000, debt:8000, credit:900, aiCash:8600, targetMul:1.28, winNet:78000,
    aiSkill:1, squeeze:0.5, lvOffset:2 },
  { id:'hell', name:'地狱开局', tag:'极低胜率', color:'#E2675A',
    desc:'欠款 ¥9,600 已吃掉 96% 的授信额度，再滚两期利息就会强制平仓；对手现金最厚、段位最高，每财年还会主动抽你一次贷。',
    cash:2200, debt:9600, credit:900, aiCash:9000, targetMul:1.28, winNet:50000,
    aiSkill:1, squeeze:0.55, lvOffset:2 }
];

/* ---------- 监管年（对应 Boss 盲注：直接破坏你的打法） ---------- */
const REGS = [
  { id:'noHostile', name:'并购审查', desc:'本年不得发动敌意收购' },
  { id:'cap',       name:'分红上限', desc:'单次并购计入 DP 封顶 ¥4,000', dpCap:4000 },
  { id:'cost2',     name:'合规审计', desc:'本年运营成本 ×2', costMul:2 },
  { id:'buyMinus',  name:'牌照收紧', desc:'本年购股上限 −1', buyMinus:1 },
  { id:'noDiv',     name:'股息税',   desc:'本年股息归零', noDiv:true },
  { id:'weakMul',   name:'反垄断加压', desc:'本年所有倍率 ×0.7', dpMul:0.7 },
  { id:'storm',     name:'清算风暴', desc:'本年运营成本 ×1.6，对手起手现金 −30%', costMul:1.6, aiCashCut:0.7 }
];

/* ---------- 遗物 ---------- */
const RELIC_SLOTS = 5;
const RARITY_NAME = { common:'普通', rare:'稀有', legend:'传奇' };
const RARITY_PRICE = { common:1200, rare:2400, legend:4200 };
const RELICS = [
  { id:'parachute', name:'金色降落伞', tag:'资源', rarity:'common', short:'伞', desc:'每个财年开始，额外获得 ¥2,500 现金' },
  { id:'boardroom', name:'董事席位',   tag:'资源', rarity:'common', short:'席', desc:'每财年起手手牌 +2 张' },
  { id:'market',    name:'做市商',     tag:'资源', rarity:'common', short:'市', desc:'每回合购股上限 +1' },
  { id:'intel',     name:'情报网',     tag:'规则', rarity:'common', short:'情', desc:'解除战争迷雾，可看到对手持股与现金' },
  { id:'premium',   name:'多数股溢价', tag:'倍率', rarity:'rare',   short:'多', desc:'多数股分红计入 DP 时 ×1.6' },
  { id:'alliance',  name:'少数股联盟', tag:'倍率', rarity:'rare',   short:'少', desc:'少数股分红计入 DP 时 ×2.2' },
  { id:'scale',     name:'规模红利',   tag:'倍率', rarity:'rare',   short:'规', desc:'存续连锁每满 10 格，DP 再 ×1.1（可叠乘）' },
  { id:'antitrust', name:'反垄断豁免', tag:'规则', rarity:'rare',   short:'豁', desc:'安全规模 +4，并购窗口更长' },
  { id:'swap',      name:'换股协议',   tag:'规则', rarity:'rare',   short:'换', desc:'被并购方股份按 3:2 转换（原 2:1）' },
  { id:'gloves',    name:'白手套',     tag:'规则', rarity:'rare',   short:'白', desc:'每财年前 2 次敌意收购免于反垄断调查（第 3 次起照常受罚）' },
  { id:'hostile',   name:'敌意收购',   tag:'规则', rarity:'rare',   short:'敌', desc:'<b>一次性技能</b>：强行合并两家相邻连锁，规模大的一方存续（用后消失，可再次购入；每次使用都会招来反垄断调查）' },
  { id:'squeeze',   name:'断贷施压',   tag:'规则', rarity:'rare',   short:'贷', desc:'<b>一次性技能</b>：指定对手本回合运营成本 ×3、禁止购股与抛股补缴（使用后消失，可再次购入）' },
  { id:'lobby',     name:'国会游说',   tag:'倍率', rarity:'legend', short:'游', desc:'所有分红倍率再 ×1.5（最终乘区）' },
  { id:'shortsell', name:'做空机构',   tag:'倍率', rarity:'legend', short:'空', desc:'每次并购额外获得「被并购方规模 ×200」DP' }
];
const RELIC_MAP = {}; RELICS.forEach(r => RELIC_MAP[r.id] = r);
function hasRelic(id){ return RUN.relics.includes(id); }
function buyMaxNow(){ return Math.max(1, RULES.buyMax + (hasRelic('market') ? 1 : 0) - (RUN.buyPenalty || 0) - (RUN.reg && RUN.reg.buyMinus ? 1 : 0)); }
function handSizeNow(){ return RULES.startHand + (RUN.h?.study===RUN.year?2:0) - (traitH('land')?1:0) + (hasRelic('boardroom') ? 2 : 0); }
function dpFactors(kind, size){
  const parts = [];
  for (const c of combinations()) if(c.ids.every(hasRelic) && (!c.kind || c.kind===kind)) parts.push({l:c.name,v:c.mul});
  if (kind === 'maj' && hasRelic('premium')) parts.push({ l:'多数股溢价', v:1.6 });
  if (kind === 'min' && hasRelic('alliance')) parts.push({ l:'少数股联盟', v:2.2 });
  if (hasRelic('scale')) {
    const n = Math.floor(size / 10);
    if (n > 0) parts.push({ l:`规模红利 ×${n}`, v:Math.pow(1.1, n) });
  }
  if (hasRelic('lobby')) parts.push({ l:'国会游说', v:1.5 });
  if (RUN.mergerMul && RUN.mergerMul !== 1) parts.push({ l:'并购潮', v:RUN.mergerMul });
  if (RUN.reg && RUN.reg.dpMul) parts.push({ l:RUN.reg.name, v:RUN.reg.dpMul });
  return parts;
}
