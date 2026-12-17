/* ===== 引擎横幅与基础工具 ===== */
/* =========================================================================
   宾果 · M&A  —  单文件原型（模块化源码，tools/build_game.py 拼接）
   ========================================================================= */

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 多人助手：当前行动者 ---------- */
const CP = () => S.players[S.turn];                      // 当前行动玩家（人或 AI）
const isHumanTurn = () => !!S.players[S.turn] && !S.players[S.turn].isAI;
const FH = () => S.players[RUN.firstHuman || 0];         // 1 号位（首个真人座位，桌面共担资金/债务的承担者）

/* ---------- 跨模块待生效配置（多人人数 / 创意工坊 Mod） ---------- */
let PENDING_HUMANS = 1;                                  // 下局人类玩家数（大厅/工坊设置）
let PENDING_MOD = null;                                  // 下局应用的 Mod（工坊选择）
