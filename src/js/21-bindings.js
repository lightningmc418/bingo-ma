/* ===== 事件绑定/启动 ===== */
/* ---------- 事件绑定 ---------- */
$('#btnRules').onclick = showRules;
$('#btnAbout').onclick = showAbout;
$('#btnHome').onclick = () => {
  if(S.busy||S.resolving)return toast('请等待本次行动结束');
  if (confirm('保存当前进度并返回主页？')) {
    saveDesk();
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    showHome();
  }
};
/* 银行入口已移至行动区（结束出牌/结束回合按钮旁），由 renderActions 绑定 */
$('#btnNew').onclick = () => { if(S.busy||S.resolving)return; if (confirm('重开一局？当前进度将清空。')) { document.querySelectorAll('.overlay').forEach(o => o.remove()); showModeSelect(); } };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' || !$('#home').classList.contains('hide') || document.querySelector('.overlay') || e.target.matches('input,select,textarea')) return;
  if (e.code === 'Space' && isHumanTurn() && !S.busy && !S.over && !S.resolving && !(typeof TUT !== 'undefined' && TUT.active)) { e.preventDefault(); if (S.phase === 'play') { S.phase = 'buy'; renderAll(); } else finishTurn(); }
});

/* ---------- 主页按钮 ---------- */
(function bindHome(){
  const s1 = document.getElementById('hmStart');
  const s2 = document.getElementById('hmAch');
  const s3 = document.getElementById('hmRules');
  const sN = document.getElementById('hmNet');
  const sW = document.getElementById('hmWorkshop');
  if (s1) s1.onclick = () => { hideHome(); PENDING_HUMANS = 1; PENDING_MOD = null; showModeSelect(); };
  if (s2) s2.onclick = () => showAchievements();
  if (s3) s3.onclick = () => showRules();
  if (sN) sN.onclick = () => { hideHome(); showNetLobby(); };
  if (sW) sW.onclick = () => { hideHome(); showWorkshop(); };
  const s4 = document.getElementById('hmAbout');
  if (s4) s4.onclick = () => showAbout();
})();

/* AI 回合中点击/触摸屏幕 → 加速剩余动画 */
document.addEventListener('pointerdown', () => {
  if (S.busy && !isHumanTurn()) S.fastAI = true;
}, { passive: true });

/* ---------- 启动 ---------- */
initDrag();
newRun('normal');     // 先铺好牌桌作为背景，主页盖在上面
initLayout();
showHome();