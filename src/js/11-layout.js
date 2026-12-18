/* ===== 自适应布局控制器 ===== */
/* ---- 自适应布局控制器：按视口尺寸自动切换分栏模式 ---- */
let _lastCell = 0, _layoutRaf = 0, _ro = null;
function applyLayout(){
  const vp = window.visualViewport;
  const w = Math.round(vp ? vp.width : window.innerWidth);
  const h = Math.round(vp ? vp.height : window.innerHeight);
  const body = document.body;
  const root = document.documentElement;
  root.style.setProperty('--vh', h + 'px');
  root.style.setProperty('--vw', w + 'px');

  const portrait = h > w * 1.02;
  const mode = portrait ? 'portrait' : (w >= 1180 ? 'wide' : (w >= 940 ? 'mid' : 'compact'));
  const modeChanged = !body.classList.contains('l-' + mode);
  if (modeChanged) {
    body.classList.remove('l-wide', 'l-mid', 'l-compact', 'l-portrait');
    body.classList.add('l-' + mode);
  }

  // 高度分级：横屏矮屏单独一档（手机横屏 390~480）
  body.classList.toggle('short', !portrait && h < 660);
  body.classList.toggle('h-tiny', !portrait && h < 500);
  // 竖屏分级
  body.classList.toggle('p-short', portrait && h < 720);

  let L = mode === 'wide' ? 282 : (mode === 'mid' ? 246 : 210);
  let R = mode === 'wide' ? 282 : (mode === 'mid' ? 246 : 210);
  if (!portrait && h < 500) { L = 152; R = 214; }
  else if (!portrait && h < 620) { L = Math.min(L, 178); R = Math.min(R, 236); }
  if (portrait) {
    L = Math.max(240, Math.round(w * 0.92));
    R = Math.max(240, Math.round(w * 0.92));
  }
  root.style.setProperty('--aside-l', L + 'px');
  root.style.setProperty('--aside-r', R + 'px');
  fitBoard();
  // 布局模式变化后重渲染一次，让依赖 body 类的文案（如手牌标题）跟上
  if (modeChanged && S.players && S.players.length) renderAll();
}
function initLayout(){
  applyLayout();
  window.addEventListener('resize', () => {
    if (_layoutRaf) return;
    _layoutRaf = requestAnimationFrame(() => { _layoutRaf = 0; applyLayout(); });
  });
  window.addEventListener('orientationchange', () => setTimeout(applyLayout, 150));
  window.addEventListener('load', () => { applyLayout(); setTimeout(applyLayout, 150); setTimeout(applyLayout, 450); });
  const area = document.querySelector('.board-area');
  if (window.ResizeObserver && area) {
    let raf = 0;
    _ro = new ResizeObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; fitBoard(); });
    });
    _ro.observe(area);
  }
}
/* 棋盘大于可视区时，把新落下的格子滚进视野 */
function scrollCellIntoView(k){
  const area = document.querySelector('.board-area');
  const d = document.querySelector('.cell[data-k="' + k + '"]');
  if (!area || !d) return;
  if (area.scrollWidth <= area.clientWidth + 2 && area.scrollHeight <= area.clientHeight + 2) return;
  const dr = d.getBoundingClientRect(), ar = area.getBoundingClientRect();
  if (dr.left < ar.left || dr.right > ar.right || dr.top < ar.top || dr.bottom > ar.bottom) {
    area.scrollBy({
      left: dr.left - ar.left - (ar.width - dr.width) / 2,
      top: dr.top - ar.top - (ar.height - dr.height) / 2,
      behavior: 'smooth'
    });
  }
}

function paintBoard(){
  document.querySelectorAll('.cell[data-k]').forEach(d => {
    const k = d.dataset.k, cell = S.cells.get(k);
    const tile = d.querySelector('.tile');
    const coord = d.querySelector('.coord');
    const humanCanPlay = isHumanTurn() && !S.busy && S.phase === 'play' && S.plays < RULES.playMax
                         && CP().hand.includes(k);
    d.classList.remove('empty', 'filled', 'can');
    if (cell.placed) {
      d.classList.add('filled');
      if (cell.chain) {
        const b = brandOf(cell.chain);
        tile.className = 'tile chain';
        tile.style.background = `linear-gradient(160deg, ${b.color}, ${shade(b.color, -18)})`;
        tile.innerHTML = `<span class="sym">${symSVG(b.sym)}</span>`;
        if (coord) coord.style.display = 'none';
      } else {
        tile.className = 'tile orphan';
        tile.style.background = '';
        tile.innerHTML = '';
        if (coord) coord.style.display = 'none';
      }
    } else {
      d.classList.add('empty');
      if (humanCanPlay) d.classList.add('can');
      tile.className = 'tile';
      tile.style.background = '';
      tile.innerHTML = '';
      if (coord) { coord.style.display = ''; coord.textContent = tileName(k); }
    }
  });
}
function shade(hex, amt){
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
