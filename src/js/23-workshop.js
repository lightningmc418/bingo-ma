/* ===== 创意工坊（全屏拟物大厅，SC2 游戏大厅网格排版）===== */
/* ---------- Mod 数据源（三级） ----------
   1. mods/ 文件夹（在线网页版 & 桌面版自动 fetch 加载 —— 类似 MC 的 mods 文件夹丢文件）
   2. 构建时嵌入副本（单文件直开时兜底，build_game.py 扫描 mods/ 注入）
   3. 用户导入（游戏内导入 JSON / 文件，存 localStorage）
   Mod JSON 字段：id/name/author/version/desc/players/rules(规则补丁)，示例见 mods/mod-vegas.json
*/
const EMBEDDED_MODS = /*__EMBEDDED_MODS__*/[];
let FOLDER_MODS = [];                    // mods/ 文件夹在线加载结果
let USER_MODS = [];
try { USER_MODS = JSON.parse(localStorage.getItem('bm_mods') || '[]'); } catch(e) { USER_MODS = []; }

/* 扫描游戏目录的 mods/ 文件夹（file:// 直开会失败，静默降级到嵌入副本） */
async function loadModsFolder(){
  try {
    const idx = await fetch('./mods/index.json', { cache:'no-store' });
    if (!idx.ok) throw new Error('no index');
    const manifest = await idx.json();
    const names = manifest.mods || [];
    const loaded = await Promise.all(names.map(async n => {
      try {
        const r = await fetch('./mods/' + n, { cache:'no-store' });
        if (!r.ok) return null;
        const md = await r.json();
        md._file = n;
        md._folder = true;
        return md;
      } catch(e) { return null; }
    }));
    FOLDER_MODS = loaded.filter(Boolean);
  } catch(e) { FOLDER_MODS = []; }
  return FOLDER_MODS;
}
function folderModsLive(){ return FOLDER_MODS.length > 0; }

/* 三级合并：文件夹（最高优先） > 嵌入副本 > 用户导入；按 id 去重 */
function allMods(){
  const seen = new Set(), out = [];
  for (const md of FOLDER_MODS.concat(EMBEDDED_MODS).concat(USER_MODS)) {
    if (seen.has(md.id)) continue;
    seen.add(md.id);
    out.push(md);
  }
  return out;
}
function saveUserMods(){ localStorage.setItem('bm_mods', JSON.stringify(USER_MODS)); }

/* 把 Mod 规则补丁应用到开局模式（返回补丁后的模式副本，不动原模式） */
function applyModToMode(mode, mod){
  const m = Object.assign({}, mode);
  const r = (mod && mod.rules) || {};
  if (r.cashMul != null) m.cash = Math.round((mode.cash || 5000) * r.cashMul);
  if (r.debtMul != null && mode.debt) m.debt = Math.round(mode.debt * r.debtMul);
  if (r.creditMul != null) m.credit = Math.round((mode.credit || 300) * r.creditMul);
  if (r.targetMul != null) m.targetMul = (mode.targetMul || 1) * r.targetMul;
  if (r.aiCashMul != null) m.aiCash = Math.round((mode.aiCash || 5000) * r.aiCashMul);
  if (r.aiSkill != null) m.aiSkill = r.aiSkill;
  if (r.turnsPerYear != null) m.turnsPerYear = r.turnsPerYear;
  return m;
}

/* ---------- 全屏拟物大厅 ---------- */
const WS_HERO_COLS = [['#a8822f', '#6e5a40'], ['#3e7a3e', '#2c5230'], ['#b03a2e', '#7a2a20'], ['#4a7fb5', '#2f5580'], ['#7d5aa0', '#57406e']];
function wsHeroCol(md){
  let h = 0;
  for (const ch of md.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return WS_HERO_COLS[h % WS_HERO_COLS.length];
}
let _wsSel = null, _wsFilter = 'all', _wsHumans = 1, _wsSeats = null;
async function showWorkshop(){
  await loadModsFolder();                       // 每次进入工坊都扫一遍 mods/ 文件夹（丢文件即生效）
  if (!_wsSel || !allMods().some(x => x.id === _wsSel)) {
    _wsSel = (allMods()[0] || {}).id || null;
  }
  const ov = document.createElement('div');
  ov.className = 'ws-full';
  ov.innerHTML = `
    <div class="ws-top">
      <span class="ws-logo">创 意 工 坊</span>
      <span class="ws-top-sub">基于原版画风的新玩法 · 丢进 mods 文件夹即自动加载</span>
      <span class="ws-folder-state" id="wsFolderState"></span>
    </div>
    <div class="ws-body">
      <div class="ws-main">
        <div class="ws-tabs">
          <button class="ws-tab" data-f="all">全 部</button>
          <button class="ws-tab" data-f="official">内 置</button>
          <button class="ws-tab" data-f="custom">自定义</button>
        </div>
        <div class="ws-grid" id="wsList"></div>
        <div class="ws-import-row">
          <button class="btn" id="wsImportBtn">＋ 导入 Mod</button>
          <button class="btn" id="wsRefresh">↻ 扫描文件夹</button>
        </div>
        <div class="ws-import-box" id="wsImportBox" style="display:none">
          <textarea id="wsJson" class="ws-json" rows="6" placeholder='粘贴 Mod JSON，例如：{"id":"my-mod","name":"我的模组","rules":{"cashMul":3}}'></textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
            <input type="file" id="wsFile" accept=".json,application/json" style="display:none">
            <button class="btn" id="wsFromFile">从文件载入</button>
            <button class="btn primary" id="wsDoImport">注册 Mod</button>
          </div>
        </div>
        <div class="ws-folder-hint">Mod 文件夹：把 JSON 放进游戏目录的 mods/ 文件夹（网页 / 桌面版自动扫描），或在上方直接导入。</div>
      </div>
      <div class="ws-side">
        <div class="ws-detail" id="wsDetail"></div>
        <div class="ws-bottom-btns">
          <button class="btn" id="wsBack" style="flex:1">返回主页</button>
          <button class="btn primary" id="wsStart" style="flex:1.4">开始游戏 →</button>
        </div>
      </div>
    </div>
    <div class="ws-bottom">
      <div class="ws-humans">
        <span>玩家数</span>
        <div id="wsHumBtns"></div>
        <span class="ws-seat-sum" id="wsSeatSum"></span>
      </div>
      <div class="ws-bottom-btns"></div>
    </div>`;
  document.body.appendChild(ov);

  function modSrc(md){
    if (FOLDER_MODS.some(x => x.id === md.id)) return ['mods 文件夹', 'fo'];
    if (md.builtin || EMBEDDED_MODS.some(x => x.id === md.id)) return ['内置', 'bi'];
    return ['自定义', 'us'];
  }
  function paintList(){
    const list = ov.querySelector('#wsList');
    list.innerHTML = '';
    const isOfficial = md => md.builtin || EMBEDDED_MODS.some(x => x.id === md.id) || FOLDER_MODS.some(x => x.id === md.id);
    allMods().filter(md => _wsFilter === 'all'
      || (_wsFilter === 'official' && isOfficial(md))
      || (_wsFilter === 'custom' && !isOfficial(md)))
      .forEach(md => {
      const [srcName, srcCls] = modSrc(md);
      const [c1, c2] = wsHeroCol(md);
      const card = document.createElement('button');
      card.className = 'ws-card' + (md.id === _wsSel ? ' sel' : '');
      card.innerHTML = `<div class="ws-cover" style="background:linear-gradient(135deg,${c1},${c2})"><span>${md.name.slice(0, 2)}</span><i class="ws-tag ${srcCls}">${srcName}</i></div>
        <div class="ws-card-name">${md.name}</div>
        <div class="ws-card-sub">${md.author} · ${md.players || 1} 人</div>`;
      card.onclick = () => { _wsSel = md.id; _wsHumans = Math.max(1, Math.min(4, md.players || 1)); paintList(); paintDetail(); paintHumans(); };
      list.appendChild(card);
    });
    if (!list.children.length) list.innerHTML = '<div class="ws-empty">没有符合条件的模组</div>';
  }
  function paintDetail(){
    const md = allMods().find(x => x.id === _wsSel);
    const d = ov.querySelector('#wsDetail');
    if (!md) { d.innerHTML = '<div class="ws-empty">左侧选择一个模组</div>'; return; }
    const rs = md.rules || {};
    const rows = [
      ['起始现金', rs.cashMul ? '×' + rs.cashMul : '—'],
      ['初始债务', rs.debtMul ? '×' + rs.debtMul : '—'],
      ['财年回合', rs.turnsPerYear || '—'],
      ['DP 目标', rs.targetMul ? '×' + rs.targetMul : '—'],
      ['AI 现金', rs.aiCashMul ? '×' + rs.aiCashMul : '—'],
      ['AI 强度', rs.aiSkill || '—'],
      ['棋盘', rs.board ? rs.board[0] + '×' + rs.board[1] : '—'],
      ['单链股数', rs.shareCap || '—'],
      ['购股上限', rs.buyMax || '—'],
    ];
    const [srcName] = modSrc(md);
    const [c1, c2] = wsHeroCol(md);
    d.innerHTML = `<div class="ws-head">
        <div class="ws-hero" style="background:linear-gradient(135deg,${c1},${c2})"><span>${md.name.slice(0, 2)}</span></div>
        <div>
          <div class="ws-name">${md.name}</div>
          <div class="ws-author">作者 ${md.author} · v${md.version} · ${srcName} · 建议 ${md.players || 1} 人</div>
        </div>
      </div>
      <div class="ws-desc">${md.desc || ''}</div>
      <div class="ws-rules"><div class="ws-rules-t">规 则 补 丁</div>
        ${rows.map(([k, v]) => `<div class="ws-rule"><span>${k}</span><b>${v}</b></div>`).join('')}
      </div>
      ${(!md.builtin && !EMBEDDED_MODS.some(x => x.id === md.id) && !md._folder) ? `<button class="btn ws-del" id="wsDel">删除此 Mod</button>` : ''}
      ${md._file ? `<div class="ws-file">文件：mods/${md._file}</div>` : ''}`;
    const del = d.querySelector('#wsDel');
    if (del) del.onclick = () => {
      USER_MODS = USER_MODS.filter(x => x.id !== md.id);
      saveUserMods();
      if (_wsSel === md.id) _wsSel = (allMods()[0] || {}).id || null;
      paintList(); paintDetail();
    };
  }
  function paintHumans(){
    const hb = ov.querySelector('#wsHumBtns');
    hb.innerHTML = '';
    [1, 2, 3, 4].forEach(n => {
      const b = document.createElement('button');
      b.className = 'btn' + (!_wsSeats && n === _wsHumans ? ' primary' : '');
      b.style.padding = '5px 13px';
      b.textContent = n + ' 人';
      b.onclick = () => { _wsSeats = null; _wsHumans = n; paintHumans(); };
      hb.appendChild(b);
    });
    const cb = document.createElement('button');
    cb.className = 'btn' + (_wsSeats ? ' primary' : '');
    cb.style.padding = '5px 13px';
    cb.textContent = '自定义';
    cb.onclick = () => showSeatEditor();
    hb.appendChild(cb);
    const sum = ov.querySelector('#wsSeatSum');
    if (_wsSeats) {
      const h = _wsSeats.filter(s => s === 'human').length;
      const a = _wsSeats.filter(s => s === 'ai').length;
      sum.textContent = `真人 ${h} · AI ${a}`;
    } else {
      sum.textContent = '';
    }
  }
  /* 座位编辑器：最多 8 位，每个位置独立配置 真人 / AI / 空位 */
  function showSeatEditor(){
    const draft = (_wsSeats || ['human', 'human', 'ai', 'ai']).slice(0, 8);
    while (draft.length < 8) draft.push('empty');
    const eov = document.createElement('div'); eov.className = 'overlay';
    const em = document.createElement('div'); em.className = 'modal';
    em.style.maxWidth = '460px';
    em.innerHTML = `<div class="m-title">自定义座位</div>
      <div class="m-sub">最多 8 个位置，每个位置可设为真人（同屏轮流）或 AI，空位则不参与对局。至少需要 1 名真人。</div>
      <div class="seat-list" id="seatList"></div>
      <div class="m-close">
        <button class="btn" id="seatCancel">取消</button>
        <button class="btn primary" id="seatOk">确定</button>
      </div>`;
    eov.appendChild(em); document.body.appendChild(eov);
    const list = em.querySelector('#seatList');
    const KIND = [['human', '真人'], ['ai', 'AI'], ['empty', '空位']];
    function paint(){
      list.innerHTML = '';
      draft.forEach((k, i) => {
        const row = document.createElement('div');
        row.className = 'seat-row' + (k === 'empty' ? ' off' : '');
        row.innerHTML = `<span class="seat-n">座位 ${i + 1}</span><div class="seat-opts"></div>`;
        KIND.forEach(([v, label]) => {
          const b = document.createElement('button');
          b.className = 'btn seat-opt' + (k === v ? ' primary' : '');
          b.style.padding = '5px 10px';
          b.textContent = label;
          b.onclick = () => { draft[i] = v; paint(); };
          row.querySelector('.seat-opts').appendChild(b);
        });
        list.appendChild(row);
      });
    }
    paint();
    em.querySelector('#seatCancel').onclick = () => eov.remove();
    em.querySelector('#seatOk').onclick = () => {
      const used = draft.filter(k => k !== 'empty');
      if (!used.some(k => k === 'human')) { toast('至少需要 1 名真人玩家'); return; }
      _wsSeats = used.length ? used : null;
      eov.remove();
      paintHumans();
    };
    eov.onclick = e => { if (e.target === eov) eov.remove(); };
  }
  function paintFolderState(){
    const el = ov.querySelector('#wsFolderState');
    el.textContent = folderModsLive()
      ? `mods 文件夹：已加载 ${FOLDER_MODS.length} 个`
      : 'mods 文件夹：未检测到（使用内置副本）';
  }
  paintList(); paintDetail(); paintHumans(); paintFolderState();

  ov.querySelectorAll('.ws-tab').forEach(t => {
    t.classList.toggle('on', t.dataset.f === _wsFilter);
    t.onclick = () => { _wsFilter = t.dataset.f; ov.querySelectorAll('.ws-tab').forEach(x => x.classList.toggle('on', x === t)); paintList(); };
  });
  const ibox = ov.querySelector('#wsImportBox');
  ov.querySelector('#wsImportBtn').onclick = () => { ibox.style.display = ibox.style.display === 'none' ? 'block' : 'none'; };
  ov.querySelector('#wsRefresh').onclick = async () => {
    await loadModsFolder();
    paintFolderState(); paintList(); paintDetail();
    toast(folderModsLive() ? `mods 文件夹：加载 ${FOLDER_MODS.length} 个模组` : 'mods 文件夹未检测到（单文件模式用内置副本）');
  };
  ov.querySelector('#wsFromFile').onclick = () => ov.querySelector('#wsFile').click();
  ov.querySelector('#wsFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { ov.querySelector('#wsJson').value = rd.result; };
    rd.readAsText(f);
  };
  ov.querySelector('#wsDoImport').onclick = () => {
    try {
      const md = JSON.parse(ov.querySelector('#wsJson').value);
      if (!md.id || !md.name) throw new Error('缺少 id 或 name 字段');
      md.author = md.author || '自定义'; md.version = md.version || '1.0';
      md.players = Math.max(1, Math.min(4, md.players || 1));
      USER_MODS = USER_MODS.filter(x => x.id !== md.id);
      USER_MODS.push(md);
      saveUserMods();
      _wsSel = md.id;
      ibox.style.display = 'none';
      ov.querySelector('#wsJson').value = '';
      paintList(); paintDetail();
      toast(`Mod「${md.name}」已注册`);
    } catch(err) { toast('导入失败：' + err.message); }
  };
  ov.querySelector('#wsBack').onclick = () => { ov.remove(); showHome(); };
  ov.querySelector('#wsStart').onclick = () => {
    const md = allMods().find(x => x.id === _wsSel);
    if (!md) return;
    PENDING_MOD = md;
    // Mod 全自由：跳过难度选择，直接按 Mod 规则开局（未自定义座位时按人数自动配 AI）
    const seats = _wsSeats || null;
    ov.remove();
    embarkH('normal', _wsHumans, seats);
    _wsSeats = null;
  };
}
