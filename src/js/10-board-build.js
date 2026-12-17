/* ===== 棋盘构建 ===== */
/* ---------- 棋盘构建 ---------- */
function buildBoard(){
  const b = $('#board');
  b.style.gridTemplateColumns = `repeat(${S.cols + 1}, var(--cell))`;
  b.innerHTML = '';
  b.appendChild(document.createElement('div'));
  for (let c = 0; c < S.cols; c++) {
    const d = document.createElement('div'); d.className = 'cell lbl'; d.textContent = colLabel(c); b.appendChild(d);
  }
  for (let r = 0; r < S.rows; r++) {
    const l = document.createElement('div'); l.className = 'cell lbl'; l.textContent = rowLabel(r); b.appendChild(l);
    for (let c = 0; c < S.cols; c++) {
      const k = c + '_' + r;
      const d = document.createElement('div');
      d.className = 'cell empty'; d.dataset.k = k;
      d.innerHTML = `<div class="coord">${tileName(k)}</div><div class="tile"></div>`;
      d.onclick = () => onCellClick(k);
      b.appendChild(d);
    }
  }
  fitBoard();
}
function fitBoard(){
  const area = document.querySelector('.board-area');
  if (!area) return;
  const gap = 3;
  const portrait = document.body.classList.contains('l-portrait');
  // 横屏扣除：area padding 16 + 滚动条槽 11 + 木框 20 + 余量 6
  const availW = Math.max(90, area.clientWidth - (portrait ? 4 : 53));
  const availH = Math.max(90, area.clientHeight - (portrait ? 4 : 42));
  const cw = (availW - gap * S.cols) / (S.cols + 1);
  const ch = (availH - gap * S.rows) / (S.rows + 1);
  let cell = Math.floor(Math.min(cw, ch));
  cell = Math.max(12, Math.min(72, cell));
  if (cell !== _lastCell) {
    _lastCell = cell;
    document.documentElement.style.setProperty('--cell', cell + 'px');
  }
  document.body.classList.toggle('tiny-cells', cell < 18);
}
