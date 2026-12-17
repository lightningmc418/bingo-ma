/* 纯表现层。所有计分、现金及持股已经由引擎结算。 */
function fullMotionF(){
 return window.deskReady && !!document.body.animate && !deskRead('fast',false) &&
 !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !TUT.active
}
function strikeF(n,final=false){
 if(!deskRead('sound',true)||!window.AudioContext)return;
 try{
 const ctx=window.deskAudio||(window.deskAudio=new AudioContext());
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 const tone=(f,end,vol,len,delay,type)=>{
 const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
 osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(g);g.connect(ctx.destination);osc.start(t);osc.stop(t+len+.02)
 };
 tone(final?180:135,44,final?.17:.09,.29,0,'sine');
 const pitch=[261.63,329.63,392,523.25,659.26,784,1046.5][Math.min(6,n)];
 (final?[523.25,659.26,784,1046.5,1568]:[pitch,pitch*2]).forEach((f,i)=>tone(f,f,.064/(1+i*.28),final?1:.36,i*.042,'triangle'))
 }catch{}
}
function burstF(el,x,y,n,big=false){
 for(let i=0;i<n;i++){
 const a=i*2.39996,r=(big?240:85)*(.38+(i*73%101)/110);
 const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.8;
 const p=document.createElement('i');p.className='foilF';
 p.style.cssText=`left:${x}px;top:${y}px;background:${['#ffcd58','#fff5bb','#71ffce','#ff8a49'][i%4]};width:${i%4+2}px;height:${big?14:7}px`;
 el.appendChild(p);
 const m=p.animate([{transform:'scale(.3)',opacity:1},{transform:`translate(${dx*.72}px,${dy*.75}px) rotate(${i*37}deg)`,opacity:1,offset:.4},{transform:`translate(${dx}px,${dy+(big?150:48)}px) rotate(${i*61}deg) scale(.2)`,opacity:0}],{duration:(big?720:370)+i%8*40,easing:'ease-out'});
 m.onfinish=()=>p.remove()
 }
}
function rippleF(k,combo){
 if(!fullMotionF())return;
 const el=document.querySelector('.cell[data-k="'+k+'"]');if(!el)return;
 const pos=el.getBoundingClientRect();
 burstF(document.body,pos.left+pos.width/2,pos.top+pos.height/2,8+combo*4);
 const id=S.cells.get(k).chain;
 neighbors(k).forEach(key=>{
 if(S.cells.get(key).chain!==id)return;
 document.querySelector('.cell[data-k="'+key+'"]')?.animate([{filter:'brightness(1)'},{filter:'brightness(1.8)',transform:'translateY(-4px)'},{filter:'brightness(1)'}],{delay:65,duration:360})
 })
}
function prepareSoundF(){
 if(!deskRead('sound',true)||!window.AudioContext)return;
 try{const a=window.deskAudio||(window.deskAudio=new AudioContext());if(a.state==='suspended')a.resume().catch(()=>{})}catch{}
}
if(window.deskReady)document.addEventListener('pointerdown',prepareSoundF,{passive:true});
async function mergerF(survId,absId,keys,batch){
 const gen=S.gen;
 if(!fullMotionF()||RUN.classic||!batch.length||document.hidden)return false;
 const stage=document.createElement('div');stage.className='impactF';
 stage.innerHTML=`<div class="auraF"></div><section class="ticketF"><header>${brandTile(survId,30)} ${brandOf(survId).zh} <small>收购</small> ${brandTile(absId,30)} ${brandOf(absId).zh}</header><div class="captionF"></div><div class="totalF"><b></b><em>DP</em></div><div class="stepsF"></div></section><button type="button">跳过演出　›</button>`;
 let skip=false,release;
 const halt=()=>{skip=true;release?.()};
 const keydown=e=>{if(['Space','Escape','Enter'].includes(e.code)){e.stopImmediatePropagation();e.preventDefault();halt()}};
 const wait=ms=>new Promise(resolve=>{const id=setTimeout(resolve,ms);release=()=>{clearTimeout(id);resolve()}});
 const stop=()=>skip||S.gen!==gen||document.hidden;
 const ticket=stage.querySelector('section'),num=stage.querySelector('b'),caption=stage.querySelector('.captionF'),steps=stage.querySelector('.stepsF');
 const fmt=n=>Math.round(n).toLocaleString('en-US');
 stage.onclick=halt;document.addEventListener('keydown',keydown,true);
 document.body.appendChild(stage);
 const active=[];
 try{
 const oldDP=RUN.dp-batch.reduce((sum,a)=>sum+a[3],0);document.getElementById("dpCur").textContent=fmt(oldDP);document.getElementById("dpFill").style.width=Math.min(100,oldDP/RUN.target*100)+"%";
 const tiles=keys.map(k=>document.querySelector('.cell[data-k="'+k+'"]')).filter(Boolean);
 for(const [i,t] of tiles.entries()){
 const r=t.getBoundingClientRect();
 const chip=document.createElement('div');chip.className='chipF';chip.innerHTML=brandTile(absId,Math.round(r.width));
 chip.style.left=r.left+'px';chip.style.top=r.top+'px';stage.appendChild(chip);
 chip.animate([{transform:'scale(1)'},{transform:'scale(1.3) rotate(-12deg)',offset:.25},{transform:`translate(${innerWidth/2-r.left}px,${innerHeight/2-r.top}px) scale(.2) rotate(120deg)`,opacity:0}],{duration:430,delay:Math.min(i*32,160),fill:'forwards',easing:'ease-in'})
 }
 strikeF(0);await wait(430);if(stop())return true;
 paintBoard();stage.classList.add('openF');
 for(const [title,base,parts,total,capped,who] of batch){
 if(stop())break;
 steps.replaceChildren();ticket.classList.remove('wonF');
 caption.textContent=(RUN.humans>1?who+' · ':'')+title+'　/　基础 '+fmt(base);
 num.style.fontSize='min('+Math.min(11,86/(fmt(total).length+2))+'vw,'+Math.min(88,670/(fmt(total).length+2))+'px)';num.textContent=fmt(base);
 const labels=parts.map(p=>{const s=document.createElement('span');s.innerHTML=`${p.l} <strong>×${Number(p.v.toFixed(2))}</strong>`;steps.appendChild(s);return s});
 await wait(350);let x=base;
 for(let i=0;i<parts.length&&!stop();i++){
 const p=parts[i],tag=labels[i];tag.classList.add('hitF');
 x*=p.v;num.textContent=fmt(x);
 strikeF(i+1);
 num.animate([{transform:'scale(1.1) rotate(-2deg)',color:'#fff8ce'},{transform:'scale(1) rotate(0deg)'}],{duration:280,easing:'ease-out'});
 const r=tag.getBoundingClientRect();burstF(stage,r.left+r.width/2,r.top,12);
 const slot=RUN.relics.findIndex(id=>RELIC_MAP[id]?.name===p.l);
 const icon=document.querySelectorAll('#relicStrip .relic')[slot];
 if(icon)active.push(icon.animate([{transform:'scale(1.6)',filter:'brightness(2)'},{transform:'scale(1)'}],{duration:370}));
 await wait(Math.max(230,395-i*32))
 }
 if(stop())break;
 const bonus=hasRelic('shortsell')?Math.max(0,total-(capped?RUN.reg.dpCap:Math.round(x))):0;
 caption.textContent=title+'　·　'+(capped?'监管封顶':'基础 '+fmt(base))+(bonus?'　做空 +'+fmt(bonus):'');
 num.textContent='+'+fmt(total);ticket.classList.add('wonF');strikeF(4,true);
 burstF(stage,innerWidth/2,innerHeight/2,80,true);
 ticket.animate([{transform:'scale(.92)'},{transform:'scale(1.1) rotate(-1deg)',offset:.28},{transform:'scale(1)'}],{duration:400});
 await wait(920);
 if(stop())break;
 const meter=document.querySelector('#dpCur').getBoundingClientRect();
 const fly=document.createElement('div');fly.className='flyF';fly.textContent='+'+fmt(total);stage.appendChild(fly);
 fly.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:`translate(calc(-50% + ${meter.left-innerWidth/2}px),calc(-50% + ${meter.top-innerHeight/2}px)) scale(.4)`,opacity:.25}],{duration:365,fill:'forwards',easing:'ease-in'});
 await wait(360);fly.remove()
 }
 return true
 }finally{
 document.removeEventListener('keydown',keydown,true);stage.remove();active.forEach(m=>m.cancel());
 if(S.gen===gen){$('#dpCur').textContent=fmt(RUN.dp);$('#dpFill').style.width=Math.min(100,RUN.dp/RUN.target*100)+'%'}
 document.querySelector('#dpCur')?.animate([{color:'#fff',transform:'scale(1.6)'},{color:'#ffd76c',transform:'scale(1)'}],{duration:520})
 }
}

