/* ===== 规则参数与局内状态 ===== */
/* ---------- 规则参数（可调） ---------- */
const RULES = {
  startCash: 6000,
  startHand: 6,
  playMax: 3,
  buyMax: 3,
  shareCap: 25,
  safeAt: 11,
  majMul: 10,
  minMul: 5,
  bonusBasis: 'survivor',
  trustBust: { on: false, ratio: 0.55, minSize: 24 },
  board: { cols: 10, rows: 8 },  // 中盘：80 格，给 7 条连锁留出共存空间
  turnsPerYear: 12,              // 每财年每人行动上限（棋盘先满则提前结算）
  aiCount: 2
};
const BASE_RULES = JSON.parse(JSON.stringify(RULES));   // 创意工坊 Mod 会改写 RULES，每局开始先复位

/* ---------- 局内状态（Roguelike 层） ---------- */
const RUN = {
  year: 1, dp: 0, target: 8000, totalDP: 0,
  humans: 1,                                 // 人类玩家数（本地多人 2-4）
  seatTurns: [],                             // 每个人类座位本财年已用回合
  playerTurns: 0, relics: [], hostileUsed: 0, hostileThisTurn: false,
  mergerMul: 1, buyPenalty: 0,
  credit: 300, debt: 0, deposits: [], bonds: [], debtPaid: 0, capitalized: 0, arrears: 0,
  mode: null, aiSqueezedTurn: false,
  over: false, bestYear: 0
};

/* ---------- 新闻事件（有预告，不是纯运气） ---------- */
const NEWS = [
  { id:'probe',  kind:'bad',  title:'监管调查',   text:'{c} 遭反垄断调查，股价重挫 35%',  mod:-0.35, turns:2 },
  { id:'boom',   kind:'good', title:'行业利好',   text:'{c} 签下政府大单，股价走高 30%',  mod:0.30,  turns:2 },
  { id:'panic',  kind:'bad',  title:'市场恐慌',   text:'全线抛售，所有上市连锁股价 −15%',  mod:-0.15, turns:1 },
  { id:'rally',  kind:'good', title:'牛市情绪',   text:'资金涌入，所有上市连锁股价 +20%',  mod:0.20,  turns:1 },
  { id:'freeze', kind:'bad',  title:'流动性枯竭', text:'{c} 股票停牌，年终兑现只按 60% 计',  freeze:true },
  { id:'wave',   kind:'good', title:'并购潮',     text:'下一笔并购分红 ×1.3',             mergerMul:1.3 },
  { id:'crunch', kind:'bad',  title:'信贷紧缩',   text:'本年度购股上限 −1',               buyPenalty:1 },
  { id:'subsidy',kind:'good', title:'财政补贴',   text:'当局发放补贴，立即获得 ¥2,000',   grant:2000 }
];
