/* ===== 金额动效 ===== */
/* ===== 金额动效：金额越大，颜色越醒目、跳动越明显 ===== */
let _prevCash = null;
function cashTier(d){
  const a = Math.abs(d);
  if (a >= 10000) return 4;
  if (a >= 5000) return 3;
  if (a >= 1500) return 2;
  return 1;
}
function spawnFloat(text, tier){
  const host = document.getElementById('stCash');
  if (!host) return;
  const r = host.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float-money t' + tier;
  d.textContent = text;
  const jitter = (Math.random() * 44) - 22;   // 同帧多条浮字时错开，避免叠成一坨
  d.style.left = Math.min(Math.max(r.left + r.width / 2 + jitter, 60), window.innerWidth - 80) + 'px';
  // 顶栏贴边时向下飘，避免飞出屏幕
  d.style.top = (r.top < 80 ? r.bottom + 6 : r.top - 6) + 'px';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1500);
}
function shakeScreen(){
  const app = document.querySelector('.app');
  if (!app) return;
  app.classList.remove('shake');
  void app.offsetWidth;
  app.classList.add('shake');
  setTimeout(() => app.classList.remove('shake'), 520);
}
function popCashStat(){
  const c = document.getElementById('stCash');
  if (!c) return;
  c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
}
function trackCash(){
  if (!S.players || !FH()) return;
  const cur = (isHumanTurn() ? CP() : FH()).cash;
  if (_prevCash !== null) {
    const d = Math.round(cur - _prevCash);
    if (Math.abs(d) >= 800) {
      const t = cashTier(d);
      spawnFloat((d > 0 ? '+' : '−') + money(Math.abs(d)), t);
      popCashStat();
      if (t >= 3) shakeScreen();
    }
  }
  _prevCash = cur;
}
function spawnRing(el){
  if (!el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'fx-ring';
  d.style.left = (r.left + r.width / 2) + 'px';
  d.style.top = (r.top + r.height / 2) + 'px';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 620);
}
/* AI 回合的等待：玩家点一下屏幕即可全程加速 */
const aiWait = ms => sleep(S.fastAI ? Math.max(40, ms * 0.3) : ms);
const money = n => '¥' + Math.round(n).toLocaleString('en-US');
