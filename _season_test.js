const {JSDOM}=require('jsdom'),fs=require('fs');
const html=fs.readFileSync('acquire-rogue.html','utf8');
const dom=new JSDOM(html,{url:'https://bingo.test',pretendToBeVisual:true,runScripts:'dangerously',beforeParse(w){
 w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
}});
dom.window.eval('('+ (async function(){
let n=0;
function test(ok,label){if(!ok)throw Error(label);console.log('PASS',++n,label)}
function clear(){document.querySelectorAll('.overlay').forEach(o=>o.remove())}
const fresh=seed=>{clear();const h=planH(seed);h.trait=traitsH()[0];hideHome();newRun('rookie',1,null,h)};
deskWrite('skip',true);$('#hmStart').click();document.querySelectorAll('.mode-card')[1].click();
test(document.querySelectorAll('[data-t]').length===3,'开局三选一');[...document.querySelectorAll('[data-t]')].find(b=>!b.textContent.includes('情报网')).click();
test(!!RUN.h&&RUN.year===1,'开局完成');
test(RELICS.length===60&&new Set(RELICS.map(r=>r.id)).size===60,'60 件独立遗物');
test($('.rivalH')&&$('.rivalH').textContent.includes('¥'),'对手现金');$('.rivalH').click();
test($('.rivalDetailH').textContent.includes('情报网'),'对手迷雾');clear();
fresh(125);const hand=FH().hand.join();fresh(125);test(FH().hand.join()===hand,'种子一致');
test(!saveDesk('slot1')&&!deskRead('year',null),'不可回档');
const [a,b]=S.unlocked;S.chains[a].size=3;S.chains[b].size=4;
const news={tpl:NEWS.find(t=>t.id==='panic'),text:'全市场 −15%',turns:1};S.newsForecast=news;tickNews();renderAll();
test(chainPrice(a)===255&&chainPrice(b)===340,'全市场股价');
test($('.alertH').textContent.includes('市场生效')&&$('.marketH').textContent.includes('市场恐慌'),'显眼通知和常驻状态');
tickNews();test(chainPrice(a)===300&&chainPrice(b)===400,'行情过期还原');
fresh(333);RUN.dp=RUN.target;endYear();test(deskRead('journey',null).run.h.stage==='year','年末保存');clear();resumeDesk('journey');$('#yeOk').click();
const paths=JSON.stringify(RUN.h.routes);clear();resumeDesk('journey');test(paths===JSON.stringify(RUN.h.routes),'恢复选路');
$('[data-route="shop"]').click();const goods=JSON.stringify(RUN.h.shop);clear();resumeDesk('journey');test(goods===JSON.stringify(RUN.h.shop),'商店不重抽');
$('.relic-card').click();const paid=FH().cash;clear();resumeDesk('journey');test(paid===FH().cash&&RUN.h.shop.bought===1,'采购不可回滚');
$('#skipShop').click();test(RUN.year===2,'第二年');
for(let i=2;i<8;i++){RUN.dp=RUN.target;endYear();$('#yeOk').click();$('[data-route="shop"]').click();$('#skipShop').click();test(RUN.year===i+1&&!!RUN.reg===[3,6,8].includes(i+1),'进入第'+(i+1)+'年')}
test(RUN.reg.id==='last'&&RUN.reg.name.includes('＋'),'双监管');
RUN.dp=RUN.target;endYear();test($('#endlessH')&&deskRead('record',{}).wins===1,'八年通关');clear();resumeDesk('journey');test(deskRead('record',{}).wins===1,'通关不重复');
$('#endlessH').click();$('[data-route="shop"]').click();$('#skipShop').click();test(RUN.year===9&&RUN.h.endless,'进入无尽');RUN.dp=0;endYear();test(!deskRead('journey',null)&&RUN.over,'失败清档');
fresh(66);RUN.over=true;showRunOver('测试');test(!deskRead('journey',null),'破产清档');
fresh(77);S.players.filter(p=>p.isAI).forEach(p=>p.bankrupt=true);checkVictory();test(!deskRead('journey',null)&&RUN.finale,'提前胜利');
newRun('classic');test(saveDesk('slot1')&&deskRead('slot1',null).run.classic,'经典手动存档');

console.log(n+' passed')
}).toString()+')()').then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})

