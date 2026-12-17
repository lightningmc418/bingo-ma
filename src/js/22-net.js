/* ===== 网络接口层：本地多人现在直连本地状态；未来云端接入只需实现同一接口 ===== */
/* ---------- 后端接口预留（云端多人/云存档的接缝） ----------
   未来接入云端服务器时，实现 CloudNet 的三个方法并替换 NetAPI.driver：
   1. createRoom(opts)  → 服务端建房，返回 { roomId, seat }
   2. joinRoom(roomId)  → 加入房间，返回 { seat, players }
   3. syncState(state)  → 推送本地行动；服务端广播给其他座位
   客户端其余代码只依赖 NetAPI 暴露的事件（onSeatTurn / onStateUpdate），
   不感知传输方式（本地热座 / WebSocket / HTTP 轮询）。
*/
const NetAPI = {
  driver: 'local',                       // 'local' = 本地热座；未来 'cloud'
  roomId: null,
  seat: 0,

  async createRoom(opts){
    // 本地多人：无需建房，直接返回
    this.driver = 'local';
    this.roomId = null;
    this.seat = 0;
    return { ok:true, roomId:null, seat:0, driver:this.driver };
  },
  async joinRoom(/* roomId */){
    return { ok:false, error:'本地模式无需加入房间；云端房间功能尚未开通' };
  },
  async syncState(/* state */){
    return { ok:true };                  // 本地热座：状态就在内存里，无需同步
  },
  onSeatTurn(/* cb */){},                // 云端模式：远端玩家行动到达时回调
  onStateUpdate(/* cb */){},
};

/* ---------- 多人大厅 ---------- */
function showNetLobby(){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.style.maxWidth = '560px';
  m.innerHTML = `<div class="m-title">多人游戏 · 本地同屏</div>
    <div class="m-sub">同一台设备轮流操作。每个人的现金 / 手牌 / 持股独立，遗物与债务为团队共担（由 1 号位采购与结算），AI 座位自动减少。</div>
    <div class="m-note" style="margin:10px 0">
      <div style="font-size:11px;color:var(--muted);letter-spacing:.1em;margin-bottom:6px">选择人类玩家数</div>
      <div id="humGrid" style="display:flex;gap:10px;justify-content:center"></div>
    </div>
    <div class="m-note" style="font-size:11px;color:var(--muted)">
      联机规划：当前为本地热座，后端接口（NetAPI）已预留 —— 之后接入云端服务器即可升级为在线多人，游戏逻辑不用重写。
    </div>
    <div class="m-close">
      <button class="btn" id="lbCancel">取消</button>
      <button class="btn primary" id="lbNext">选择开局模式 →</button>
    </div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  const grid = m.querySelector('#humGrid');
  let picked = 2;
  [2, 3, 4].forEach(n => {
    const b = document.createElement('button');
    b.className = 'btn' + (n === picked ? ' primary' : '');
    b.textContent = n + ' 人';
    b.onclick = () => {
      picked = n;
      grid.querySelectorAll('.btn').forEach(x => x.classList.remove('primary'));
      b.classList.add('primary');
    };
    grid.appendChild(b);
  });
  m.querySelector('#lbNext').onclick = () => {
    PENDING_HUMANS = picked;
    ov.remove();
    showModeSelect();
  };
  m.querySelector('#lbCancel').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}
