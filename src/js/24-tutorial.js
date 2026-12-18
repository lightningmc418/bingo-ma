const TUT={active:false},TUT_KEY='bingo71.lesson';
function tutDone(){return deskRead(TUT_KEY,false)}
function lessonExit(done){
 if(!TUT.active)return;
 TUT.active=false;window.lessonRunning=false;clearInterval(TUT.timer);S.gen++;S.over=true;S.busy=false;
 document.removeEventListener('click',lessonGuard,true);document.body.classList.remove('lesson');
 document.querySelectorAll('.overlay,.alertH,.tutMark,#lesson').forEach(e=>e.id==='lesson'||e.classList.contains('overlay')||e.classList.contains('alertH')?e.remove():e.classList.remove('tutMark'));
 if(done){deskWrite(TUT_KEY,true);unlock('tut_done')}
 showModeSelect()
}
function lessonGuard(e){
 if(!TUT.active||e.target.closest('#lessonExit,.impactF,.alertH'))return;
 const allowed=TUT.target;
 if(!allowed||!e.target.closest(allowed)){e.stopImmediatePropagation();e.preventDefault()}
 else {TUT.target=null;queueMicrotask(()=>{if(TUT.active)lessonTick()})}
}
function startTutorial(){
 hideHome();TUT.active=true;window.lessonRunning=true;TUT.target=null;PENDING_MOD=null;PENDING_HUMANS=1;
 const v=deskModal('沈万山 · 第一个财年',`<p>练习局只有两轮，固定手牌，没有 AI，不会改动正式进度。先选天赋，再亲手做一次并购。</p><div class="choicesH"></div>`);
 v.querySelector('.closeDesk').onclick=()=>lessonExit(false);
 for(const t of traitsH().slice(0,3)){
 const b=document.createElement('button');b.innerHTML='<b>'+t.name+'</b>'+t.desc;
 v.querySelector('.choicesH').appendChild(b);b.onclick=()=>{
 v.remove();const h=planH(710);h.trait=t;newRun('rookie',1,['human'],h);RULES.turnsPerYear=2;
 const cells=['4_2','5_2','6_2','6_3'];for(const k of [...cells,'2_2'])S.cells.get(k).placed=true;
 foundGroup(cells,'luxor',FH());FH().hand=['1_2','4_1','3_2','7_6','8_7','9_6'].slice(0,handSizeNow());
 S.deck=[...S.cells.keys()].filter(k=>!S.cells.get(k).placed&&!FH().hand.includes(k));
 RUN.orders[0]={label:'并购',count:0,need:1,reward:750,until:2};
 S.newsForecast={tpl:NEWS.find(n=>n.id==='wave'),text:'下一笔并购分红 ×1.3',turns:1};
 document.body.classList.add('lesson');
 $('.app').insertAdjacentHTML('afterbegin','<div id="lesson"><b>沈万山</b><span></span><button id="lessonExit">退出</button></div>');
 $('#lessonExit').onclick=()=>lessonExit(false);
 document.addEventListener('click',lessonGuard,true);
 renderAll();lessonTick();TUT.timer=setInterval(lessonTick,75)
 }}
}
function lessonTick(){
 if(!TUT.active||$('#graduate'))return;
 const tile=k=>'.htile[data-k="'+k+'"],.cell[data-k="'+k+'"]';
 const first=RUN.playerTurns===1,play=S.phase==='play';
 let target='',tip='';
 if($('#yeOk')){target='#yeOk';tip='清算后已过线！每年都要达标，没达标就结束本局。现在选路线。'}
 else if($('[data-route]')){target='[data-route="shop"]';tip='每年三选一。这次进董事会，把现金变成下一年的优势。'}
 else if($('#skipShop')){
 if(RUN.relics.length){target='#skipShop';tip='遗物跨年保留，最多五件。结束采购，看看你的成绩。'}
 else{target='.relic-card:first-child';tip='买第一件「做市商」，每轮能多买一股。搭配「多数股溢价」还能提高多数股分红。'}
 }
 else if($('#signE')){target='#signE';tip='支付 ¥200 保证金。两轮内并购，退本金并拿 750 DP。'}
 else if($('.brand-card')){target='.brand-card:first-child';tip='选择塔楼。创始人免费拿一股。'}
 else if($('#moCash')){target='#moCash';tip='塔楼被收购，你是最大股东。点出售收回现金，观察倍率如何叠加。'}
 else if(S.busy)tip='正在结算。观察棋盘和分红倍率。';
 else if(first&&!RUN.orders[0].taken){target='.orderE';tip='目标是攒够 '+RUN.target+' DP。右上角预告下一轮有并购潮，先点「接单」。'}
 else if(first&&!S.plays){target=tile('1_2');tip='点 2C，连上旁边的空地 3C，创立公司。只算上下左右相邻。'}
 else if(first&&play){target='#actions .primary';tip='先别打 4C。等下一轮并购潮再合并，现在进入购股。'}
 else if(first&&!S.buys){target='.buyrow:first-child';tip='买一股塔楼，提高持股。正式对局里，要和对手争夺前两名分红。'}
 else if(first){target='#actions .primary';tip='结束回合会补一张牌并扣运营费。现金不够时要筹钱。'}
 else if(!S.plays){target=tile('4_1');tip='并购潮生效，分红 ×1.3。先打 5B 扩张卢克索，为下一张累积连击。'}
 else if(S.plays===1){target=tile('3_2');tip='打 4C 连通两家公司。大公司吞并小公司，第二次连续经营让你的分红再乘 1.25。'}
 else{target='#actions .primary';tip=play?'已获 '+RUN.dp.toLocaleString()+' DP。委托也完成了。进入购股。':'这次不用再买，点结束回合，结算第一年。'}
 TUT.target=target;
 const bar=$('#lesson');if(bar.querySelector('span').textContent!==tip)bar.querySelector('span').textContent=tip;
 for(const e of document.querySelectorAll('.tutMark'))if(!target||!e.matches(target))e.classList.remove('tutMark');
 if(target)for(const e of document.querySelectorAll(target))if(!e.classList.contains('tutMark')){e.classList.add('tutMark');if(!e.classList.contains('cell'))e.scrollIntoView?.({block:'nearest'})}
}
function lessonWin(){
 clearInterval(TUT.timer);TUT.target='#graduate';$('#lesson span').textContent='第一年完成！下一步，带着自己的策略开始正式挑战。';
 const box=deskModal('财年通过 · '+RUN.dp.toLocaleString()+' DP','<p>你完成了委托和并购，并买下做市商。正式局每年最多 12 轮，第 3、6 年有监管，第 8 年有两条监管规则。</p><p>连续八年达标或让全部对手同年破产即可获胜。每局只有一条命，退出可以续玩，失败不能回档。</p>');
 const b=box.querySelector('.closeDesk');b.id='graduate';b.textContent='完成教学，选择模式';b.onclick=()=>lessonExit(true)
}
