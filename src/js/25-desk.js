/* 本地试玩版 • 交易所 */
function investor(p){
 return ['孟千棠','沈万山','宋知远','顾北辰','韩清野','陆云舟','白景舟','吕慕白','唐书白','苏鸿儒'].indexOf(p.name)&3;
}
function styleName(p){return ['并购','稳健','低吸','控股'][investor(p)]}
function combinations(){return [
 {ids:['market','premium'],kind:'maj',name:'控股集团',mul:1.25},
 {ids:['swap','alliance'],kind:'min',name:'交叉持股',mul:1.35},
 {ids:['scale','antitrust'],name:'规模经济',mul:1.2},
 {ids:['intel','boardroom'],name:'内部研究',mul:1.15}
]}
function pairTip(id){return combinations().filter(x=>x.ids.includes(id)).map(x=>{
 const other=x.ids.find(i=>i!==id);
 return `<div class="pair">${hasRelic(other)?'可激活':'搭配 '+RELIC_MAP[other].name} · ${x.name}<br>${x.kind==='maj'?'多数股':x.kind?'少数股':'全部'}分红 DP ×${x.mul}</div>`
}).join('')}
function deskRead(k,f){try{return JSON.parse(localStorage.getItem('bingo71.'+k))??f}catch{return f}}
function deskWrite(k,v){try{localStorage.setItem('bingo71.'+k,JSON.stringify(v));return true}catch{return false}}
function refreshDesk(){
 if(!window.deskReady)return;
 document.querySelector('.alertH')?.remove();
 const b=document.getElementById('resumeD');if(!b)return;
 const d=deskRead('journey',null)||deskRead('auto',null);b.hidden=!d;
 if(d)b.textContent='继续游戏　'+d.run.mode.name+' · 第 '+d.run.year+' 年';
}
function queueDeskSave(){
 if(!window.deskReady || !window.deskPlaying)return;
 if(RUN.h&&safeDesk()){checkpointH();return}
 clearTimeout(window.deskTimer);
 window.deskTimer=setTimeout(()=>saveDesk(),80)
}
function safeDesk(){
 return window.deskPlaying && !TUT.active && !S.busy && !S.resolving && !RUN.over && !S.over && !RUN.finale && isHumanTurn()
}
function saveDesk(k='auto'){
 if(!safeDesk())return false;
 if(RUN.h){if(k!=="auto")return false;checkpointH();return true}
 const record={v:1,date:Date.now(),state:{...S,cells:Array.from(S.cells),everFounded:Array.from(S.everFounded)},run:RUN,rules:RULES};
 if(!deskWrite(k,record)){if(!window.deskWarn){window.deskWarn=true;toast('浏览器未允许保存，请保持本页打开')}return false}
 if(k==='auto' && window.deskYear!==RUN.year){window.deskYear=RUN.year;deskWrite('year',record)}
 return true
}
function resumeDesk(k){
 const d=deskRead(k,null);if(!d||d.v!==1||(d.run.h&&k!=='journey'))return;
 if(RUN.h&&window.deskPlaying&&k!=='journey'&&$('#home').classList.contains('hide'))return;
 const gen=S.gen+1;
 for(const key of Object.keys(S))delete S[key];for(const key of Object.keys(RUN))delete RUN[key];
 Object.assign(S,d.state,{gen,cells:new Map(d.state.cells),everFounded:new Set(d.state.everFounded)});
 Object.assign(RUN,d.run);Object.assign(RULES,d.rules);
 window.deskYear=RUN.year;window.deskPlaying=true;PENDING_MOD=null;
 document.body.classList.toggle('mode-classic',RUN.classic);
 hideHome();buildBoard();$('#log').innerHTML=S.log.map(l=>'<div>'+l+'</div>').join('');
 renderAll();if(RUN.h)return restoreH();showTurnBanner('已恢复 · '+CP().name+'的回合')
}
function deskModal(title,content){
 const ov=document.createElement('div');ov.className='overlay deskOverlay';
 ov.innerHTML=`<div class="modal deskBox"><div class="m-title">${title}</div>${content}<div class="m-close"><button class="btn closeDesk">返回</button></div></div>`;
 document.body.appendChild(ov);ov.querySelector('.closeDesk').onclick=()=>ov.remove();return ov
}
function deskOptions(){
 const running=!!safeDesk()&&$('#home').classList.contains('hide');
 const slots=running&&RUN.h?'<p>挑战中 · 只能继续最新进度</p>':['auto','year','slot1','slot2','slot3'].map((k,i)=>{
 const d=deskRead(k,null);
 return `<div class="slot"><div><b>${['自动','年初','存档一','存档二','存档三'][i]}</b>　${d?d.run.mode.name+' · 财年 '+d.run.year+' · '+money(d.state.players[d.run.firstHuman].cash):'空'}<small>${d?new Date(d.date).toLocaleString():''}</small></div>${running&&i>1?'<button class="btn" data-store="'+k+'">保存</button>':''}${d?'<button class="btn" data-load="'+k+'">读取</button>':''}</div>`
 }).join('');
 const ov=deskModal('存档与设置',`<p>肉鸽一命通关，仅保存最新进度。以下存档槽供经典模式使用。</p>${slots}
 <p><label><input type="checkbox" id="audioD" ${deskRead('sound',true)?'checked':''}> 成交音效</label>　　 <label><input type="checkbox" id="motionD" ${deskRead('fast',false)?'checked':''}> 精简动画</label></p>
 <details><summary>策略手册 · 对手与遗物</summary><p>并购型偏爱连通公司，稳健型保留现金并扩张，低吸型偏爱平价股票，控股型会争抢第一大股东。</p>${combinations().map(c=>'<p>'+c.ids.map(i=>RELIC_MAP[i].name).join(' ＋ ')+pairTip(c.ids[0])+'</p>').join('')}</details>`);
 ov.querySelectorAll('[data-store]').forEach(b=>b.onclick=()=>{if(deskRead(b.dataset.store,null)&&!confirm('覆盖这个手动存档？'))return;if(saveDesk(b.dataset.store)){ov.remove();deskOptions()}});
 ov.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{if(running&&!confirm('读取存档会替换当前进度，继续吗？'))return;ov.remove();resumeDesk(b.dataset.load)});
 $('#audioD').onchange=e=>{deskWrite('sound',e.target.checked);chime([440,660])};
 $('#motionD').onchange=e=>{deskWrite('fast',e.target.checked);document.body.classList.toggle('simpleD',e.target.checked)}
}
function chime(notes){
 if(!deskRead('sound',true)||!window.AudioContext)return;
 try{const a=window.deskAudio||(window.deskAudio=new AudioContext());
 notes.forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.085;o.frequency.value=f;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.42);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.43)})}catch{}
}
function dealSnapshot(c){return {size:c.size,price:chainPrice(c.id),cash:S.players.filter(p=>!p.isAI).reduce((s,p)=>s+p.cash,0),dp:RUN.dp}}
function dealReport(c,reports,before,actor){
 const after=dealSnapshot(c),title=brandOf(c.id).zh+' 收购 '+reports.map(r=>brandOf(r.absId).zh).join('、');
 const caption=`规模 ${before.size} → ${after.size} 格　股价 ${money(before.price)} → ${money(after.price)}`;
 const result=`${RUN.humans>1?'真人合计':'你'}到账 +${money(after.cash-before.cash)}${RUN.classic?'':'　+'+(after.dp-before.dp)+' DP'}`;
 addLog(caption+' · '+result);
 if(actor?.isAI)addLog(actor.name+'「'+['先拿下这家公司，下一步轮到谁？','留够过冬的钱，才能做大生意。','买得便宜，才有今天这笔利润。','董事会里，多一票就够了。'][investor(actor)]+'」');
 if(!window.deskReady||TUT.active||!document.querySelector('.home-inner'))return;
 if(after.dp===before.dp)chime([330,415,494,659]);if(deskRead('fast',false))return;
 document.querySelector('.dealD')?.remove();
 const card=document.createElement('button');card.className='dealD';
 card.innerHTML=`<small>并购快讯　 /　 ${actor?.name||'市场'} 发起</small><strong>${title}</strong>${caption}<b>${result}</b>`;
 document.body.appendChild(card);card.onclick=()=>card.remove();setTimeout(()=>card.remove(),3200)
}
if(document.getElementById('resumeD') && document.documentElement?.nodeType===1 && typeof window.addEventListener==='function'){
 window.deskReady=true;window.deskPlaying=false;
 $('#resumeD').onclick=()=>resumeDesk(deskRead('journey',null)?'journey':'auto');
 $('#configD').onclick=deskOptions;
 $('#btnAbout').textContent='存档';$('#btnAbout').onclick=()=>{if(safeDesk())deskOptions();else toast('请在你的行动阶段打开存档')};
 document.body.classList.toggle('simpleD',deskRead('fast',false));
 window.addEventListener('pagehide',()=>saveDesk());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDesk()});
 refreshDesk()
}
function brokerIcon(p){
 if(!p.isAI)return `<i class="seal" style="background:${p.color}">${p.name[0]}</i>`;
 const k=investor(p),h=['#2a2020','#e4ded1','#442820','#201e20'][k];
 const hairstyle=[
 'M7 15Q4 4 17 5L25 2Q29 7 23 9L25 15L21 10L9 12L8 17Z',
 'M7 16Q4 8 11 7Q16 1 23 8L25 17L22 14L20 9L11 10L9 15Z',
 'M4 24Q2 4 16 4Q29 3 28 25L21 22L22 11L17 8L10 14L10 23Z',
 'M6 15Q3 5 14 4Q26 3 25 16L22 12L20 8L9 12L8 17Z'][k];
 return `<svg class="brokerD" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="${p.color}"/><path fill="#e6ad79" d="M8 9H24V18L19 24V28H13V24L8 18Z"/><path fill="${h}" d="${hairstyle}"/><path fill="#162a31" d="M1 32L4 26L12 23L16 26L20 23L28 26L31 32Z"/><path fill="ivory" d="M11 23L16 26L21 23L17 32H15Z"/><path stroke="#372a22" stroke-width="1.7" d="M10 15h3m5 0h3m-7 5h4"/>${k%2?'<g fill="none" stroke="#372a22"><circle cx="12" cy="15" r="3"/><circle cx="20" cy="15" r="3"/><path d="M15 15h2"/></g>':''}${k===1?'<path fill="white" d="M9 18L16 22L23 18L20 24L16 26L11 23Z"/>':''}</svg>`
}

