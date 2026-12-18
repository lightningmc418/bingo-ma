const {JSDOM}=require('jsdom'),fs=require('fs');
const html=fs.readFileSync('acquire-rogue.html','utf8');
const dom=new JSDOM(html,{url:'https://bingo.test',pretendToBeVisual:true,runScripts:'dangerously',beforeParse(w){
 w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
}});
dom.window.eval('('+ (async function(){
let n=0;
function test(ok,label){if(!ok)throw Error(label);console.log('PASS',++n,label)}
function clear(){document.querySelectorAll('.overlay').forEach(o=>o.remove())}
deskWrite('journey',{sentinel:42});deskWrite('fast',true);
for(let i=0;i<3;i++){
 clear();startTutorial();document.querySelectorAll('.choicesH button')[i].click();
 for(let steps=0;steps<30&&TUT.active;steps++){
 if(!$('#graduate'))lessonTick();
 const sel=TUT.target;
 if(!sel){await sleep(50);continue}
 const button=$(sel);
 if(!button)throw Error('missing '+sel);
 console.log(i,sel);button.click();await sleep(200);
 }
 test(tutDone()&&!TUT.active,'可完成 '+i);test(RUN.dp>=RUN.target&&RUN.orders[0].won,'完成委托并达标');test(hasRelic('market'),'买到做市商');test(deskRead('journey').sentinel===42&&!deskRead('record',null),'隔离进度')
}
console.log(n+' passed')
}).toString()+')()').then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
