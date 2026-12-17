/* 专注布局只调整展示。教程沿用原控件位置。 */
function focusSheetG(page){
 if(document.querySelector('.overlay')||S.busy||S.resolving||S.over)return;
 document.querySelector('.alertH')?.remove();
 const dlg=deskModal(page==='menu'?'本局菜单':'本局概览','<div id="sheetG"></div>');
 const box=dlg.querySelector('#sheetG');
 const close=()=>{document.removeEventListener('keydown',escape);dlg.remove()};
 const escape=e=>{if(e.key==='Escape'&&dlg.isConnected&&[...document.querySelectorAll('.overlay')].at(-1)===dlg)close()};
 document.addEventListener('keydown',escape);
 dlg.querySelector('.closeDesk').onclick=close;
 dlg.onclick=e=>{if(e.target===dlg)close()};
 if(page==='menu'){
 const list=[['存档与设置','btnAbout'],['游戏规则','btnRules'],['回到主页','btnHome'],['重新开局','btnNew']];
 for(const [label,id] of list){
 const b=document.createElement('button');b.className='btn';b.textContent=label;
 b.onclick=()=>{close();document.getElementById(id).click()};box.appendChild(b)
 }
 return
 }
 const tabs=document.createElement('nav'),pane=document.createElement('div');
 pane.className='paneG';box.append(tabs,pane);
 const select=k=>{
 pane.replaceChildren();pane.scrollTop=0;
 for(const b of tabs.children)b.classList.toggle('currentG',b.dataset.key===k);
 if(k==='log'){pane.innerHTML=S.log.map(x=>'<div class="rowG">'+x+'</div>').join('')||'暂无交易';return}
 if(k==='chains'){
 const line=document.createElement('p');line.textContent='安全规模 '+threshold()+' 格';pane.append(line);
 for(const id of S.unlocked){
 const ch=S.chains[id],p=CP(),n=p.stocks[id]||0;
 const row=document.createElement('div');row.className='rowG quoteG';
 row.innerHTML=brandTile(id,22)+'<b>'+brandOf(id).zh+'</b><span>'+(ch.size?ch.size+' 格'+(ch.safe?' · 安全':''):'未上市')+'</span><span>'+(ch.frozen?'停牌':ch.size?money(chainPrice(id)):'—')+'</span><span>'+n+' 股</span>';pane.appendChild(row)
 }
 return
 }
 for(const c of document.querySelectorAll('#players .pcard')){
 const copy=c.cloneNode(true);copy.querySelectorAll('.skillstrip').forEach(x=>x.remove());pane.appendChild(copy)
 }
 if(!RUN.classic)pane.insertAdjacentHTML('beforeend','<p>共担债务 '+money(RUN.debt||0)+'　下轮利息 '+money(interestDue())+'</p>')
 };
 for(const [key,label] of [['players','玩家'],['chains','公司'],['log','交易记录']]){
 const b=document.createElement('button');b.textContent=label;b.dataset.key=key;b.onclick=()=>select(key);tabs.appendChild(b)
 }
 select(page)
}
function refreshFocusG(){
 if(!window.focusReadyG)return;
 document.body.classList.toggle('focusG',!TUT.active);
 if(TUT.active)return;
 const p=CP(),buy=!p.isAI&&S.phase==='buy';
 document.body.classList.toggle('buyG',buy);
 document.body.classList.toggle('aiG',p.isAI);
 document.body.classList.toggle('debtG',RUN.debt>0);
 document.body.classList.toggle('quietG',!S.news&&!S.newsForecast);
 $('#headlineG').textContent=p.isAI?p.name+' 的回合':(RUN.humans>1?p.name+' · ':'')+(buy?'购入股票':'选择落点');
 $('#limitG').textContent=p.isAI?'':buy?S.buys+' / '+buyMaxNow():'还可出 '+Math.max(0,RULES.playMax-S.plays)+' 张';
 if(buy){const ids=activeChains();document.querySelectorAll('#buyzone .buyrow .bl').forEach((el,i)=>{el.title=el.textContent;el.textContent='持 '+(p.stocks[ids[i]]||0)+' 股'})}
 const primary=$('#actions .btn.primary');
 if(primary)primary.textContent=buy?'结束回合':'进入购股';
 const hint=$('#actions .hint');
 if(hint)hint.textContent=!buy&&S.combo?S.combo+' 连击':'';
 const rel=$('#relicStrip');rel.hidden=!RUN.relics.length;
 const quotes=$('#quotesG');quotes.replaceChildren();
 const hp=p.isAI?FH():p;
 for(const id of activeChains()){
 const n=hp.stocks[id]||0;
 const b=document.createElement('button');b.innerHTML=brandTile(id,19)+'<span>'+brandOf(id).zh+'</span><b>'+(S.chains[id].frozen?'停牌':money(chainPrice(id)))+'</b>'+(n?'<small>'+n+' 股</small>':'');
 b.onclick=()=>focusSheetG('chains');quotes.appendChild(b)
 }
 for(const b of document.querySelectorAll('.toolsG button'))b.disabled=S.busy||S.resolving||S.over;
 for(const t of document.querySelectorAll('#hand .htile:not(.dead)')){
 const cell=document.querySelector('.cell[data-k="'+t.dataset.k+'"]');if(!cell)continue;
 t.onmouseenter=()=>cell.classList.add('aimG');t.onmouseleave=()=>cell.classList.remove('aimG');
 t.onfocus=t.onmouseenter;t.onblur=t.onmouseleave;
 }
 document.querySelectorAll('.aimG').forEach(e=>e.classList.remove('aimG'));
}
if(window.deskReady){
 window.focusReadyG=true;
 $('.topbar').insertAdjacentHTML('beforeend','<nav class="toolsG"><button id="overviewG">概览</button><button id="moreG">菜单</button></nav>');
 $('.panel.right').insertAdjacentHTML('afterbegin','<div class="phaseG"><strong id="headlineG"></strong><span id="limitG"></span></div>');
 $('.panel.right').insertAdjacentHTML('beforeend','<div id="quotesG"></div>');
 $('#overviewG').onclick=()=>focusSheetG('players');$('#moreG').onclick=()=>focusSheetG('menu');
 refreshFocusG();requestAnimationFrame(fitBoard)
}

