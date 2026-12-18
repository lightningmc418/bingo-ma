/* ===== 手牌拖拽/净资产 ===== */
/* ---------- 手牌拖拽 ---------- */
let _drag = null, _suppressClick = false;
function initDrag(){
  document.addEventListener('pointerdown', e => {
    if (TUT.active || !isHumanTurn() || S.busy || S.over || S.phase !== 'play') return;
    const t = e.target.closest && e.target.closest('.htile');
    if (!t || t.classList.contains('dead') || t.disabled) return;
    const k = t.dataset.k; if (!k) return;
    _drag = { k, sx: e.clientX, sy: e.clientY, moved: false, ghost: null, src: t, lastX: e.clientX, tilt: 0 };
    window.addEventListener('pointermove', onDragMove, { passive: true });
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
  }, { passive: true });
}
function onDragMove(e){
  if (!_drag) return;
  if (!_drag.moved && Math.abs(e.clientX - _drag.sx) + Math.abs(e.clientY - _drag.sy) < 9) return;
  if (!_drag.moved) {
    _drag.moved = true;
    const g = document.createElement('div');
    g.className = 'dragghost';
    g.textContent = _drag.src.textContent;
    document.body.appendChild(g);
    _drag.ghost = g;
    _drag.src.classList.add('dragging');
    document.body.classList.add('dragging');
  }
  _drag.ghost.style.left = e.clientX + 'px';
  _drag.ghost.style.top = e.clientY + 'px';
  // 根据横向移动速度倾斜，模拟"手拿卡片甩动"
  _drag.tilt = Math.max(-14, Math.min(14, (_drag.tilt || 0) + (e.clientX - _drag.lastX) * 0.22));
  _drag.tilt *= 0.82;
  _drag.lastX = e.clientX;
  _drag.ghost.style.transform = `translate(-50%,-50%) rotate(${_drag.tilt.toFixed(1)}deg) scale(1.1)`;
  const cell = cellUnder(e.clientX, e.clientY, _drag.k);
  document.querySelectorAll('.cell.dropok').forEach(c => c.classList.remove('dropok'));
  if (cell) cell.classList.add('dropok');
}
function cellUnder(x, y, k){
  const el = document.elementFromPoint(x, y);
  const cell = el && el.closest && el.closest('.cell[data-k]');
  if (!cell) return null;
  if (cell.dataset.k !== k) return null;
  const c = S.cells.get(k);
  return (c && !c.placed) ? cell : null;
}
function onDragEnd(e){
  if (!_drag) return;
  const d = _drag;
  _drag = null;
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);
  window.removeEventListener('pointercancel', onDragEnd);
  if (d.ghost) d.ghost.remove();
  d.src.classList.remove('dragging');
  document.body.classList.remove('dragging');
  document.querySelectorAll('.cell.dropok').forEach(c => c.classList.remove('dropok'));
  if (!d.moved) return;
  _suppressClick = true;
  setTimeout(() => { _suppressClick = false; }, 400);
  const cell = cellUnder(e.clientX, e.clientY, d.k);
  if (cell) {
    cell.classList.add('flash');
    spawnRing(cell);
    humanPlace(d.k);
  }
}

/* ---------- 净资产 / 结算 ---------- */
function netWorth(p){
  let n = p.cash - (p.aiDebt || 0);
  for (const id in p.stocks) {
    const ch = S.chains[id];
    if (!ch || !ch.size) continue;
    n += (p.stocks[id] || 0) * chainPrice(id);
  }
  return n;
}
