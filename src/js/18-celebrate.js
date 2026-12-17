/* ===== 胜利/烟花 ===== */
/* ---------- 胜利 ---------- */
function showFinale(net, div, liq, tycoon, line){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal celebrate';
  m.style.maxWidth = '580px';
  m.innerHTML = `<div class="m-title">最大赢家</div>
    <div class="m-sub">${RUN.mode.name} · 第 ${RUN.year} 财年 · 对手全部出局</div>
    <div class="hero-line">
      <div class="hero-stat"><span>净资产</span><b class="ok">${money(net)}</b></div>
      <div class="hero-stat"><span>财富成就线</span><b class="${tycoon ? 'ok' : ''}">${money(line)}</b></div>
      <div class="hero-stat"><span>持仓清算</span><b>${money(liq)}</b></div>
      <div class="hero-stat"><span>本年 DP</span><b>${Math.round(RUN.dp).toLocaleString('en-US')}</b></div>
    </div>
    <div class="m-note">${tycoon
      ? `所有对手出局，净资产还越过了 ${money(line)} 的财富成就线。`
      : `所有对手出局，通关达成。距财富成就线（${money(line)}）还差 <b>${money(line - net)}</b>——这是附加挑战，不影响通关。`}</div>
    <div class="m-close">
      <button class="btn" id="finAgain">换个模式</button>
      <button class="btn primary" id="finSame">同模式再战</button>
    </div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  fireworks(2600); m.classList.add('shake');
  m.querySelector('#finAgain').onclick = () => { ov.remove(); stopFireworks(); showModeSelect(); };
  m.querySelector('#finSame').onclick = () => { ov.remove(); stopFireworks(); embarkH(RUN.mode.id,RUN.humans,RUN.seats); };
}

/* ---------- 烟花 ---------- */
let _fxRaf = 0, _fxCv = null;
function stopFireworks(){
  if (_fxRaf) cancelAnimationFrame(_fxRaf);
  _fxRaf = 0;
  if (_fxCv) { _fxCv.remove(); _fxCv = null; }
}
function fireworks(ms){
  stopFireworks();
  const cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  document.body.appendChild(cv);
  _fxCv = cv;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  cv.width = Math.floor(W * dpr);
  cv.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const COLORS = ['#a8822f', '#c9722a', '#3e7a3e', '#4a6fa5', '#b03a2e'];
  let parts = [];
  function burst(x, y) {
    const n = 46 + Math.floor(Math.random() * 26);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.6 + Math.random() * 4.2;
      const r0 = 4 + Math.random() * 9;          // 初始散布，避免首帧叠成一个白团
      parts.push({
        x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, c: COLORS[(Math.random() * COLORS.length) | 0],
        r: 1.3 + Math.random() * 2.0
      });
    }
  }
  const t0 = Date.now();
  let last = t0;
  function loop() {
    const now = Date.now();
    const dt = Math.min(34, now - last);
    last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const k = dt / 16;
      p.x += p.vx * k; p.y += p.vy * k;
      p.vy += 0.05 * k; p.vx *= 0.994; p.life -= dt / 1200;
      if (p.life > 0) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.13;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.0, 0, 6.3); ctx.fill();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill();
      }
    }
    parts = parts.filter(p => p.life > 0);
    if (now - t0 < ms && Math.random() < 0.07) {
      burst(W * (0.2 + Math.random() * 0.6), H * (0.18 + Math.random() * 0.35));
    }
    if (now - t0 < ms || parts.length) {
      _fxRaf = requestAnimationFrame(loop);
    } else {
      stopFireworks();
    }
  }
  burst(W * 0.5, H * 0.34);
  burst(W * 0.32, H * 0.28);
  burst(W * 0.68, H * 0.3);
  _fxRaf = requestAnimationFrame(loop);
}
