const {JSDOM}=require('jsdom'),fs=require('fs');
const html=fs.readFileSync('acquire-rogue.html','utf8');
const dom=new JSDOM(html,{url:'https://bingo.test',pretendToBeVisual:true,runScripts:'dangerously',beforeParse(w){
 w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
}});
dom.window.eval('('+ (async function(){
let n=0;
function test(ok,label){if(!ok)throw Error(label);console.log('PASS',++n,label)}
function clear(){document.querySelectorAll('.overlay').forEach(o=>o.remove())}
test(!deskRead('auto',null),'首页不写入存档');
$('#hmStart').click();$('#skipIntro').click();test(!document.querySelector('.locked')&&!tutDone(),'跳过不误授成就');clear();
newRun('rookie');deskWrite('fast',true);
test(!document.querySelector('#hmStory')&&RUN.orders[0],'委托初始化');
const order=RUN.orders[0];order.label='连击';order.need=1;order.reward=450;
$('.orderE').click();$('#signE').click();test(FH().cash===5800,'签约扣款');
const tile=S.deck[0];S.cells.get(tile).chain=S.unlocked[0];
pulsePlay(FH(),tile,'扩张');pulsePlay(FH(),tile,'扩张');
test(RUN.dp===510&&order.won&&FH().cash===6000,'连击计分与退还保证金');
pulsePlay(FH(),tile,'扩张');test(RUN.dp===590,'委托不重复兑付');
S.cells.get(tile).chain=null;pulsePlay(FH(),tile,'布局');test(!S.combo,'布局断连');
RUN.seatTurns[0]=4;pulseTurn();test(RUN.orders[0]!==order,'换单');
newRun('classic');test(!$('.orderE')&&!RUN.orders[0],'经典隔离');
newRun('rookie');
let k=CP().hand[0];await humanPlace(k);saveDesk();
test(S.cells.get(k).placed,'实际落子');
for(let i=1;i<=3;i++){
 FH().cash=2300+i;saveDesk('slot'+i);FH().cash=0;resumeDesk('slot'+i);
 test(S.cells.get(k).placed&&S.everFounded instanceof Set&&FH().cash===2300+i,'独立手动档 '+i)
}
resumeDesk('auto');test(S.cells.get(k).placed&&FH().cash===6000,'自动档');
for(let left=3;left>=1;left--){
 newRun('rookie');let before=FH().cash;RUN.deposits=[{amt:1000,left}];endYear();
 test(FH().cash===before+1000+(3-left)*40,'年末理财剩余 '+left);clear()
}
newRun('normal',2,['human','human','ai']);RUN.dp=99999;RUN.arrears=200;
const before=FH().cash;endYear();test(S.carryCash===before-200,'年末扣欠款');
$('#yeOk').click();$('.relic-card').click();let cash=FH().cash;test(cash<before-200,'董事会实际扣款');
$('#skipShop').click();test(FH().cash===cash+(hasRelic('parachute')?2500:0)&&RUN.year===2,'跨年采购资金');
newRun('normal',2,['ai','human','human']);test(FH()===S.players[1]&&FH().cash===RUN.mode.cash,'首位 AI 与重开清账');
awardDP(S.players[0],100,'maj',2);test(!RUN.dp,'AI 不计入共享分红');awardDP(S.players[2],100,'maj',2);test(RUN.dp===100,'第二真人共享分红');
newRun('normal');
for(const c of combinations()){RUN.relics=c.ids;test(dpFactors(c.kind||'maj',10).some(t=>t.l===c.name&&t.v===c.mul),c.name)}
RUN.relics=[];deskWrite('fast',false);const [a,b]=S.unlocked;
S.chains[a].size=4;S.chains[b].size=2;FH().stocks[b]=2;S.chains[b].issued=2;
askMergeChoice=async()=>'cash';await mergeChains([a,b],[],FH());
test(S.chains[a].size===6&&RUN.dp>0&&$('.dealD').textContent.includes('到账'),'并购快讯及分红');
newRun('normal');const ai=S.players[1];ai.cash=0;ai.noLiquidate=true;aiBank(ai);test(ai.cash===0,'断贷禁止拆借');
ai.noLiquidate=false;aiBank(ai);test(netWorth(ai)===0,'AI 扣除负债');
ai.cash=0;aiBank(ai);ai.cash=0;aiBank(ai);test(ai.cash===0&&ai.aiDebt===4000,'AI 限额');
ai.cash=1000;chargeUpkeep(ai);test(ai.cash===740,'AI 运营及利息');
console.log(n+' passed')
}).toString()+')()').then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
