/* 行情委托及连锁经营 */
function pulseTurn(){
 S.combo=0;
 if(RUN.classic||!isHumanTurn())return;
 const i=S.turn,round=RUN.seatTurns[i],book=RUN.orders||(RUN.orders={});
 if(book[i]&&round<=book[i].until)return;
 if(book[i]?.taken&&!book[i].won)addLog(CP().name+' 的委托到期，保证金未收回');
 const left=Math.min(3,RULES.turnsPerYear-round+1);
 const offers=[['经营',left+1,320],['扩张',left,400],['连击',1,450],['创立',1,360],['并购',1,750]];
 const [label,need,reward]=offers[Math.floor(rollH()*(activeChains().length>=2?5:4))];
 book[i]={label,need,reward,until:round+left-1,count:0,taken:false,won:false}
}
function orderBar(w){
 const o=RUN.orders?.[S.turn];
 if(RUN.classic||!isHumanTurn()||!o||S.over)return;
 const b=document.createElement('button');b.className='orderE'+(o.taken?' signed':'');
 b.textContent= o.won?'✓ 委托完成　+'+o.reward+' DP':(o.taken?'已接':'接单')+' · '+o.label+' '+o.count+'/'+o.need+'　余'+(o.until-RUN.seatTurns[S.turn]+1)+'轮';
 b.onclick=()=>{
 if(S.busy||S.resolving||S.over||!isHumanTurn())return;
 const gen=S.gen,p=CP();
 const v=deskModal('交易所委托 · '+o.label,`<p>第 ${o.until} 轮结束前，${({经营:'完成创立、扩张或并购共',扩张:'向已有公司扩张',连击:'同回合连续经营两张，累计',创立:'创立新公司',并购:'通过落子发起并购'})[o.label]} ${o.need} 次。只计接单后你本人的落子。</p><p>签约扣 ¥200。达标返还 ¥200 并加 ${o.reward} DP，超时损失保证金。每三轮更换委托。</p><p>连续创立、扩张或并购可获得 20、40、80 DP，之后每次 80 DP。孤立落子或换人会中断连击。第 2、3 张及以后连击落子触发并购时，你的分红 DP 分别乘 1.25、1.5。</p>${o.taken?'<b>'+(o.won?'结算完成':'已接单 · '+o.count+'/'+o.need)+'</b>':'<button class="btn primary" id="signE">支付 ¥200 接单</button>'}`);
 const sign=v.querySelector('#signE');if(!sign)return;
 if(p.cash<200){sign.disabled=true;sign.textContent='现金不足'}
 sign.onclick=()=>{if(o.taken||S.gen!==gen||CP()!==p||p.cash<200)return;o.taken=true;p.cash-=200;addLog(p.name+' 接下'+o.label+'委托，支付 ¥200');v.remove();renderAll();chime([392,523])}
 };
 w.prepend(b)
}
function actionName(k){
 const a=analyze(k);
 return a.adj.length>1?'并购':a.adj.length?'扩张':a.group.length>1&&availableBrands().length?'创立':'布局'
}
function pulsePlay(p,k,kind){
 if(p.isAI||RUN.classic)return;
 if(!S.cells.get(k).chain){
 if(S.combo)toast('布局 · 连击中断');S.combo=0;chime([247]);return
 }
 S.combo=(S.combo||0)+1;
 const o=RUN.orders?.[p.id],points=(hasRelic("comboH")&&S.combo>1?40:20)*2**Math.min(2,S.combo-1);
 let extra=0;
 if(o?.taken&&!o.won&&(o.label===kind||o.label==='经营'||(o.label==='连击'&&S.combo===2))){
 if(++o.count>=o.need){o.won=true;if(RUN.h)RUN.h.orderWon=true;extra=o.reward+(hasRelic("orderH")?300:0);p.cash+=200;addLog('委托达标 · 返还 ¥200，奖励 '+extra+' DP')}
 }
 RUN.dp+=points+extra;
 addLog(p.name+' · '+kind+' '+S.combo+' 连击　+'+points+' DP');
 if(!window.deskReady)return;
 rippleF(k,S.combo);
 const target=document.querySelector('.cell[data-k="'+k+'"]');
 if(target&&!deskRead('fast',false)){
 const r=target.getBoundingClientRect(),f=document.createElement('div');f.className='pointE';
 f.style.left=Math.max(85,Math.min(innerWidth-85,r.left+r.width/2))+'px';f.style.top=Math.max(105,r.top)+'px';
 f.textContent=kind+' ×'+S.combo+'　+'+(points+extra)+' DP';document.body.appendChild(f);setTimeout(()=>f.remove(),1150);
 target.animate?.([{transform:'scale(.75)'},{transform:'scale(1.14)',filter:'brightness(1.6)'},{transform:'scale(1)'}],{duration:340});
 }
 if(extra)toast('委托兑现　+¥200　+'+extra+' DP');
 chime(extra?[392,494,587,784]:[330,392,494,659].slice(0,Math.min(4,S.combo+1)));
}
function dividendE(title,base,parts,total,capped){
 if(!window.deskReady||RUN.classic||TUT.active)return;
 const gen=S.gen,fast=deskRead('fast',false);
 const d=document.createElement('aside');d.className='payE';
 d.innerHTML=`<small>${title}　/　基础 ${base.toLocaleString()}</small><div></div><strong></strong>`;
 const layer=$('#scoreLayer');layer.appendChild(d);
 let x=base,idx=0;const val=d.querySelector('strong');
 function beat(){
 if(S.gen!==gen||!d.isConnected){d.remove();return}
 const item=parts[idx++];
 if(item){x*=item.v;const tag=document.createElement('span');tag.textContent=item.l+' ×'+Number(item.v.toFixed(2));d.querySelector('div').appendChild(tag)}
 val.textContent=(item?Math.round(x).toLocaleString():(capped?'封顶 ':'')+'+'+total.toLocaleString())+' DP';
 if(!fast){chime([Math.min(1250,392*1.16**idx)]);val.animate?.([{transform:'scale(1.24)'},{transform:'scale(1)'}],{duration:240})}
 if(item)setTimeout(beat,fast?0:260);
 else{d.classList.add('jackpotE');setTimeout(()=>d.remove(),fast?650:1450)}
 }
 beat()
}
function flushPay(){
 const batch=S.payouts||[];S.payouts=null;
 batch.forEach(a=>dividendE(...a))
}
function paintCity(){
 const city=document.querySelector('svg.city');if(!city)return;
 const ns='http://www.w3.org/2000/svg';
 for(let i=0;i<56;i++){
 const star=document.createElementNS(ns,'circle');
 star.setAttribute('cx',(i*193)%1430);star.setAttribute('cy',50+i*79%680);star.setAttribute('r',1+i%3*.45);
 star.setAttribute('fill','#f7d17c');star.style.animation='driftE '+(6+i%7)+'s '+(-i%11)+'s linear infinite';city.appendChild(star)
 }
}
if(window.deskReady)paintCity()
