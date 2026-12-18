/* ===== 日志/弹窗/关于/代码雨 ===== */
/* ---------- 日志 / 浮层 ---------- */
function addLog(html){
  S.log.unshift(html);
  if (S.log.length > 120) S.log.pop();
  const el = $('#log'); if (!el) return;
  const d = document.createElement('div'); d.innerHTML = html;
  el.prepend(d);
  while (el.children.length > 120) el.lastChild.remove();
}
function toast(msg, kind){
  const w = $('#toastwrap'); if (!w) return;
  const d = document.createElement('div'); d.className = 'toast' + (kind ? ' ' + kind : ''); d.textContent = msg;
  w.appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; d.style.transition = 'opacity .3s'; setTimeout(() => d.remove(), 320); }, 2000);
}

/* ---------- 弹窗 ---------- */
function askBrand(avail){
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'overlay';
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="m-title">创立连锁</div>
      <div class="m-sub">你打出的地块已连成至少两格，请选择以哪家品牌上市（股价按 2 格规模起算）</div>`;
    const grid = document.createElement('div'); grid.className = 'brand-grid';
    avail.forEach(id => {
      const b = brandOf(id);
      const card = document.createElement('button');
      card.className = 'brand-card';
      card.style.setProperty('--c', b.color);
      card.innerHTML = `<div class="bc-ic">${symSVG(b.sym)}</div>
        <div class="bc-en">${b.en}</div><div class="bc-zh">${b.zh}</div>
        <div class="bc-pr">${money(priceOf(2, b.tier))} / 股</div>`;
      card.onclick = () => { ov.remove(); resolve(id); };
      grid.appendChild(card);
    });
    m.appendChild(grid); ov.appendChild(m); document.body.appendChild(ov);
  });
}
function showRules(){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `
  <div class="m-title">规则 · 宾果</div>
  <div class="m-sub">经典 Acquire 的底层机制 + Roguelike 的单局推进：一层一财年，达标才能进入下一财年</div>
  <div class="rules-txt">
    <h4>每一财年</h4>
    <ul>
      <li>10×8 中盘（80 格），单人局为你与 2 名 AI；多人局最多 8 个座位（真人/AI 自由搭配）。每个真人各行动至多 <code>12 回合</code>；<b>棋盘一旦填满，财年立即结算</b>。</li>
      <li>流程：打出 1–3 张地块 → 购入至多 3 股 → 补 1 张牌。</li>
      <li>两格以上连通即<b>建链</b>，开业者获赠该公司 1 股（库存无股则没有）；接 1 家并入，接 2 家以上触发<b>并购</b>。</li>
      <li>并购：规模大者存续，多数股 <code>10×股价</code>、少数股 <code>5×股价</code>；被并购方股份 <code>2:1</code> 转换，余数折现。</li>
      <li>连锁 <code>11 格</code>为安全，不可被并购。</li>
    </ul>
    <h4>得分：分红点数 DP</h4>
    <ul>
      <li>只有<b>你的并购分红</b>与<b>年终结息</b>计入 DP，现金不进分数。现金是燃料（买股、付罚款、付运营成本），DP 是进度。</li>
      <li>财年结束时 DP ≥ 目标即过关；未达标，本局结束。</li>
      <li>遗物的倍率只放大 DP，<b>不会</b>多给现金。</li>
    </ul>
    <h4>主动技能（董事会商店 · 一次性）</h4>
    <ul>
      <li><b>敌意收购</b>：一次性技能（用后消失，可再次购入）——花 1 个技能槽强行让两家<b>相邻且都未安全</b>的连锁合并，规模大者存续。<b>不花现金</b>，但每次使用都会招来<b>反垄断调查</b>：罚款 <code>max(¥600, 现金 12%)</code>，且本年度购股上限 −1。遗物「白手套」可挡住每财年前 2 次调查。</li>
      <li>允许融资的 AI 每财年最多拆借 ¥4,000，回合末按未还本金支付 4% 利息，负债从净资产中扣除。断贷时无法新增拆借。</li>
      <li>肉鸽中连续创立、扩张、并购依次获得 20、40、80 DP，之后每次 80 DP。孤立落子或新回合重置。连击第 2 张落子并购时本人分红 DP ×1.25，第 3 张起 ×1.5。点击行情栏的委托可签约，未接单没有损失。</li><li><b>断贷施压</b>：一次性技能——指定对手本回合运营成本 ×3、当回合禁止购股与抛股补缴。它是<b>非致命</b>的节奏干扰，不能直接把人压破产；真正的绞杀要靠棋盘上的并购。</li>
      <li>监管年「并购审查」条款生效期间，敌意收购无法发动。</li>
    </ul>
    <h4>并购时你可以自己选</h4>
    <ul>
      <li>连锁被吞并后，先把奖金发给原股东（多数股 10 倍股价、少数股 5 倍）。</li>
      <li>分红（原版）：最大股东得 10 倍股价，第二大股东得 5 倍；<b>若并列最大，多人平分 15 倍且第二名无分红</b>；不足 ¥100 舍去。</li>
      <li>然后<b>由你自己决定</b>手上的股票怎么处理：<b>换购</b>（每 2 股换 1 股存续方）、<b>出售</b>（按当前股价变现），或<b>继续持有</b>（停业期间不计价，公司重新开业后自动恢复）。</li>
      <li>换不满一股的余数会自动折现。持有「换股协议」时比例变为 3:2，更划算。</li>
    </ul>
    <h4>计分是摊开给你看的</h4>
    <ul>
      <li>每次分红弹出一张结算卡：<code>基础分红 × 各项倍率 = DP</code>，逐项列出你吃了哪些乘区。</li>
      <li>倍率可以叠乘：多数股溢价 ×1.6、规模红利（每 10 格 ×1.1）、国会游说 ×1.5、并购潮 ×1.3。</li>
      <li>看懂这个分解，你就知道下一件遗物该补哪一环。</li>
    </ul>
    <h4>终局条件</h4>
    <ul>
      <li><b>八年闯关</b>：每年达到 DP 目标，连续通过八年获胜。同年淘汰全部 AI 可提前获胜。</li>
      <li>每个模式另有一条<b>财富成就线</b>：通关时净资产（现金 + 持仓 − 债务）越过它，额外解锁成就「富可敌国」。</li>
      <li>肉鸽仅续玩最新进度，年度未达标或破产则本局结束。点击行情标签可查天赋、种子与监管预告。</li>
      <li>肉鸽模式为 10×8 棋盘（80 格），经典模式为原版 12×9；每条连锁固定 25 股，先抢到多数股才吃得到 10 倍分红。</li>
      <li>四种开局：经典（只比净资产）、稳健（无债，成就线 ¥85,000）、负债（欠 ¥8,000，成就线 ¥78,000）、地狱（欠 ¥9,600，占满 96% 授信，成就线 ¥50,000）。</li>
      <li>非经典模式下，对手的段位随财年上升，并有模式加成：稳健 +1、负债 +2、地狱 +2。</li>
      <li>非经典模式的对手都会在现金吃紧时向银行拆借续命，并在你现金薄弱时<b>主动收紧你的信贷</b>（下回合成本 ×3）——但<b>每财年最多抽贷 1 次</b>，触发概率随难度提高（稳健 28%、负债 50%、地狱 55%）。</li>
    </ul>
    <h4>银行：杠杆与三种产品</h4>
    <ul>
      <li><b>信贷</b>：信用分 ×10 + ¥1,000 就是额度。每回合利息 = 欠款 × 利率（信用越高利率越低，最低 2.5%）。</li>
      <li><b>负债警戒</b>：债务达到授信额度的 60% 时全屏泛起<b>黄光</b>，95% 转为<b>红光</b>并伴随呼吸脉动。</li>
      <li><b>现金不足</b>：不会自动卖你的股票。系统会弹窗让你选择——<b>自己卖指定股数</b>（按市价即时成交）、<b>向银行借款</b>（计入债务并计息）、<b>先记账</b>（无利息，年末董事会结算时一次性扣款，现金不够则转入债务），或<b>商业认输</b>直接以破产结束本局。</li>
      <li><b>复利</b>：每回合开始自动结息，现金付不出的部分<b>并入本金</b>，下回合按更大的本金计息——拖得越久滚得越快。债务一旦超出授信额度，银行会以 7 折强制平仓你的持股抵债；抵押物不足即<b>资不抵债</b>，本局结束。</li>
      <li><b>理财</b>：投 ¥3,000 锁定 3 回合，到期 +12%，信用 +12。钱锁住了意味着遇到突发成本会很难受。</li>
      <li><b>公司债</b>：面值 ¥2,000，4 回合内每回合票息 ¥150，到期还本；但<b>发行连锁一旦被并购，本金直接归零</b>——赌的就是这家连锁能活到还本。</li>
      <li>借款会掉信用，还款与兑付会涨信用。信用是额度的上限，也是利率的下限。</li>
      <li>财年结束时所有理财与债券强制到期结算，债务<b>不会</b>自动清零。</li>
    </ul>
    <h4>监管年（Boss 财年）</h4>
    <ul>
      <li>点击对手头像查看详情。默认显示上轮现金，情报网可查看实时持股。第 3、6 年各有一条监管规则，第 8 年同时生效两条。无尽模式每三年触发监管。</li>
      <li>并购审查（禁敌意收购）、分红上限（第 3、6、8 年分别为 4,000、7,000、9,000 DP）、合规审计（成本 ×2）、清算风暴（成本 ×1.6 且对手现金 −30%）、牌照收紧（购股 −1）、股息税、反垄断加压（倍率 ×0.7）。</li>
      <li>所以不能一套构筑打到底，得准备备用方案。</li>
    </ul>
    <h4>利息与稀有度</h4>
    <ul>
      <li>年终持仓清算要付 <b>8% 手续费</b>——囤股到年底不是免费变现，这也是现金的主要收口之一。</li>
      <li>遗物分普通／稀有／传奇三档，<b>槽位只有 5 个</b>；<b>满格后仍可购入</b>——弹窗选择替换掉一件持有遗物（被替换的立即失去效果，不可恢复）。一次性遗物用完直接腾出空位，当年即可补购。</li>
      <li>传奇遗物包括复写纸（重复最后一个大于 1 的分红倍率）、国会游说（全倍率 ×1.5）、做空机构（每次并购额外按被并购方规模给 DP）。</li>
    </ul>
    <h4>新闻事件</h4>
    <ul>
      <li>每隔 3 个回合出一条<b>风声</b>，下一回合才生效——你有整整一回合可以应对。</li>
      <li>利好：某链股价 +30%、全线 +20%、并购潮（下一笔分红 ×1.3）、财政补贴 ¥2,000。</li>
      <li>利空：某链被调查 −35%、全线抛售 −15%、流动性枯竭（年终只按 60% 兑现）、信贷紧缩（购股上限 −1）。</li>
    </ul>
    <h4>运营成本与破产</h4>
    <ul>
      <li>每回合结束支付运营成本 <code>(100 + 22 × min(持股数, 20)) × (1 + 12% × (财年−1))</code>。</li>
      <li>现金不足时会弹窗让你选择：<b>按市价卖出持股</b> / <b>向银行借款</b>（计息） / <b>先记账</b>（年末一次性扣款），也可以 <b>商业认输</b> 直接以破产结束本局。</li>
      <li>现金因此不是用来囤的，而是下一回合的履约准备。</li>
    </ul>
    <h4>多人同屏（本地热座）</h4>
    <ul>
      <li>主页「多人游戏」：预设 1–4 人，或<b>自定义座位</b>——最多 8 个位置，每个位置可设为真人 / AI / 空位，真人与 AI 可以任意穿插。</li>
      <li>每个人的<b>现金、手牌、持股、净资产独立</b>；遗物、债务、理财与债券为<b>桌面共担</b>，由 1 号位（首个真人座位）采购与结算。</li>
      <li>银行按钮只在 1 号位回合出现；AI 抽贷也只针对 1 号位。每个真人各自打满 12 回合 / 财年，回到 1 号位且全员用尽即结算。</li>
      <li>胜负：所有人一起朝共享 DP 目标推进；终局时按净资产排名分高下（经典模式直接排名）。</li>
    </ul>
    <h4>创意工坊（Mod）</h4>
    <ul>
      <li>主页「创意工坊」：内置 4 个 Mod（豪赌之夜 / 极速财年 / 荒野绞杀 / 大都会），也可导入自定义 Mod。</li>
      <li>两种导入方式：把 JSON 放进游戏目录的 <code>mods/</code> 文件夹（网页 / 桌面版自动扫描加载），或游戏内粘贴 / 选文件导入（存本地）。</li>
      <li>Mod 规则补丁可改：起始现金、初始债务、财年回合、DP 目标、AI 现金与强度、棋盘尺寸、单链股数、购股上限等。</li>
      <li><b>Mod 全自由开局</b>：点开始直接按 Mod 规则开打，不再选难度；人数最多 8 人，与本地多人完全兼容。</li>
    </ul>
    <h4>战争迷雾</h4>
    <ul>
      <li>你看不到对手的持股与总资产，只能看到其<b>上回合结束时的现金</b>。</li>
      <li>遗物「情报网」可永久解除迷雾。</li>
    </ul>
    <h4>财年结算与构筑</h4>
    <ul>
      <li>达标后选择路线。董事会可采购遗物，其他路线包括银行、研究所、基金、拍卖与黑市。董事会提供 3 件候选中最多购入 <code>2 件</code>（可花现金刷新候选）；多人局由 1 号位代为采购，遗物全员共享。</li>
      <li>遗物分三类：资源（现金/手牌/购股上限）、倍率（乘在 DP 上）、规则（解除迷雾、放宽安全线、改换股比例，以及<b>一次性技能</b>：敌意收购、断贷施压、白手套挡调查）。</li>
      <li>年度目标按难度递增，入门、稳健、负债、地狱分别每年增长 17%、20.5%、22%、28.5%，按未取整的基数计算后四舍五入到 500 DP。</li>
    </ul>
  </div>
  <div class="m-close"><button class="btn primary" id="ruleOk">明白了</button></div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#ruleOk').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ---------- 关于：项目仓库与发行信息 ---------- */
const REPO_URL = 'https://github.com/lightningmc418/bingo-ma';
const ABOUT_VERSION = 'v0.71.0 本地测试';
function showAbout(){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `
  <div class="m-title">关于 · 宾果 / M&A</div>
  <div class="m-sub">基于经典桌游 Acquire 的 Roguelike 商业大亨 · ${ABOUT_VERSION}</div>
  <div class="rules-txt">
    <h4>本版本亮点</h4><p>随机委托与连击、三格手动存档、四种对手风格、四组遗物组合与并购快讯。可在存档设置中查阅策略手册。</p>
    <ul>
      <li><b>新手教程</b>：沈万山像素教练手把手带打一局脚本化《并购风云》，毕业解锁肉鸽模式</li>
      <li><b>进阶路线</b>：教程 → 经典并购 → 肉鸽入门（比标准更温和的新档位）→ 稳健开局</li>
      <li><b>本地多人</b>：最多 8 座位，真人 / AI 任意搭配，同屏轮流竞速</li>
      <li><b>创意工坊</b>：mods 文件夹一键加载 + 自定义 Mod 导入，规则全自由开局</li>
      <li><b>拟物棋盘 + 全界面拟物化</b>：凹槽/落砖/楼群三级层次，工坊大厅像素头像教练</li>
      <li><b>成就扩展至 25 个</b>：新增「出师」及多人 / 工坊系列成就</li>
    </ul>
    <h4>项目信息</h4>
    <ul>
      <li>项目仓库：<a href="${REPO_URL}" target="_blank" rel="noopener" style="color:var(--gold)">${REPO_URL}</a></li>
      <li>网页版：<a href="https://lightningmc418.github.io/bingo-ma/" target="_blank" rel="noopener" style="color:var(--gold)">lightningmc418.github.io/bingo-ma</a></li>
      <li>安装包：仓库 <b>Releases</b> 页下载 Windows exe 与 Android apk（CI 自动构建）</li>
      <li>源码结构：<code>src/</code> 模块化源码（25 个 JS 模块 + HTML/CSS 壳）→ <code>build_game.py</code> 拼接单文件 → <code>publish.py</code> 一键发版；Tauri 2 双端工程 + GitHub Actions</li>
      <li>后端接口预留：<code>NetAPI</code>（本地热座已实现，云端多人只需实现同一接口）</li>
      <li>制作工具：WorkBuddy Agent 结对开发</li>
    </ul>
    <p style="font-size:11.5px;color:var(--muted)">规则原型来自 Acquire Standard © 其权利人；本作仅作学习与娱乐用途。</p>
  </div>
  <div class="m-close"><button class="btn primary" id="abOk">明白了</button></div>`;
  ov.appendChild(m); document.body.appendChild(ov);
  m.querySelector('#abOk').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
}

/* ---------- 主页刻字代码雨：深棕字符 + 白色下沿高光，像刻在纸上 ---------- */
let homeRainRaf = 0, homeRainOn = false;
function startHomeRain(){
  const cv = document.getElementById('rain');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const GLYPHS = '¥$%0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const CODES = ['M&A', 'TOW', 'LUX', 'AME', 'CON', 'FES', 'IMP', 'WW'];
  const SIZE = 17;
  const SPEED = 0.006;          // 缓慢漂落
  let W = 0, H = 0, cols = 0, last = 0;
  let drops = [], glyphs = [], cells = [];
  function pick(){
    return Math.random() < 0.06 ? CODES[(Math.random() * CODES.length) | 0]
                                : GLYPHS[(Math.random() * GLYPHS.length) | 0];
  }
  function measure(){
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = 'top';
    cols = Math.ceil(W / SIZE) + 1;
  }
  function seed(){
    drops = new Array(cols); glyphs = new Array(cols); cells = new Array(cols);
    for (let i = 0; i < cols; i++) {
      drops[i] = Math.random() * (H / SIZE);
      glyphs[i] = pick();
      cells[i] = Math.floor(drops[i]);
    }
  }
  function paint(dt){
    // 每帧完全清除：字符只保留 3 格短尾迹，随后自己消失，不会沉积糊屏
    ctx.clearRect(0, 0, W, H);
    ctx.font = 'italic 15px Georgia,"Times New Roman",serif';
    const step = dt * SPEED;
    for (let i = 0; i < cols; i++) {
      drops[i] += step;
      const c = Math.floor(drops[i]);
      if (c !== cells[i]) { cells[i] = c; glyphs[i] = pick(); }
      const y = c * SIZE;
      if (y > -SIZE * 4 && y < H) {
        const g = glyphs[i];
        // 短尾迹：头上方 1-3 格渐隐的残影
        for (let j = 3; j >= 1; j--) {
          const yj = y - j * SIZE;
          if (yj < -SIZE) continue;
          const a = 0.15 - j * 0.042;
          ctx.fillStyle = 'rgba(255,255,255,.65)';
          ctx.fillText(g, i * SIZE, yj + 1);
          ctx.fillStyle = 'rgba(97,78,54,' + a.toFixed(3) + ')';
          ctx.fillText(g, i * SIZE, yj);
        }
        const head = g.length > 1;
        // 刻字头部：先画 1px 白色下沿高光，再画深棕字符
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.fillText(g, i * SIZE, y + 1);
        ctx.fillStyle = head ? 'rgba(140,110,60,.75)' : 'rgba(97,78,54,.4)';
        ctx.fillText(g, i * SIZE, y);
      }
      if (y > H && Math.random() > 0.988) {
        drops[i] = -Math.random() * 24;
        cells[i] = Math.floor(drops[i]);
        glyphs[i] = pick();
      }
    }
  }
  function boot(){
    measure(); seed();
    ctx.clearRect(0, 0, W, H);
  }
  boot();
  window.addEventListener('resize', boot);
  window.addEventListener('orientationchange', () => setTimeout(boot, 180));
  function frame(t){
    if (!homeRainOn) return;
    const dt = Math.min(70, last ? t - last : 16.67);
    last = t;
    paint(dt);
    homeRainRaf = requestAnimationFrame(frame);
  }
  homeRainOn = true;
  last = 0;
  cancelAnimationFrame(homeRainRaf);
  homeRainRaf = requestAnimationFrame(frame);
}
function stopHomeRain(){
  homeRainOn = false;
  cancelAnimationFrame(homeRainRaf);
}
function hideHome(){
  stopHomeRain();
  const hm = document.getElementById('home');
  if (!hm) return;
  hm.classList.add('hide');
  setTimeout(() => { if (hm.classList.contains('hide')) hm.style.display = 'none'; }, 460);
}
function showHome(){
  const hm = document.getElementById('home');
  if (!hm) return;
  hm.classList.remove('hide');
  hm.style.display = '';
  refreshDesk();
}
