/* 行情、对手和年度规则 */
function currentEffectsH(){
 const list=[];
 if(RUN.reg)list.push('监管 · '+RUN.reg.name+'　'+RUN.reg.desc);
 if(S.newsForecast)list.push('下轮 · '+S.newsForecast.text+' · '+eventDurationH(S.newsForecast.tpl));
 if(S.news?.tpl.grant)list.push(S.news.text);
 if(S.news?.cancelled)list.push(S.news.text);else if(S.news?.tpl.mod)list.push('剩 '+S.news.turnsLeft+' 轮 · '+S.news.text);
 if(RUN.buyPenalty)list.push('本年购股上限 −1');
 if(RUN.mergerMul>1)list.push('下次真人并购分红 ×'+RUN.mergerMul);
 for(const id of S.unlocked)if(S.chains[id].frozen)list.push(brandOf(id).zh+' 本年停牌，清算按六折');
 return list
}
function eventDurationH(t){
 return t.mod?'持续 '+(t.turns||1)+' 轮':t.grant?'立即到账':t.mergerMul?'本年下一次真人分红':'至财年结束'
}
function flashH(label,title,text,kind='boss',duration='本财年'){
 if(!window.deskReady||!window.deskPlaying||TUT.active)return;
 document.querySelector('.alertH')?.remove();
 const box=document.createElement('button');box.className='alertH '+kind;
 box.setAttribute('role','status');box.setAttribute('aria-live','polite');
 box.innerHTML=`<small>${label}　 ·　 ${duration}</small><strong>${title}</strong><span>${text}</span><i></i>`;
 const bounds=$('.board-area').getBoundingClientRect();
 box.style.left=(bounds.left+bounds.width/2)+'px';box.style.top=(bounds.top+bounds.height*.38)+'px';
 box.style.maxWidth=Math.max(220,bounds.width-20)+'px';
 box.onclick=()=>box.remove();document.body.appendChild(box);
 chime(kind==='bad'?[392,311,233]:kind==='good'?[392,494,659]:[330,440,330]);
 setTimeout(()=>box.remove(),4000)
}
function marketH(){
 if(!window.focusReadyG||TUT.active||!S.players.length)return;
 const w=$('#newsBar');
 w.querySelectorAll('.nw,.rivalsH,.marketH').forEach(e=>e.remove());
 const rivals=document.createElement('div');rivals.className='rivalsH';
 S.players.filter(p=>p.isAI).forEach(p=>{
 const cash=hasRelic('intel')?p.cash:p.cashShown??p.cash;
 const b=document.createElement('button');
 b.className='rivalH'+(p.bankrupt?' out':CP()===p?' active':cash<upkeepOf(p)*2?' low':'');
 b.innerHTML=brokerIcon(p)+'<span>'+(p.bankrupt?'出局':money(cash))+'</span>';
 b.title=p.name+' · '+styleName(p)+' · '+(hasRelic('intel')?'现金':'上轮现金');
 b.setAttribute('aria-label',p.name+' '+b.textContent);
 b.onclick=()=>{if(!document.querySelector('.overlay')){document.querySelector('.alertH')?.remove();rivalDetailH(p)}};
 rivals.appendChild(b)
 });
 w.prepend(rivals);
 if(!RUN.h){if(S.news||S.newsForecast){const note=document.createElement('span');note.className='nw';note.textContent=(S.news||S.newsForecast).text;w.append(note)}return}
 $('#stYear').textContent=RUN.year+(RUN.h.endless?' ∞':'/8');
 const f=S.newsForecast,n=S.news,status=currentEffectsH();
 const b=document.createElement('button');b.className='marketH';
 const cur=f||n;
 if(cur)b.classList.add(cur.tpl.kind);
 b.textContent=f?'下轮 · '+f.tpl.title:n?(n.cancelled?'取消 · ':'生效 · ')+n.tpl.title:RUN.reg?'监管 · '+RUN.reg.name:status.length?'生效中 · '+status.length+' 项':RUN.h.trait.name;
 b.title='查看市场、天赋及监管预告';
 b.onclick=()=>{if(!document.querySelector('.overlay')){document.querySelector('.alertH')?.remove();marketDetailH()}};
 w.appendChild(b);
 if(RUN.playerTurns>0&&!S.busy&&isHumanTurn()&&!S.over&&S.pendingAlertH){const args=S.pendingAlertH;S.pendingAlertH=null;flashH(...args)}
}
function rivalDetailH(p){
 const fog=!hasRelic('intel'),cash=fog?(p.cashShown??p.cash):p.cash;
 const shares=Object.entries(p.stocks).filter(([,n])=>n).map(([id,n])=>brandOf(id).zh+' '+n+' 股').join('、');
 const dialog=deskModal(p.name+' · '+styleName(p),`<p>${['优先连接公司，促成并购。','倾向留存现金，扩大已有业务。','偏爱低价股票与新公司。','优先争夺第一大股东。'][investor(p)]}</p>
 <p>${p.bankrupt?'已破产':(fog?'上轮现金 ':'现金 ')+money(cash)}　运营成本 ${money(upkeepOf(p))} / 轮</p>
 <p>${fog?'持股与净资产暂不可见，获得「情报网」后可查看。':'净资产 '+money(netWorth(p))+'　负债 '+money(p.aiDebt||0)+'<br>'+(shares||'无持股')}</p>`);dialog.classList.add('rivalDetailH')
}
function nextBossH(){
 const h=RUN.h;return h&&h.bosses[RUN.year+1]
}
function marketDetailH(){
 const h=RUN.h,now=currentEffectsH();
 deskModal('市场与本局规则',`<p><b>${h.trait.name}</b>　${h.trait.desc}</p><p>${now.join('<br>')||'当前没有持续中的市场事件'}</p>
 <p>${Object.entries(h.bosses).filter(([y])=>+y>=RUN.year).map(([y,r])=>'第 '+y+' 年 · '+r.name+'<br>'+r.desc).join('<br>')}</p>
 <p>本局种子 ${h.seed}　·　${h.hard?'进阶':'普通'}　·　一命模式</p>`)
}
