/* 单局随机数与年度进程 */
function rollH(h=RUN.h){
 if(!h)return Math.random();
 h.rng=(Math.imul(1664525,h.rng)+1013904223)>>>0;
 return h.rng/4294967296
}
function sampleH(a,n,h=RUN.h){
 const src=a.slice(),out=[];
 while(src.length&&out.length<n)out.push(src.splice(Math.floor(rollH(h)*src.length),1)[0]);
 return out
}
function planH(seed){
 const h={seed,rng:seed,bosses:{},endless:false,hard:false};
 const [a,b,c]=sampleH(REGS,3,h);
 const d=sampleH(REGS.filter(r=>![a,b,c].includes(r)&&!(r.costMul&&c.costMul)),1,h)[0];
 h.bosses[3]=a;h.bosses[6]=b;
 h.bosses[8]={...c,...d,id:'last',name:'终局 · '+c.name+'＋'+d.name,desc:c.desc+'；'+d.desc,noHostile:[c,d].some(r=>r.id==='noHostile')};
 for(const [year,r] of Object.entries(h.bosses))if(r.dpCap){
 const cap=4000+1000*(Number(year)-3);
 h.bosses[year]={...r,dpCap:cap,desc:r.desc.replace('¥4,000',cap.toLocaleString('en-US'))}
 }
 return h
}
function traitsH(){
 const list=[
 ['bank','银行世家','贷款利率减半，初始现金 −20%'],
 ['deal','并购专家','并购分红 DP ×1.4，购股价格 +10%'],
 ['land','城市开发商','每次落子扩张获 ¥180，起手少一张'],
 ['eye','消息灵通','开局自带情报网，每轮运营费 +¥80'],
 ['risk','逆势投机','每次并购分红 DP 随机 ×0.65、×1.1 或 ×2'],
 ['light','轻装上阵','开局随机获得一件稀有遗物，初始现金 −30%']
 ];
 if(deskRead('record',{}).best>=3)list.push(['expert','长线投资','年末股票结息 DP 提高 40%，并购分红 DP ×0.9']);
 if(deskRead('record',{}).wins)list.push(['lev','杠杆收购','负债时并购分红 DP ×1.6，开局增加 ¥2,000 债务']);
 return list.map(([id,name,desc])=>({id,name,desc}))
}
function traitH(id){return RUN.h?.trait?.id===id}
function embarkH(id,humans=1,seats){
 if(id==='classic')return newRun(id,humans,seats);
 const seed=crypto.getRandomValues(new Uint32Array(1))[0],h=planH(seed);
 const opts=sampleH(traitsH(),3,h),record=deskRead('record',{});
 const ov=deskModal('选择开局天赋',`<p>连续 8 年达标，或同年淘汰全部对手。破产或年度未达标即结束。开局后仅保留最新进度。</p>
 <div class="choicesH">${opts.map((t,i)=>'<button data-t="'+i+'"><b>'+t.name+'</b>'+t.desc+'</button>').join('')}</div>
 <p>第三年监管 · ${h.bosses[3].name}　${h.bosses[3].desc}</p>
 ${record.wins?'<label><input type="checkbox" id="hardH"> 进阶挑战 · 目标提高 20%</label>':''}
 <small>种子 ${seed}　·　已通过 ${record.best||0} 年　·　通关 ${record.wins||0} 次</small>`);
 ov.querySelector('.closeDesk').onclick=()=>{ov.remove();PENDING_MOD=null;showHome()};
 ov.querySelectorAll('[data-t]').forEach((b,i)=>b.onclick=()=>{
 if(deskRead('journey',null)&&!confirm('开始新挑战会放弃现有肉鸽进度，继续吗？'))return;
 h.trait=opts[i];h.hard=!!$('#hardH')?.checked;ov.remove();hideHome();
 newRun(id,humans,seats,h)
 })
}
function startTraitsH(){
 if(!RUN.h)return;
 if(traitH('bank'))RUN.mode.cash=Math.round(RUN.mode.cash*.8);
 if(traitH('eye'))RUN.relics.push('intel');
 if(traitH('light')){RUN.mode.cash=Math.round(RUN.mode.cash*.7);RUN.relics.push(sampleH(RELICS.filter(r=>r.rarity==='rare'),1)[0].id)}
 if(traitH('lev'))RUN.debt+=2000;
 RUN.mode.targetMul=(RUN.mode.targetMul||1)*(RUN.h.hard?1.2:1)
}
function priceH(id){return Math.round(chainPrice(id)*(traitH('deal')?1.1:1))}
function recordH(win=false){
 if(TUT.active)return;
 if(!RUN.h)return;
 const r=deskRead('record',{});r.best=Math.max(r.best||0,RUN.year);
 if(win&&!RUN.h.won){r.wins=(r.wins||0)+1;RUN.h.won=true}
 deskWrite('record',r)
}
function retireH(){
 if(!RUN.h)return;
 clearTimeout(window.deskTimer);window.deskPlaying=false;
 deskWrite('journey',null);refreshDesk()
}
function checkpointH(stage='turn'){
 if(!RUN.h||!window.deskPlaying||RUN.over||RUN.finale)return;
 RUN.h.stage=stage;
 const rec={v:1,date:Date.now(),state:{...S,cells:[...S.cells],everFounded:[...S.everFounded]},run:RUN,rules:RULES};
 if(!deskWrite('journey',rec)&&!window.deskWarn){window.deskWarn=true;toast('浏览器未允许存档，关闭页面会失去进度')}
}
function restoreH(){
 const h=RUN.h;
 if(h.stage==='routes')return routesH();
 if(h.stage==='shop')return showShop();
 if(h.stage==='victory')return wonH();
 if(h.stage==='year')return showYearEnd(true,h.liq,h.div);
 if(h.stage==='ai'){S.busy=true;aiTurn(CP());return}
 showTurnBanner('继续挑战 · 第 '+RUN.year+' 年')
}
function wonH(){
 recordH(true);unlock('victory');if(RUN.mode.id==='hell')unlock('hell_victory');
 if(myNet()>=RUN.mode.winNet)unlock('tycoon');
 checkpointH('victory');
 const ov=deskModal('八年达标 · 资本之巅',`<p>累计 ${RUN.totalDP.toLocaleString()} DP　净资产 ${money(myNet())}</p>
 <p>已解锁进阶难度与杠杆收购。继续无尽模式会保留这次通关记录。</p><button class="btn primary" id="endlessH">挑战第九年</button>`);
 const close=ov.querySelector('.closeDesk');close.textContent='结束并返回主页';close.onclick=()=>{ov.remove();retireH();showHome()};
 $('#endlessH').onclick=()=>{ov.remove();RUN.h.endless=true;routesH()}
}
function routesH(){
 const h=RUN.h;
 const opts=[['bank','银行','偿还最多 ¥2,000 债务，无债时获得 ¥1,000'],['fund','私人基金','立即获得 ¥1,600 现金'],['risk','黑市','支付 ¥900，随机获得 ¥3,600 或一无所获'],['auction','拍卖行','花费 ¥1,800 随机购入一件稀有或传奇遗物'],['research','研究所','下一年额外抽两张起手牌']];
 if(!h.routes)h.routes=[['shop','董事会','从三件遗物中采购，最多两件'],...sampleH(opts.filter(([k])=>k==='auction'?FH().cash>=1800&&RUN.relics.length<RELIC_SLOTS&&RELICS.some(r=>r.rarity!=='common'&&!hasRelic(r.id)):k!=='risk'||FH().cash>=900),2)];
 checkpointH('routes');
 const boss=nextBossH();
 const ov=deskModal('下一站 · 三选一',`<p>第 ${RUN.year+1} 年　目标 ${targetFor(RUN.year+1).toLocaleString()} DP</p>
 ${boss?'<p class="warnH">监管预告 · '+boss.name+'<br>'+boss.desc+'</p>':''}
 <div class="choicesH">${h.routes.map(([k,name,desc])=>'<button data-route="'+k+'"><b>'+name+'</b>'+desc+'</button>').join('')}</div>`);
 ov.querySelector('.closeDesk').remove();
 ov.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
 ov.remove();h.routes=null;const k=b.dataset.route,p=FH();
 if(k==='shop')return showShop();
 if(k==='bank'){if(RUN.debt>0)RUN.debt=Math.max(0,RUN.debt-2000);else p.cash+=1000}
 if(k==='fund')p.cash+=1600;
 if(k==='research')h.study=RUN.year+1;
 if(k==='risk'){const v=rollH()<.5?2700:-900;p.cash+=v;h.receipt='黑市净收益 '+money(v)}
 if(k==='auction'){p.cash-=1800;const r=sampleH(RELICS.filter(x=>x.rarity!=='common'&&!hasRelic(x.id)),1)[0];RUN.relics.push(r.id);h.receipt='拍得 '+r.name}
 beginNextYear()
 })
}
